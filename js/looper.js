// Michael James Guitars — CBG Looper & Video Studio
// 100% client-side Web Audio PCM looper + animated waveform + Hero CRT webcam + native MP4/WAV export.
(function () {
  const $ = (id) => document.getElementById(id);

  // DOM elements
  const stageCanvas = $('stageCanvas');
  const stageCtx = stageCanvas.getContext('2d');
  const looperStage = $('looperStage');
  const stageBadge = $('stageBadge');
  const stageStatus = $('stageStatus');
  const countInOverlay = $('countInOverlay');
  const webcamVideo = $('webcamVideo');
  const micMeterFill = $('micMeterFill');
  const loopLengthReadout = $('loopLengthReadout');
  const barBeatReadout = $('barBeatReadout');
  const barProgressFill = $('barProgressFill');
  const barMarkers = $('barMarkers');
  const beatLeds = [...document.querySelectorAll('#beatLeds .beat-led')];
  const audibleClickCheck = $('audibleClickCheck');
  const playbackClickCheck = $('playbackClickCheck');
  const recordClickCheck = $('recordClickCheck');
  const latencyMsInput = $('latencyMsInput');

  // Restore saved mic latency compensation (default 95ms for browser speaker/mic round-trip)
  if (latencyMsInput) {
    try {
      const savedLat = localStorage.getItem('mjgLooperLatencyMs');
      if (savedLat !== null && !isNaN(Number(savedLat))) {
        latencyMsInput.value = String(Math.max(0, Math.min(250, parseInt(savedLat, 10))));
      }
      latencyMsInput.addEventListener('change', () => {
        const clamped = Math.max(0, Math.min(250, parseInt(latencyMsInput.value, 10) || 0));
        latencyMsInput.value = String(clamped);
        localStorage.setItem('mjgLooperLatencyMs', String(clamped));
      });
    } catch {}
  }

  function getMicLatencySec() {
    if (latencyMsInput) {
      const ms = parseInt(latencyMsInput.value, 10);
      if (!isNaN(ms)) return Math.max(0, Math.min(0.25, ms / 1000));
    }
    return 0.095;
  }

  const recordBtn = $('recordBtn');
  const recordBtnLabel = $('recordBtnLabel');
  const playStopBtn = $('playStopBtn');
  const playStopLabel = $('playStopLabel');
  const overdubBtn = $('overdubBtn');
  const undoBtn = $('undoBtn');
  const clearBtn = $('clearBtn');

  const loopModeSelect = $('loopModeSelect');
  const bpmInput = $('bpmInput');
  const countInSelect = $('countInSelect');
  const masterVolRange = $('masterVolRange');
  const masterVolVal = $('masterVolVal');
  const layersList = $('layersList');

  const modeWaveformBtn = $('modeWaveformBtn');
  const modeWebcamBtn = $('modeWebcamBtn');
  const webcamOptions = $('webcamOptions');
  const crtFilterCheck = $('crtFilterCheck');
  const mirrorWebcamCheck = $('mirrorWebcamCheck');
  const includeLiveMicCheck = $('includeLiveMicCheck');
  const jamTitleInput = $('jamTitleInput');
  const aspectSelect = $('aspectSelect');
  const repeatsField = $('repeatsField');
  const repeatsSelect = $('repeatsSelect');
  const exportVideoBtn = $('exportVideoBtn');
  const exportVideoLabel = $('exportVideoLabel');
  const exportWavBtn = $('exportWavBtn');
  const exportStatus = $('exportStatus');
  const exportResult = $('exportResult');

  // Audio state
  let audioCtx = null;
  let micStream = null;
  let micSource = null;
  let micAnalyser = null;
  let scriptNode = null;
  let masterGain = null;
  let mixAnalyser = null;

  let layers = []; // { id, name, buffer, gain, muted, gainNode, sourceNode }
  let loopDurationSec = 0;
  let loopBpm = 95;
  let loopBars = 4;
  let isPlaying = false;
  let playStartTime = 0;

  let state = 'idle'; // 'idle' | 'countin' | 'recording' | 'overdubbing' | 'exporting'
  let recordedChunks = [];
  let recordedSamples = 0;
  let targetSamples = 0;
  let captureTrimSamples = 0;
  let firstChunkTime = 0;
  let activeBeatCount = 4; // bars in current timed mode (0 for free)
  let recordStartTime = 0;

  // Sample-accurate Web Audio click & count-in scheduler
  let clickSchedulerTimer = null;
  let nextScheduledBeatTime = 0;
  let nextScheduledBeatIndex = 0;
  let countInEndTime = 0;
  let countInTotalBeats = 0;
  let countInOriginTime = 0;
  let pendingCountInCallback = null;
  let scheduledClickNodes = [];

  // Visual / Webcam / Export state
  let visualMode = 'waveform'; // 'waveform' | 'webcam'
  let webcamStream = null;
  let scanOffset = 0;
  let exportRecorder = null;
  let exportAnimId = null;
  let exportStopTimer = null;
  let exportDestNode = null;
  let exportMicGain = null;

  // =================================================
  // AUDIO INITIALIZATION & HELPERS
  // =================================================
  async function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = (parseInt(masterVolRange.value, 10) || 90) / 100;
      mixAnalyser = audioCtx.createAnalyser();
      mixAnalyser.fftSize = 256;
      mixAnalyser.smoothingTimeConstant = 0.78;
      masterGain.connect(mixAnalyser);
      mixAnalyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') await audioCtx.resume();

    if (!micStream) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
      } catch (e) {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      micSource = audioCtx.createMediaStreamSource(micStream);
      micAnalyser = audioCtx.createAnalyser();
      micAnalyser.fftSize = 256;
      micSource.connect(micAnalyser);

      scriptNode = audioCtx.createScriptProcessor(1024, 1, 1);
      // Keep node alive without routing live mic to speakers (prevents feedback)
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      micSource.connect(scriptNode);
      scriptNode.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      scriptNode.onaudioprocess = (e) => {
        if (state !== 'recording' && state !== 'overdubbing') return;
        const input = e.inputBuffer.getChannelData(0);
        const now = audioCtx.currentTime;
        const chunkDur = input.length / audioCtx.sampleRate;
        const chunkStart = now - chunkDur;

        // Wait until the hardware audio clock reaches recordStartTime
        if (now < recordStartTime) return;

        if (recordedChunks.length === 0) {
          firstChunkTime = chunkStart;
          // Trim samples before recordStartTime + round-trip speaker-to-mic latency
          const latencySec = getMicLatencySec();
          const idealStart = recordStartTime + latencySec;
          captureTrimSamples = Math.max(0, Math.round((idealStart - firstChunkTime) * audioCtx.sampleRate));
        }

        const copy = new Float32Array(input.length);
        copy.set(input);
        recordedChunks.push(copy);
        recordedSamples += copy.length;

        if (targetSamples > 0 && (recordedSamples - captureTrimSamples) >= targetSamples) {
          finishCapture();
        }
      };
    }
  }

  function playClickAt(when, accent) {
    if (!audioCtx) return;
    const t = Math.max(audioCtx.currentTime, when);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1200 : 820, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(accent ? 0.28 : 0.16, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
    scheduledClickNodes.push(osc);
    osc.onended = () => {
      const idx = scheduledClickNodes.indexOf(osc);
      if (idx >= 0) scheduledClickNodes.splice(idx, 1);
    };
  }

  function stopClickScheduler() {
    if (clickSchedulerTimer) {
      clearInterval(clickSchedulerTimer);
      clickSchedulerTimer = null;
    }
    scheduledClickNodes.forEach((osc) => {
      try { osc.stop(); } catch (e) {}
    });
    scheduledClickNodes = [];
  }

  // Schedules hardware-accurate clicks phase-locked to originTime & bpm
  function startClickScheduler(originTime, bpm, startBeatIndex = 0) {
    stopClickScheduler();
    if (!audioCtx) return;
    const beatSec = 60 / bpm;
    nextScheduledBeatIndex = startBeatIndex;
    nextScheduledBeatTime = originTime + startBeatIndex * beatSec;

    // Fast-forward if originTime is already slightly in the past
    while (nextScheduledBeatTime < audioCtx.currentTime - 0.01) {
      nextScheduledBeatIndex++;
      nextScheduledBeatTime = originTime + nextScheduledBeatIndex * beatSec;
    }

    const scheduleAheadSec = 0.12;
    const tickSchedule = () => {
      if (!audioCtx) return;
      const shouldPlayClick = (beatTime) => {
        if (state === 'exporting') return false;
        const recPlayClick = Boolean(playbackClickCheck && playbackClickCheck.checked);
        if (state === 'countin') {
          // Only click on count-in beats strictly before Bar 1 starts (so Beat 1 doesn't bleed into recording)
          if (beatTime < countInEndTime - 0.005) {
            return audibleClickCheck.checked;
          }
          return recPlayClick;
        }
        if (state === 'recording' || state === 'overdubbing') {
          return recPlayClick;
        }
        if (state === 'idle' && isPlaying) {
          return recPlayClick && !recordClickCheck.checked;
        }
        return false;
      };

      while (nextScheduledBeatTime < audioCtx.currentTime + scheduleAheadSec) {
        if (shouldPlayClick(nextScheduledBeatTime)) {
          const isAccent = (nextScheduledBeatIndex % 4) === 0;
          playClickAt(nextScheduledBeatTime, isAccent);
        }
        nextScheduledBeatIndex++;
        nextScheduledBeatTime = originTime + nextScheduledBeatIndex * beatSec;
      }
    };

    tickSchedule();
    clickSchedulerTimer = setInterval(tickSchedule, 25);
  }

  function renderBarMarkers() {
    const mode = loopModeSelect.value;
    const bars = mode === 'free' ? 0 : (parseInt(mode, 10) || 4);
    activeBeatCount = bars;
    if (!bars) {
      barMarkers.innerHTML = '<div class="bar-marker">Free length</div>';
      if (state === 'idle' && !isPlaying) {
        barBeatReadout.textContent = `Free Length · ${bpmInput.value || 95} BPM`;
      }
      return;
    }
    let html = '';
    for (let b = 1; b <= bars; b++) {
      html += `<div class="bar-marker">${bars <= 8 ? 'Bar ' + b : b}</div>`;
    }
    barMarkers.innerHTML = html;
    if (state === 'idle' && !isPlaying) {
      barBeatReadout.textContent = `${bars} Bars · ${bpmInput.value || 95} BPM`;
    }
  }

  function flashBeatLed(beatIndex) {
    beatLeds.forEach((el, idx) => {
      el.classList.toggle('is-lit', idx === beatIndex);
    });
  }

  function clearBeatLeds() {
    beatLeds.forEach((el) => el.classList.remove('is-lit'));
  }

  function stampClickTrack(samples, sampleRate, bpm) {
    const beatSamples = Math.round((60 / bpm) * sampleRate);
    const clickLen = Math.floor(sampleRate * 0.045);
    for (let beat = 0; beat * beatSamples < samples.length; beat++) {
      const start = beat * beatSamples;
      const accent = (beat % 4) === 0;
      const freq = accent ? 1200 : 820;
      const amp = accent ? 0.24 : 0.14;
      for (let i = 0; i < clickLen && start + i < samples.length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 95);
        const wave = Math.sin(2 * Math.PI * freq * t);
        samples[start + i] = Math.max(-1, Math.min(1, samples[start + i] + wave * amp * env));
      }
    }
  }

  function buildSeamlessBuffer(chunks, exactLen, bakeClick, trimSamples = 0, bpmForClick = 95) {
    const totalRaw = chunks.reduce((s, c) => s + c.length, 0);
    const flat = new Float32Array(totalRaw);
    let pos = 0;
    for (const c of chunks) {
      flat.set(c, pos);
      pos += c.length;
    }
    const startTrim = Math.min(Math.max(0, trimSamples), Math.max(0, totalRaw - 1));
    const available = totalRaw - startTrim;
    const len = exactLen > 0 ? exactLen : Math.max(Math.round(audioCtx.sampleRate * 0.5), available);
    const merged = new Float32Array(len);
    const take = Math.min(available, len);
    if (take > 0) {
      merged.set(flat.subarray(startTrim, startTrim + take), 0);
    }
    // 6 ms crossfade at loop seam to eliminate clicks
    const fade = Math.min(Math.floor(audioCtx.sampleRate * 0.006), Math.floor(len / 8));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      merged[i] *= t;
      merged[len - 1 - i] *= t;
    }
    if (bakeClick) {
      stampClickTrack(merged, audioCtx.sampleRate, bpmForClick);
    }
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    buf.getChannelData(0).set(merged);
    return buf;
  }

  // =================================================
  // TRANSPORT: RECORD, OVERDUB, PLAY, STOP
  // =================================================
  function stopPlayback() {
    layers.forEach((l) => {
      if (l.sourceNode) {
        try { l.sourceNode.stop(); } catch (e) {}
        try { l.sourceNode.disconnect(); } catch (e) {}
        l.sourceNode = null;
      }
      if (l.gainNode) {
        try { l.gainNode.disconnect(); } catch (e) {}
        l.gainNode = null;
      }
    });
    isPlaying = false;
    if (state === 'idle') stopClickScheduler();
    updateUI();
  }

  function startPlayback(scheduledStartTime = null) {
    if (!layers.length || !audioCtx) return;
    stopPlayback();
    const startAt = (typeof scheduledStartTime === 'number' && scheduledStartTime > audioCtx.currentTime + 0.005)
      ? scheduledStartTime
      : (audioCtx.currentTime + 0.03);
    playStartTime = startAt;
    layers.forEach((l) => {
      const src = audioCtx.createBufferSource();
      src.buffer = l.buffer;
      src.loop = true;
      const g = audioCtx.createGain();
      g.gain.value = l.muted ? 0 : l.gain;
      src.connect(g);
      g.connect(masterGain);
      src.start(startAt);
      l.sourceNode = src;
      l.gainNode = g;
    });
    isPlaying = true;
    startClickScheduler(startAt, loopBpm, 0);
    updateUI();
  }

  function runCountIn(beats, bpm, onDone, anchorOriginTime = null) {
    if (!beats || beats <= 0) {
      const tStart = (typeof anchorOriginTime === 'number') ? anchorOriginTime : (audioCtx.currentTime + 0.03);
      startClickScheduler(tStart, bpm, 0);
      onDone(tStart);
      return;
    }
    state = 'countin';
    const beatSec = 60 / bpm;
    countInOriginTime = (typeof anchorOriginTime === 'number') ? anchorOriginTime : (audioCtx.currentTime + 0.04);
    countInTotalBeats = beats;
    countInEndTime = countInOriginTime + beats * beatSec;
    pendingCountInCallback = onDone;
    countInOverlay.hidden = false;
    countInOverlay.textContent = String(beats);
    startClickScheduler(countInOriginTime, bpm, 0);
    updateUI();
  }

  async function beginRecordBase() {
    try {
      await ensureAudio();
    } catch (err) {
      setStatus('Microphone access denied. Allow mic permissions to record.');
      return;
    }
    stopPlayback();
    const mode = loopModeSelect.value;
    const bpm = Math.max(50, Math.min(200, parseInt(bpmInput.value, 10) || 95));
    const beats = parseInt(countInSelect.value, 10) || 0;
    loopBpm = bpm;

    if (mode === 'free') {
      loopBars = 0;
      targetSamples = 0;
    } else {
      const bars = parseInt(mode, 10) || 4;
      loopBars = bars;
      const sec = (60 / bpm) * 4 * bars;
      targetSamples = Math.round(sec * audioCtx.sampleRate);
    }

    runCountIn(beats, bpm, (exactStartTime) => {
      recordedChunks = [];
      recordedSamples = 0;
      captureTrimSamples = 0;
      firstChunkTime = 0;
      recordStartTime = exactStartTime;
      state = 'recording';
      updateUI();
    });
  }

  async function beginOverdub() {
    if (!layers.length) return;
    try {
      await ensureAudio();
    } catch (err) {
      setStatus('Microphone access denied.');
      return;
    }
    targetSamples = layers[0].buffer.length;
    const bpm = loopBpm || Math.max(50, Math.min(200, parseInt(bpmInput.value, 10) || 95));
    const beatSec = 60 / bpm;

    if (isPlaying && loopDurationSec > 0) {
      // Phase-lock overdub to the NEXT Bar 1 Beat 1 of the currently playing loop!
      const elapsed = Math.max(0, audioCtx.currentTime - playStartTime);
      const nextLoopIdx = Math.floor(elapsed / loopDurationSec) + 1;
      const nextBar1Time = playStartTime + nextLoopIdx * loopDurationSec;
      const timeUntilBar1 = nextBar1Time - audioCtx.currentTime;
      const beatsUntilBar1 = Math.max(1, Math.round(timeUntilBar1 / beatSec));

      state = 'countin';
      countInTotalBeats = beatsUntilBar1;
      countInEndTime = nextBar1Time;
      countInOriginTime = nextBar1Time - beatsUntilBar1 * beatSec;
      pendingCountInCallback = (exactStartTime) => {
        recordedChunks = [];
        recordedSamples = 0;
        captureTrimSamples = 0;
        firstChunkTime = 0;
        recordStartTime = exactStartTime;
        state = 'overdubbing';
        updateUI();
      };
      countInOverlay.hidden = false;
      countInOverlay.textContent = String(beatsUntilBar1);
      updateUI();
      return;
    }

    const beats = parseInt(countInSelect.value, 10) || 0;
    runCountIn(beats, bpm, (exactStartTime) => {
      startPlayback(exactStartTime);
      recordedChunks = [];
      recordedSamples = 0;
      captureTrimSamples = 0;
      firstChunkTime = 0;
      recordStartTime = exactStartTime;
      state = 'overdubbing';
      updateUI();
    });
  }

  function finishCapture() {
    if (state !== 'recording' && state !== 'overdubbing') return;
    const wasOverdub = state === 'overdubbing';
    state = 'idle';

    const exactLen = wasOverdub ? layers[0].buffer.length : targetSamples;
    const bakeClick = !wasOverdub && recordClickCheck.checked;
    const buffer = buildSeamlessBuffer(recordedChunks, exactLen, bakeClick, captureTrimSamples, loopBpm);
    recordedChunks = [];
    recordedSamples = 0;
    captureTrimSamples = 0;

    if (!wasOverdub) {
      layers = [];
      loopDurationSec = buffer.duration;
    }
    layers.push({
      id: Date.now() + Math.random(),
      name: wasOverdub ? `Overdub ${layers.length}` : 'Layer 1 (Rhythm)',
      buffer,
      gain: 0.95,
      muted: false,
      gainNode: null,
      sourceNode: null
    });

    renderLayers();
    // Phase-lock seamless loop playback right onto the exact end of the recorded bars!
    const exactLoopEnd = recordStartTime + buffer.duration;
    const now = audioCtx.currentTime;
    if (exactLoopEnd > now + 0.005) {
      startPlayback(exactLoopEnd);
    } else if (wasOverdub && isPlaying && loopDurationSec > 0) {
      // Keep existing phase aligned: jump seamlessly into the current loop phase
      const offsetInLoop = (now + 0.02 - playStartTime) % loopDurationSec;
      const alignedOrigin = (now + 0.02) - offsetInLoop;
      stopPlayback();
      playStartTime = alignedOrigin;
      layers.forEach((l) => {
        const src = audioCtx.createBufferSource();
        src.buffer = l.buffer;
        src.loop = true;
        const g = audioCtx.createGain();
        g.gain.value = l.muted ? 0 : l.gain;
        src.connect(g);
        g.connect(masterGain);
        src.start(now + 0.02, offsetInLoop);
        l.sourceNode = src;
        l.gainNode = g;
      });
      isPlaying = true;
      startClickScheduler(alignedOrigin, loopBpm, 0);
      updateUI();
    } else {
      // Seamless start aligned to the beat grid (start slightly offset into loop if capture ran past exactLoopEnd)
      const overshoot = Math.max(0, (now + 0.015) - exactLoopEnd);
      if (overshoot > 0 && overshoot < buffer.duration * 0.25) {
        stopPlayback();
        playStartTime = exactLoopEnd;
        layers.forEach((l) => {
          const src = audioCtx.createBufferSource();
          src.buffer = l.buffer;
          src.loop = true;
          const g = audioCtx.createGain();
          g.gain.value = l.muted ? 0 : l.gain;
          src.connect(g);
          g.connect(masterGain);
          src.start(now + 0.015, overshoot);
          l.sourceNode = src;
          l.gainNode = g;
        });
        isPlaying = true;
        startClickScheduler(exactLoopEnd, loopBpm, 0);
        updateUI();
      } else {
        startPlayback();
      }
    }
  }

  function cancelCountIn() {
    pendingCountInCallback = null;
    countInOverlay.hidden = true;
    state = 'idle';
    if (!isPlaying) stopClickScheduler();
    updateUI();
  }

  function renderLayers() {
    if (!layers.length) {
      layersList.innerHTML = '<p class="text-muted" style="margin:8px 0 0;font-size:0.9rem">No layers yet. Click <strong>Record Loop</strong> (or press Space) to lay down your rhythm track.</p>';
      loopLengthReadout.textContent = '0.0s';
      return;
    }
    loopLengthReadout.textContent = `${loopDurationSec.toFixed(1)}s`;
    layersList.innerHTML = layers.map((l, idx) => `
      <div class="layer-item${l.muted ? ' is-muted' : ''}">
        <span class="badge-pill badge-mjg">#${idx + 1}</span>
        <div>
          <div class="layer-name">${l.name}</div>
          <div class="layer-meta">${l.buffer.duration.toFixed(1)}s</div>
        </div>
        <div class="layer-controls">
          <input type="range" min="0" max="100" value="${Math.round(l.gain * 100)}" data-layer-vol="${idx}" aria-label="Volume for ${l.name}">
          <button type="button" class="layer-icon-btn${l.muted ? ' is-active' : ''}" data-layer-mute="${idx}" title="${l.muted ? 'Unmute' : 'Mute'}" aria-label="Toggle mute">
            <i class="bi ${l.muted ? 'bi-volume-mute-fill' : 'bi-volume-up-fill'}" aria-hidden="true"></i>
          </button>
          ${idx > 0 ? `<button type="button" class="layer-icon-btn" data-layer-del="${idx}" title="Delete layer" aria-label="Delete layer"><i class="bi bi-x-lg" aria-hidden="true"></i></button>` : ''}
        </div>
      </div>`).join('');

    layersList.querySelectorAll('[data-layer-vol]').forEach((inp) => {
      inp.oninput = () => {
        const l = layers[+inp.dataset.layerVol];
        if (!l) return;
        l.gain = (+inp.value) / 100;
        if (l.gainNode && !l.muted) l.gainNode.gain.value = l.gain;
      };
    });
    layersList.querySelectorAll('[data-layer-mute]').forEach((btn) => {
      btn.onclick = () => {
        const l = layers[+btn.dataset.layerMute];
        if (!l) return;
        l.muted = !l.muted;
        if (l.gainNode) l.gainNode.gain.value = l.muted ? 0 : l.gain;
        renderLayers();
      };
    });
    layersList.querySelectorAll('[data-layer-del]').forEach((btn) => {
      btn.onclick = () => {
        const idx = +btn.dataset.layerDel;
        const wasPlaying = isPlaying;
        stopPlayback();
        layers.splice(idx, 1);
        renderLayers();
        if (wasPlaying && layers.length) startPlayback();
      };
    });
  }

  function setStatus(msg) {
    exportStatus.textContent = msg;
  }

  function updateUI() {
    const hasLoop = layers.length > 0;
    stageBadge.className = 'looper-stage-badge';
    if (state === 'recording' || state === 'overdubbing') {
      stageBadge.classList.add('is-recording');
      stageStatus.textContent = state === 'overdubbing' ? 'Overdubbing…' : 'Recording…';
    } else if (state === 'countin') {
      stageBadge.classList.add('is-countin');
      stageStatus.textContent = 'Count-In…';
    } else if (state === 'exporting') {
      stageBadge.classList.add('is-recording');
      stageStatus.textContent = visualMode === 'webcam' ? 'Recording Webcam Jam…' : 'Rendering Video…';
    } else if (isPlaying) {
      stageStatus.textContent = 'Looping';
    } else {
      stageStatus.textContent = hasLoop ? 'Paused' : 'Ready';
    }

    const busy = state === 'exporting';
    recordBtn.classList.toggle('is-recording', state === 'recording');
    if (state === 'recording') {
      recordBtnLabel.textContent = 'Stop & Loop';
    } else if (state === 'countin') {
      recordBtnLabel.textContent = 'Cancel Count-In';
    } else {
      recordBtnLabel.textContent = hasLoop ? 'Re-Record Loop' : 'Record Loop';
    }
    recordBtn.disabled = busy || state === 'overdubbing';

    playStopBtn.disabled = !hasLoop || state !== 'idle';
    playStopBtn.querySelector('i').className = isPlaying ? 'bi bi-stop-fill' : 'bi bi-play-fill';
    playStopLabel.textContent = isPlaying ? 'Stop' : 'Play';

    overdubBtn.disabled = !hasLoop || (state !== 'idle' && state !== 'overdubbing');
    overdubBtn.innerHTML = state === 'overdubbing'
      ? '<i class="bi bi-stop-circle-fill" aria-hidden="true"></i>Finish Overdub'
      : '<i class="bi bi-layers-fill" aria-hidden="true"></i>Overdub Layer';

    undoBtn.disabled = !hasLoop || state !== 'idle';
    clearBtn.disabled = !hasLoop || state !== 'idle';

    exportWavBtn.disabled = !hasLoop || state !== 'idle';
    exportVideoBtn.disabled = !hasLoop || (state !== 'idle' && state !== 'exporting');
    if (state === 'exporting') {
      exportVideoLabel.textContent = visualMode === 'webcam' ? 'Stop & Save MP4' : 'Rendering Video…';
    } else {
      exportVideoLabel.textContent = visualMode === 'webcam' ? 'Record Webcam Solo (MP4)' : 'Export Loop Video (MP4)';
    }
    if (hasLoop && state === 'idle' && !exportResult.innerHTML) {
      exportStatus.textContent = visualMode === 'webcam'
        ? 'Ready! Click "Record Webcam Solo (MP4)" to film yourself soloing over your loop.'
        : 'Ready! Click "Export Loop Video (MP4)" or download WAV audio.';
    }
  }

  // =================================================
  // WEBCAM MANAGEMENT
  // =================================================
  async function enableWebcam() {
    if (webcamStream) return true;
    try {
      webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      webcamVideo.srcObject = webcamStream;
      await webcamVideo.play();
      return true;
    } catch (err) {
      setStatus('Webcam permission denied or unavailable.');
      return false;
    }
  }

  function disableWebcam() {
    if (webcamStream) {
      webcamStream.getTracks().forEach((t) => t.stop());
      webcamStream = null;
      webcamVideo.srcObject = null;
    }
  }

  // =================================================
  // CANVAS RENDERER (SHARED BETWEEN STAGE & HD EXPORT)
  // =================================================
  function getLoopProgress() {
    if (!isPlaying || !loopDurationSec || !audioCtx) return 0;
    const elapsed = Math.max(0, audioCtx.currentTime - playStartTime);
    return (elapsed % loopDurationSec) / loopDurationSec;
  }

  function drawVisualFrame(ctx2d, w, h, freqData, timeData, progress, opts) {
    const isCam = opts.mode === 'webcam' && webcamVideo.readyState >= 2;
    const crt = !!opts.crt;
    const mirror = !!opts.mirror;
    const title = (opts.title || '').trim();

    ctx2d.save();

    // 1. Background: Webcam or Deep Slate Teal Gradient
    if (isCam) {
      const vw = webcamVideo.videoWidth || 1280;
      const vh = webcamVideo.videoHeight || 720;
      const scale = Math.max(w / vw, h / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;

      ctx2d.save();
      if (crt) {
        ctx2d.filter = 'grayscale(100%) contrast(1.18) brightness(0.95)';
      }
      if (mirror) {
        ctx2d.translate(w, 0);
        ctx2d.scale(-1, 1);
      }
      ctx2d.drawImage(webcamVideo, dx, dy, dw, dh);
      ctx2d.restore();

      if (crt) {
        // Animated CRT scanlines (matches homepage hero!)
        ctx2d.fillStyle = 'rgba(0, 0, 0, 0.24)';
        const step = Math.max(4, Math.round(h / 130));
        const offset = Math.floor(scanOffset) % step;
        for (let y = offset; y < h; y += step) {
          ctx2d.fillRect(0, y, w, Math.max(1, Math.floor(step * 0.4)));
        }
        // Subtle radial vignette
        const vig = ctx2d.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(6,12,18,0.52)');
        ctx2d.fillStyle = vig;
        ctx2d.fillRect(0, 0, w, h);
      }

      // Homepage-style slate-teal transparency gradient overlay
      const heroScrim = ctx2d.createLinearGradient(0, 0, w, h * 0.15);
      heroScrim.addColorStop(0, 'rgba(11, 24, 32, 0.80)');
      heroScrim.addColorStop(0.45, 'rgba(15, 32, 39, 0.56)');
      heroScrim.addColorStop(0.8, 'rgba(18, 44, 52, 0.36)');
      heroScrim.addColorStop(1, 'rgba(18, 44, 52, 0.24)');
      ctx2d.fillStyle = heroScrim;
      ctx2d.fillRect(0, 0, w, h);

      const tealGlow = ctx2d.createRadialGradient(w * 0.85, h * 0.2, 0, w * 0.85, h * 0.2, Math.max(w, h) * 0.6);
      tealGlow.addColorStop(0, 'rgba(48, 189, 183, 0.20)');
      tealGlow.addColorStop(1, 'rgba(48, 189, 183, 0)');
      ctx2d.fillStyle = tealGlow;
      ctx2d.fillRect(0, 0, w, h);

      // Soft bottom scrim so progress bar & watermark stay crisp
      const scrim = ctx2d.createLinearGradient(0, h * 0.62, 0, h);
      scrim.addColorStop(0, 'rgba(11, 24, 32, 0)');
      scrim.addColorStop(1, 'rgba(11, 24, 32, 0.82)');
      ctx2d.fillStyle = scrim;
      ctx2d.fillRect(0, h * 0.62, w, h * 0.38);
    } else {
      const grad = ctx2d.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0b1820');
      grad.addColorStop(0.55, '#122833');
      grad.addColorStop(1, '#163b43');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);

      // Soft teal glow
      const glow = ctx2d.createRadialGradient(w * 0.5, h * 0.45, w * 0.05, w * 0.5, h * 0.45, w * 0.6);
      glow.addColorStop(0, 'rgba(48, 189, 183, 0.2)');
      glow.addColorStop(1, 'rgba(48, 189, 183, 0)');
      ctx2d.fillStyle = glow;
      ctx2d.fillRect(0, 0, w, h);
    }

    // 2. Animated Teal Frequency Bars & Oscilloscope Waveform (on top in both modes!)
    const barCount = 48;
    const waveAreaH = isCam ? h * 0.28 : h * 0.42;
    const baseY = isCam ? h * 0.72 : h * 0.52;
    const padX = w * 0.07;
    const usableW = w - padX * 2;
    const barW = (usableW / barCount) * 0.64;
    const gap = usableW / barCount;

    for (let i = 0; i < barCount; i++) {
      const bin = Math.floor((i / barCount) * (freqData.length * 0.7));
      const val = (freqData[bin] || 0) / 255;
      const barH = Math.max(4, val * waveAreaH);
      const x = padX + i * gap;

      const bGrad = ctx2d.createLinearGradient(x, baseY - barH / 2, x, baseY + barH / 2);
      bGrad.addColorStop(0, '#5eead4');
      bGrad.addColorStop(0.5, '#30BDB7');
      bGrad.addColorStop(1, '#1d8f9e');
      ctx2d.fillStyle = bGrad;
      ctx2d.globalAlpha = isCam ? 0.86 : 1;

      const yTop = baseY - barH / 2;
      ctx2d.beginPath();
      if (ctx2d.roundRect) ctx2d.roundRect(x, yTop, barW, barH, Math.min(barW / 2, 6));
      else ctx2d.rect(x, yTop, barW, barH);
      ctx2d.fill();
    }
    ctx2d.globalAlpha = 1;

    // 3. Loop Progress Bar
    const progY = h - Math.max(54, h * 0.085);
    const progH = Math.max(4, h * 0.006);
    ctx2d.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx2d.fillRect(padX, progY, usableW, progH);
    ctx2d.fillStyle = '#30BDB7';
    ctx2d.fillRect(padX, progY, usableW * Math.max(0, Math.min(1, progress)), progH);

    // 4. Optional Jam Title (top-left on export, or center-top in waveform mode)
    const fontScale = Math.min(w, h) / 600;
    if (title) {
      ctx2d.fillStyle = '#ffffff';
      ctx2d.font = `700 ${Math.round(28 * fontScale)}px Oswald, sans-serif`;
      ctx2d.textAlign = 'left';
      ctx2d.shadowColor = 'rgba(0,0,0,0.6)';
      ctx2d.shadowBlur = 8;
      ctx2d.fillText(title.toUpperCase(), padX, isCam ? Math.round(48 * fontScale) : Math.round(58 * fontScale));
      ctx2d.shadowBlur = 0;
    }

    // 5. Michael James Guitars Watermark (bottom-left & bottom-right)
    const wmY = h - Math.max(22, h * 0.035);
    ctx2d.textAlign = 'left';
    ctx2d.font = `700 ${Math.round(18 * fontScale)}px Oswald, sans-serif`;
    ctx2d.fillStyle = '#ffffff';
    ctx2d.fillText('MICHAEL JAMES ', padX, wmY);
    const mjWidth = ctx2d.measureText('MICHAEL JAMES ').width;
    ctx2d.fillStyle = '#30BDB7';
    ctx2d.fillText('GUITARS', padX + mjWidth, wmY);

    ctx2d.textAlign = 'right';
    ctx2d.font = `500 ${Math.round(13 * fontScale)}px Inter, sans-serif`;
    ctx2d.fillStyle = 'rgba(237, 244, 246, 0.78)';
    ctx2d.fillText('michaeljamesguitars.com', w - padX, wmY);

    ctx2d.restore();
  }

  // Live animation loop for on-page stage
  const freqBuf = new Uint8Array(128);
  const timeBuf = new Uint8Array(128);
  const micBuf = new Uint8Array(128);

  function tickStage() {
    scanOffset += 0.35;

    if (micAnalyser) {
      micAnalyser.getByteTimeDomainData(micBuf);
      let peak = 0;
      for (let i = 0; i < micBuf.length; i++) {
        const v = Math.abs(micBuf[i] - 128) / 128;
        if (v > peak) peak = v;
      }
      micMeterFill.style.width = `${Math.min(100, Math.round(peak * 160))}%`;
    }

    // Update bar progress indicator & visual metronome LEDs (audio clicks are hardware-scheduled!)
    const activeBpm = (isPlaying || state === 'recording' || state === 'overdubbing' || state === 'countin')
      ? (loopBpm || Math.max(50, Math.min(200, parseInt(bpmInput.value, 10) || 95)))
      : Math.max(50, Math.min(200, parseInt(bpmInput.value, 10) || 95));
    const beatSec = 60 / activeBpm;
    let progress = getLoopProgress();

    if (state === 'countin' && audioCtx) {
      const now = audioCtx.currentTime;
      if (now >= countInEndTime - 0.005) {
        const cb = pendingCountInCallback;
        pendingCountInCallback = null;
        countInOverlay.hidden = true;
        if (cb) cb(countInEndTime);
      } else {
        const elapsedCount = Math.max(0, now - countInOriginTime);
        const beatIdx = Math.floor(elapsedCount / beatSec);
        const remaining = Math.max(1, countInTotalBeats - beatIdx);
        countInOverlay.textContent = String(remaining);
        flashBeatLed(beatIdx % 4);
      }
      if (isPlaying && loopDurationSec > 0) {
        barProgressFill.classList.remove('is-recording');
        barProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
      }
    } else if (state === 'recording' || state === 'overdubbing') {
      barProgressFill.classList.add('is-recording');
      const elapsed = audioCtx ? Math.max(0, audioCtx.currentTime - recordStartTime) : 0;
      const recBars = loopBars || activeBeatCount;
      if (targetSamples > 0 && recBars > 0) {
        const totalDur = beatSec * 4 * recBars;
        progress = Math.min(1, elapsed / totalDur);
        barProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
      } else {
        const barFrac = (elapsed % (beatSec * 4)) / (beatSec * 4);
        barProgressFill.style.width = `${(barFrac * 100).toFixed(2)}%`;
      }
      const totalBeat = Math.floor(elapsed / beatSec);
      const beatInBar = totalBeat % 4;
      const barNum = Math.floor(totalBeat / 4) + 1;
      flashBeatLed(beatInBar);
      barBeatReadout.textContent = recBars
        ? `${state === 'overdubbing' ? 'Overdub' : 'Rec'} · Bar ${Math.min(barNum, recBars)} of ${recBars} · Beat ${beatInBar + 1}`
        : `${state === 'overdubbing' ? 'Overdub' : 'Rec'} · ${elapsed.toFixed(1)}s · Beat ${beatInBar + 1}`;
    } else if (isPlaying && loopDurationSec > 0 && audioCtx) {
      barProgressFill.classList.remove('is-recording');
      barProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
      const rawElapsed = audioCtx.currentTime - playStartTime;
      const elapsedInLoop = rawElapsed >= 0 ? (rawElapsed % loopDurationSec) : 0;
      const totalBeat = Math.floor(elapsedInLoop / beatSec);
      const beatInBar = totalBeat % 4;
      const barNum = Math.floor(totalBeat / 4) + 1;
      if (rawElapsed >= 0) flashBeatLed(beatInBar);
      const dispBars = loopBars || activeBeatCount;
      barBeatReadout.textContent = dispBars
        ? `Playing · Bar ${Math.min(barNum, dispBars)} of ${dispBars} · Beat ${beatInBar + 1}`
        : `Playing · ${elapsedInLoop.toFixed(1)}s / ${loopDurationSec.toFixed(1)}s`;
    } else if (state !== 'countin') {
      barProgressFill.classList.remove('is-recording');
      barProgressFill.style.width = '0%';
      clearBeatLeds();
    }

    const activeAnalyser = (state === 'recording' && micAnalyser) ? micAnalyser : (mixAnalyser || micAnalyser);
    if (activeAnalyser) {
      activeAnalyser.getByteFrequencyData(freqBuf);
      activeAnalyser.getByteTimeDomainData(timeBuf);
    } else {
      freqBuf.fill(0);
      timeBuf.fill(128);
    }

    drawVisualFrame(stageCtx, stageCanvas.width, stageCanvas.height, freqBuf, timeBuf, progress, {
      mode: visualMode,
      crt: crtFilterCheck.checked,
      mirror: mirrorWebcamCheck.checked,
      title: jamTitleInput.value
    });
    requestAnimationFrame(tickStage);
  }
  requestAnimationFrame(tickStage);

  // =================================================
  // EXPORT: VIDEO (NATIVE MP4 / WEBM FALLBACK)
  // =================================================
  function pickVideoMime() {
    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ];
    for (const c of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) return c;
    }
    return { mime: '', ext: 'webm' };
  }

  function getExportDimensions() {
    const val = aspectSelect.value;
    if (val === '9:16') return { w: 720, h: 1280 };
    if (val === '16:9') return { w: 1280, h: 720 };
    return { w: 1080, h: 1080 };
  }

  function stopVideoExport() {
    clearTimeout(exportStopTimer);
    cancelAnimationFrame(exportAnimId);
    if (exportRecorder && exportRecorder.state !== 'inactive') {
      exportRecorder.stop();
    }
    if (exportMicGain) {
      try { exportMicGain.disconnect(); } catch (e) {}
      exportMicGain = null;
    }
    if (exportDestNode) {
      try { masterGain.disconnect(exportDestNode); } catch (e) {}
      exportDestNode = null;
    }
  }

  async function startVideoExport() {
    if (!layers.length) return;
    if (state === 'exporting') {
      stopVideoExport();
      return;
    }

    try {
      await ensureAudio();
    } catch (e) {
      setStatus('Audio context could not start.');
      return;
    }

    if (visualMode === 'webcam') {
      const ok = await enableWebcam();
      if (!ok) return;
    }

    const { mime, ext } = pickVideoMime();
    const { w, h } = getExportDimensions();
    const expCanvas = document.createElement('canvas');
    expCanvas.width = w;
    expCanvas.height = h;
    const expCtx = expCanvas.getContext('2d');

    exportDestNode = audioCtx.createMediaStreamDestination();
    masterGain.connect(exportDestNode);

    // In webcam mode, optionally mix live solo mic into the recorded video!
    if (visualMode === 'webcam' && includeLiveMicCheck.checked && micSource) {
      exportMicGain = audioCtx.createGain();
      exportMicGain.gain.value = 1.0;
      micSource.connect(exportMicGain);
      exportMicGain.connect(exportDestNode);
    }

    const canvasStream = expCanvas.captureStream(30);
    const combined = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...exportDestNode.stream.getAudioTracks()
    ]);

    const chunks = [];
    try {
      exportRecorder = mime
        ? new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(combined);
    } catch (err) {
      setStatus('Video recording is not supported in this browser. Try Download Audio (WAV).');
      stopVideoExport();
      return;
    }

    exportRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    exportRecorder.onstop = () => {
      state = 'idle';
      updateUI();
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const slug = (jamTitleInput.value || 'mjg-cbg-loop').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mjg-cbg-loop';
      const filename = `${slug}.${ext}`;
      exportStatus.textContent = `Video ready (${(blob.size / (1024 * 1024)).toFixed(1)} MB ${ext.toUpperCase()}).`;
      exportResult.innerHTML = `<a class="btn export-download-link" href="${url}" download="${filename}"><i class="bi bi-download" aria-hidden="true"></i>Download ${filename}</a>`;
    };

    state = 'exporting';
    exportResult.innerHTML = '';
    updateUI();

    startPlayback();
    exportRecorder.start(250);

    const expFreq = new Uint8Array(128);
    const expTime = new Uint8Array(128);
    const drawExport = () => {
      if (state !== 'exporting') return;
      if (mixAnalyser) {
        mixAnalyser.getByteFrequencyData(expFreq);
        mixAnalyser.getByteTimeDomainData(expTime);
      }
      drawVisualFrame(expCtx, w, h, expFreq, expTime, getLoopProgress(), {
        mode: visualMode,
        crt: crtFilterCheck.checked,
        mirror: mirrorWebcamCheck.checked,
        title: jamTitleInput.value
      });
      exportAnimId = requestAnimationFrame(drawExport);
    };
    drawExport();

    if (visualMode === 'waveform') {
      const repeats = parseInt(repeatsSelect.value, 10) || 2;
      const durMs = Math.round(loopDurationSec * repeats * 1000) + 120;
      exportStatus.textContent = `Rendering ${repeats} loop ${repeats === 1 ? 'pass' : 'passes'} (${(durMs / 1000).toFixed(1)}s)…`;
      exportStopTimer = setTimeout(() => stopVideoExport(), durMs);
    } else {
      exportStatus.textContent = 'Recording webcam solo over your loop! Click "Stop & Save MP4" when done.';
    }
  }

  // =================================================
  // EXPORT: WAV AUDIO
  // =================================================
  function exportWav() {
    if (!layers.length) return;
    const sampleRate = layers[0].buffer.sampleRate;
    const len = layers[0].buffer.length;
    const mix = new Float32Array(len);
    const master = (parseInt(masterVolRange.value, 10) || 90) / 100;

    layers.forEach((l) => {
      if (l.muted) return;
      const data = l.buffer.getChannelData(0);
      const g = l.gain * master;
      for (let i = 0; i < Math.min(len, data.length); i++) mix[i] += data[i] * g;
    });

    // Soft clip / normalize if > 0.98
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(mix[i]));
    const norm = peak > 0.98 ? 0.98 / peak : 1;

    const wavBuf = new ArrayBuffer(44 + len * 2);
    const view = new DataView(wavBuf);
    const str = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); view.setUint32(4, 36 + len * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    str(36, 'data'); view.setUint32(40, len * 2, true);

    let pos = 44;
    for (let i = 0; i < len; i++) {
      const s = Math.max(-1, Math.min(1, mix[i] * norm));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      pos += 2;
    }

    const blob = new Blob([wavBuf], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mjg-cbg-loop.wav';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // =================================================
  // EVENT WIRING
  // =================================================
  recordBtn.onclick = () => {
    if (state === 'recording') finishCapture();
    else if (state === 'countin') cancelCountIn();
    else beginRecordBase();
  };

  playStopBtn.onclick = () => {
    if (isPlaying) stopPlayback();
    else startPlayback();
  };

  overdubBtn.onclick = () => {
    if (state === 'overdubbing') finishCapture();
    else beginOverdub();
  };

  undoBtn.onclick = () => {
    if (!layers.length) return;
    const wasPlaying = isPlaying;
    stopPlayback();
    layers.pop();
    if (!layers.length) loopDurationSec = 0;
    renderLayers();
    if (wasPlaying && layers.length) startPlayback();
    updateUI();
  };

  clearBtn.onclick = () => {
    stopPlayback();
    layers = [];
    loopDurationSec = 0;
    exportResult.innerHTML = '';
    renderLayers();
    updateUI();
  };

  masterVolRange.oninput = () => {
    masterVolVal.textContent = `${masterVolRange.value}%`;
    if (masterGain) masterGain.gain.value = (+masterVolRange.value) / 100;
  };

  modeWaveformBtn.onclick = () => {
    visualMode = 'waveform';
    modeWaveformBtn.classList.add('active');
    modeWebcamBtn.classList.remove('active');
    webcamOptions.hidden = true;
    repeatsField.hidden = false;
    disableWebcam();
    updateUI();
  };

  modeWebcamBtn.onclick = async () => {
    visualMode = 'webcam';
    modeWebcamBtn.classList.add('active');
    modeWaveformBtn.classList.remove('active');
    webcamOptions.hidden = false;
    repeatsField.hidden = true;
    await enableWebcam();
    updateUI();
  };

  exportVideoBtn.onclick = () => startVideoExport();
  exportWavBtn.onclick = () => exportWav();

  // Spacebar shortcut (when not typing in an input)
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
    e.preventDefault();
    if (state === 'exporting' && visualMode === 'webcam') {
      stopVideoExport();
    } else if (state === 'recording') {
      finishCapture();
    } else if (state === 'overdubbing') {
      finishCapture();
    } else if (state === 'countin') {
      cancelCountIn();
    } else if (layers.length) {
      if (isPlaying) stopPlayback();
      else startPlayback();
    } else {
      beginRecordBase();
    }
  });

  function syncStageAspect() {
    const val = aspectSelect.value;
    if (val === '9:16') {
      looperStage.style.aspectRatio = '9 / 16';
      stageCanvas.width = 540;
      stageCanvas.height = 960;
    } else if (val === '16:9') {
      looperStage.style.aspectRatio = '16 / 9';
      stageCanvas.width = 960;
      stageCanvas.height = 540;
    } else {
      looperStage.style.aspectRatio = '1 / 1';
      stageCanvas.width = 720;
      stageCanvas.height = 720;
    }
  }

  aspectSelect.onchange = () => syncStageAspect();
  loopModeSelect.onchange = () => renderBarMarkers();
  bpmInput.oninput = () => renderBarMarkers();
  syncStageAspect();
  renderBarMarkers();
  updateUI();
})();
