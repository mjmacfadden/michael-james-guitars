(function() {
    // Same tuning presets as the interactive chord chart (true CBG octaves)
    const TUNER_PRESETS = {
        3: [
            { id: 'GDG',    name: 'Open G (G-D-G)',       short: 'G-D-G',    midi: [43, 50, 55], labels: ['G2', 'D3', 'G3'] },
            { id: 'DAD',    name: 'Open D (D-A-D)',       short: 'D-A-D',    midi: [50, 57, 62], labels: ['D3', 'A3', 'D4'] },
            { id: 'EBE',    name: 'Open E (E-B-E)',       short: 'E-B-E',    midi: [40, 47, 52], labels: ['E2', 'B2', 'E3'] },
            { id: 'AEA',    name: 'Open A (A-E-A)',       short: 'A-E-A',    midi: [45, 52, 57], labels: ['A2', 'E3', 'A3'] },
            { id: 'CGC',    name: 'Open C (C-G-C)',       short: 'C-G-C',    midi: [48, 55, 60], labels: ['C3', 'G3', 'C4'] },
            { id: 'FCF',    name: 'Open F (F-C-F)',       short: 'F-C-F',    midi: [41, 48, 53], labels: ['F2', 'C3', 'F3'] },
            { id: 'FsCsFs', name: 'Open F# (F#-C#-F#)',   short: 'F#-C#-F#', midi: [42, 49, 54], labels: ['F#2', 'C#3', 'F#3'] },
            { id: 'GBD',    name: 'Open G Triad (G-B-D)', short: 'G-B-D',    midi: [43, 47, 50], labels: ['G2', 'B2', 'D3'] }
        ],
        4: [
            { id: 'GDGB',   name: 'Open G (G-D-G-B)',          short: 'G-D-G-B',  midi: [43, 50, 55, 59], labels: ['G2', 'D3', 'G3', 'B3'] },
            { id: 'DADFs',  name: 'Open D (D-A-D-F#)',         short: 'D-A-D-F#', midi: [50, 57, 62, 66], labels: ['D3', 'A3', 'D4', 'F#4'] },
            { id: 'EBEGs',  name: 'Open E (E-B-E-G#)',         short: 'E-B-E-G#', midi: [40, 47, 52, 56], labels: ['E2', 'B2', 'E3', 'G#3'] },
            { id: 'AEACs',  name: 'Open A (A-E-A-C#)',         short: 'A-E-A-C#', midi: [45, 52, 57, 61], labels: ['A2', 'E3', 'A3', 'C#4'] },
            { id: 'CGCE',   name: 'Open C (C-G-C-E)',          short: 'C-G-C-E',  midi: [48, 55, 60, 64], labels: ['C3', 'G3', 'C4', 'E4'] },
            { id: 'DGBE',   name: 'Chicago / Guitar (D-G-B-E)',short: 'D-G-B-E',  midi: [50, 55, 59, 64], labels: ['D3', 'G3', 'B3', 'E4'] },
            { id: 'GDGBb',  name: 'Open G Minor (G-D-G-Bb)',   short: 'G-D-G-Bb', midi: [43, 50, 55, 58], labels: ['G2', 'D3', 'G3', 'Bb3'] }
        ]
    };

    const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    function freqToMidi(freq) {
        return 69 + 12 * Math.log2(freq / 440);
    }

    function midiToLabel(midi) {
        const rounded = Math.round(midi);
        const name = NOTE_NAMES[((rounded % 12) + 12) % 12];
        const octave = Math.floor(rounded / 12) - 1;
        return `${name}${octave}`;
    }

    // YIN pitch detection (optimized for guitar/CBG range 65Hz - 650Hz, mobile-mic sensitive)
    function detectPitchYIN(buffer, sampleRate) {
        const size = buffer.length;
        const half = Math.floor(size / 2);

        // RMS silence gate (sensitive enough for phone microphones)
        let rms = 0;
        for (let i = 0; i < size; i++) rms += buffer[i] * buffer[i];
        rms = Math.sqrt(rms / size);
        if (rms < 0.003) return { freq: null, rms };

        const minTau = Math.max(2, Math.floor(sampleRate / 650));
        const maxTau = Math.min(half - 1, Math.floor(sampleRate / 65));

        const diff = new Float32Array(maxTau + 1);
        for (let tau = minTau; tau <= maxTau; tau++) {
            let sum = 0;
            for (let i = 0; i < half; i++) {
                const delta = buffer[i] - buffer[i + tau];
                sum += delta * delta;
            }
            diff[tau] = sum;
        }

        // Cumulative mean normalized difference
        const cmndf = new Float32Array(maxTau + 1);
        cmndf[0] = 1;
        let runningSum = 0;
        for (let tau = 1; tau <= maxTau; tau++) {
            runningSum += diff[tau];
            cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
        }

        const threshold = 0.2;
        let tauEstimate = -1;
        for (let tau = minTau; tau <= maxTau; tau++) {
            if (cmndf[tau] < threshold) {
                while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
                    tau++;
                }
                tauEstimate = tau;
                break;
            }
        }

        if (tauEstimate === -1) return { freq: null, rms };

        // Parabolic interpolation for sub-sample accuracy
        let betterTau = tauEstimate;
        if (tauEstimate > minTau && tauEstimate < maxTau) {
            const s0 = cmndf[tauEstimate - 1];
            const s1 = cmndf[tauEstimate];
            const s2 = cmndf[tauEstimate + 1];
            const denom = 2 * (2 * s1 - s2 - s0);
            if (denom !== 0) {
                betterTau = tauEstimate + (s2 - s0) / denom;
            }
        }

        const freq = sampleRate / betterTau;
        return { freq: (freq >= 60 && freq <= 700) ? freq : null, rms };
    }

    function buildTunerUIHtml(isStandalone) {
        return `
            <div class="tuner-shell ${isStandalone ? 'tuner-standalone' : ''}">
                <!-- String Count & Tuning Controls -->
                <div class="tuner-controls d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    <div class="btn-group btn-group-sm" role="group" aria-label="Tuner string count">
                        <button type="button" class="btn btn-light fw-semibold" id="tunerBtn3">3-String</button>
                        <button type="button" class="btn btn-outline-light" id="tunerBtn4">4-String</button>
                    </div>
                    <select id="tunerPresetSelect" class="form-select form-select-sm tuner-select" aria-label="Select tuning"></select>
                </div>

                <!-- Pitch Display & Gauge -->
                <div class="tuner-display text-center">
                    <div class="tuner-status-pill" id="tunerStatusPill">Starting Microphone...</div>
                    <div class="tuner-note-readout" id="tunerNoteReadout">--</div>
                    <div class="tuner-freq-readout" id="tunerFreqReadout">Target: G-D-G (Open G)</div>
                    <div class="tuner-input-meter" title="Microphone input level">
                        <div class="tuner-input-meter-fill" id="tunerInputMeter"></div>
                    </div>

                    <!-- Semicircle / Bar Gauge -->
                    <div class="tuner-gauge-wrap my-3">
                        <div class="tuner-gauge-labels">
                            <span>♭ Flat</span>
                            <span class="tuner-gauge-center-label">0¢</span>
                            <span>Sharp ♯</span>
                        </div>
                        <div class="tuner-meter-track">
                            <div class="tuner-meter-zone"></div>
                            <div class="tuner-meter-center"></div>
                            <div class="tuner-meter-needle" id="tunerNeedle"></div>
                        </div>
                        <div class="tuner-cents-readout" id="tunerCentsReadout">0¢</div>
                    </div>
                </div>

                <!-- String Peg Buttons (tap to hear reference tone & optionally lock) -->
                <div class="tuner-strings-wrap mb-3">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="tuner-section-label">Strings <span class="opacity-75">(tap for reference tone)</span></span>
                        <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none tuner-auto-btn active" id="tunerAutoBtn">Auto Detect</button>
                    </div>
                    <div class="tuner-strings-grid" id="tunerStringsGrid"></div>
                </div>

                <!-- Standalone / Install Actions -->
                <div class="tuner-footer-actions mt-3 pt-3 border-top border-secondary d-flex flex-wrap align-items-center justify-content-between gap-2">
                    ${isStandalone
                        ? `<a href="songs.html" class="btn btn-sm btn-outline-light"><i class="bi bi-arrow-left me-1"></i>Back to Michael James Guitars</a>
                           <button type="button" class="btn btn-sm btn-accent fw-semibold" id="tunerInstallBtn">
                               <i class="bi bi-download me-1"></i>Install App
                           </button>`
                        : `<span class="small text-secondary">Want the tuner on your home screen?</span>
                           <a href="tuner.html" class="btn btn-sm btn-accent">
                               <i class="bi bi-phone me-1"></i>Open Standalone App
                           </a>`
                    }
                </div>
                <div class="tuner-install-help small text-light mt-2 d-none" id="tunerInstallHelp"></div>
            </div>
        `;
    }

    function initTuner() {
        const standaloneMount = document.getElementById('tunerAppMount');
        const isStandalone = Boolean(standaloneMount);

        let modalInstance = null;
        let modalEl = null;

        if (isStandalone) {
            standaloneMount.innerHTML = buildTunerUIHtml(true);
        } else {
            // Inject Bootstrap Modal once
            const wrapper = document.createElement('div');
            wrapper.innerHTML = `
                <div class="modal fade" id="cbgTunerModal" tabindex="-1" aria-labelledby="cbgTunerModalLabel" aria-hidden="true">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content tuner-modal-content">
                            <div class="modal-header border-secondary">
                                <h5 class="modal-title fw-bold text-white" id="cbgTunerModalLabel">
                                    <i class="bi bi-soundwave me-2" style="color: #30BDB7;"></i>CBG Tuner
                                </h5>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body p-3">
                                ${buildTunerUIHtml(false)}
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(wrapper.firstElementChild);
            modalEl = document.getElementById('cbgTunerModal');
            modalInstance = new bootstrap.Modal(modalEl);

            // Wire up all [data-open-tuner] triggers
            document.querySelectorAll('[data-open-tuner]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    // Sync with chord chart tuning if present on chords.html
                    syncFromPageParams();
                    modalInstance.show();
                    startMic();
                });
            });
        }

        // State
        let stringCount = 3;
        let currentTuning = TUNER_PRESETS[3][0];
        let lockedStringIdx = null; // null = auto detect
        let isListening = false;
        let audioCtx = null;
        let analyser = null;
        let silentGain = null;
        let micSource = null;
        let micStream = null;
        let rafId = null;
        let timeData = null;
        let smoothedCents = 0;
        let lastDetectedAt = 0;
        let muteMicUntil = 0;
        let deferredInstallPrompt = null;

        // DOM refs
        const btn3 = document.getElementById('tunerBtn3');
        const btn4 = document.getElementById('tunerBtn4');
        const presetSelect = document.getElementById('tunerPresetSelect');
        const statusPill = document.getElementById('tunerStatusPill');
        const noteReadout = document.getElementById('tunerNoteReadout');
        const freqReadout = document.getElementById('tunerFreqReadout');
        const inputMeterEl = document.getElementById('tunerInputMeter');
        const needleEl = document.getElementById('tunerNeedle');
        const centsReadout = document.getElementById('tunerCentsReadout');
        const stringsGrid = document.getElementById('tunerStringsGrid');
        const autoBtn = document.getElementById('tunerAutoBtn');
        const installBtn = document.getElementById('tunerInstallBtn');
        const installHelp = document.getElementById('tunerInstallHelp');

        function ensureAudioCtx() {
            if (!audioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) audioCtx = new AC();
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            return audioCtx;
        }

        let toneCtx = null;

        function setAudioSession(type) {
            try {
                if (navigator.audioSession) navigator.audioSession.type = type;
            } catch {}
        }

        function playReferenceTone(midi) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;

            // Route audio to loudspeaker (even if iPhone ringer switch is on Silent)
            setAudioSession(isListening ? 'play-and-record' : 'playback');

            if (!toneCtx || toneCtx.state === 'closed' || toneCtx.state === 'interrupted') {
                toneCtx = new AC();
            }
            if (toneCtx.state === 'suspended') {
                toneCtx.resume().catch(() => {});
            }

            // Briefly pause mic readout so tuner doesn't react to its own speaker
            muteMicUntil = performance.now() + 1800;

            const ctx = toneCtx;
            const now = ctx.currentTime + 0.01;
            const freq = midiToFreq(midi);
            const duration = 1.9;

            // Layer fundamental + 2nd/3rd/4th harmonics so low CBG notes (G2/D3/E2) project clearly on phone speakers
            const master = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(freq * 10, 4200), now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.8, 650), now + duration);

            master.gain.setValueAtTime(0.0001, now);
            master.gain.linearRampToValueAtTime(0.7, now + 0.015);
            master.gain.exponentialRampToValueAtTime(0.001, now + duration);

            const harmonics = [
                { mult: 1, type: 'triangle', vol: 0.42 },
                { mult: 2, type: 'triangle', vol: 0.34 },
                { mult: 3, type: 'sine',     vol: 0.16 },
                { mult: 4, type: 'sine',     vol: 0.08 }
            ];

            harmonics.forEach(h => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = h.type;
                osc.frequency.setValueAtTime(freq * h.mult, now);
                g.gain.value = h.vol;
                osc.connect(g);
                g.connect(filter);
                osc.start(now);
                osc.stop(now + duration + 0.05);
            });

            filter.connect(master);
            master.connect(ctx.destination);
        }

        function populatePresets(preferredId) {
            const list = TUNER_PRESETS[stringCount];
            presetSelect.innerHTML = '';
            list.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = t.name;
                presetSelect.appendChild(opt);
            });
            currentTuning = list.find(t => t.id === preferredId) || list[0];
            presetSelect.value = currentTuning.id;
            lockedStringIdx = null;
            renderStringButtons();
            resetDisplay();
        }

        function renderStringButtons() {
            stringsGrid.innerHTML = '';
            autoBtn.classList.toggle('active', lockedStringIdx === null);

            currentTuning.midi.forEach((m, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `tuner-string-btn${lockedStringIdx === idx ? ' locked' : ''}`;
                btn.dataset.stringIdx = String(idx);
                const hz = midiToFreq(m).toFixed(1);
                btn.innerHTML = `
                    <span class="tuner-str-num">Str ${idx + 1}</span>
                    <span class="tuner-str-note">${currentTuning.labels[idx]}</span>
                    <span class="tuner-str-hz">${hz} Hz</span>
                `;
                btn.addEventListener('click', () => {
                    lockedStringIdx = (lockedStringIdx === idx) ? null : idx;
                    renderStringButtons();
                    playReferenceTone(m);
                    if (lockedStringIdx !== null) {
                        freqReadout.textContent = `Locked: ${currentTuning.labels[idx]} (${hz} Hz)`;
                    } else {
                        freqReadout.textContent = `Target: ${currentTuning.short} (${currentTuning.name.split(' (')[0]})`;
                    }
                });
                stringsGrid.appendChild(btn);
            });
        }

        function resetDisplay() {
            noteReadout.textContent = '--';
            noteReadout.className = 'tuner-note-readout';
            centsReadout.textContent = '0¢';
            needleEl.style.left = '50%';
            needleEl.className = 'tuner-meter-needle';
            if (isListening) {
                statusPill.textContent = 'Listening — Pluck a string';
                statusPill.className = 'tuner-status-pill listening';
            } else {
                statusPill.textContent = 'Tap here to enable microphone';
                statusPill.className = 'tuner-status-pill';
            }
            freqReadout.textContent = `Target: ${currentTuning.short} (${currentTuning.name.split(' (')[0]})`;
            stringsGrid.querySelectorAll('.tuner-string-btn').forEach(b => b.classList.remove('detected', 'in-tune'));
        }

        function setStringCount(count, preferredId) {
            stringCount = count;
            btn3.className = count === 3 ? 'btn btn-light fw-semibold' : 'btn btn-outline-light';
            btn4.className = count === 4 ? 'btn btn-light fw-semibold' : 'btn btn-outline-light';
            populatePresets(preferredId);
        }

        function syncFromPageParams() {
            const params = new URLSearchParams(window.location.search);
            const s = params.get('strings');
            const t = params.get('tuning');
            if (s === '3' || s === '4') {
                setStringCount(parseInt(s, 10), t);
            }
        }

        // Microphone start/stop (mobile Safari & Android Chrome PWA lifecycle hardened)
        let micStarting = false;
        let resumePending = false;

        function hasLiveMicTrack() {
            if (!micStream) return false;
            const tracks = micStream.getAudioTracks();
            return tracks.length > 0 && tracks.some(t => t.readyState === 'live' && !t.muted);
        }

        function isMicHealthy() {
            return isListening && hasLiveMicTrack() && audioCtx && audioCtx.state === 'running';
        }

        function armTapToResume() {
            const onTap = () => {
                if (!isMicHealthy() && (isStandalone || (modalEl && modalEl.classList.contains('show')))) {
                    startMic();
                }
            };
            document.addEventListener('pointerdown', onTap, { once: true });
        }

        async function startMic() {
            if (micStarting) return;

            if (isListening) {
                if (hasLiveMicTrack() && audioCtx && audioCtx.state !== 'closed' && audioCtx.state !== 'interrupted') {
                    if (audioCtx.state === 'suspended') {
                        try {
                            await audioCtx.resume();
                            statusPill.textContent = 'Listening — Pluck a string';
                            statusPill.className = 'tuner-status-pill listening';
                        } catch {}
                    }
                    return;
                }
                // Stale/ended track or interrupted AudioContext after backgrounding — tear down and restart cleanly
                stopMic();
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                statusPill.textContent = 'Microphone requires HTTPS or localhost';
                statusPill.className = 'tuner-status-pill error';
                return;
            }

            micStarting = true;
            try {
                // Recreate AudioContext if iOS left it closed or interrupted
                if (audioCtx && (audioCtx.state === 'closed' || audioCtx.state === 'interrupted')) {
                    try { await audioCtx.close(); } catch {}
                    audioCtx = null;
                }

                // Create/resume AudioContext synchronously inside user gesture if possible
                const ctx = ensureAudioCtx();
                if (ctx && ctx.state === 'suspended') {
                    ctx.resume().catch(() => {});
                }

                // Request mic with raw audio constraints, falling back to { audio: true } on mobile Safari
                try {
                    micStream = await navigator.mediaDevices.getUserMedia({
                        audio: {
                            echoCancellation: false,
                            noiseSuppression: false,
                            autoGainControl: false
                        }
                    });
                } catch (constraintErr) {
                    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                }

                // Watch for OS killing the mic track (app switch, lock screen, phone call, Siri)
                micStream.getAudioTracks().forEach(track => {
                    track.addEventListener('ended', () => {
                        if (isListening) {
                            resumePending = true;
                            stopMic();
                            statusPill.textContent = 'Mic paused — Tap to resume';
                            statusPill.className = 'tuner-status-pill flat';
                            armTapToResume();
                        }
                    });
                });

                // Re-resume AudioContext after permission prompt resolves (critical for iOS Safari)
                if (ctx && ctx.state === 'suspended') {
                    await ctx.resume();
                }

                micSource = ctx.createMediaStreamSource(micStream);
                analyser = ctx.createAnalyser();
                analyser.fftSize = 4096;
                analyser.smoothingTimeConstant = 0;

                // Connect through a 0-gain node to destination so WebKit/iOS always pulls audio frames
                silentGain = ctx.createGain();
                silentGain.gain.value = 0;
                micSource.connect(analyser);
                analyser.connect(silentGain);
                silentGain.connect(ctx.destination);

                timeData = new Float32Array(analyser.fftSize);
                isListening = true;
                resumePending = false;

                if (ctx.state !== 'running') {
                    statusPill.textContent = 'Tap anywhere to resume tuner';
                    statusPill.className = 'tuner-status-pill flat';
                    armTapToResume();
                } else {
                    statusPill.textContent = 'Listening — Pluck a string';
                    statusPill.className = 'tuner-status-pill listening';
                }

                tick();
            } catch (err) {
                statusPill.textContent = 'Tap here to enable microphone';
                statusPill.className = 'tuner-status-pill error';
                armTapToResume();
            } finally {
                micStarting = false;
            }
        }

        function stopMic() {
            isListening = false;
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (micSource) {
                try { micSource.disconnect(); } catch {}
                micSource = null;
            }
            if (analyser) {
                try { analyser.disconnect(); } catch {}
                analyser = null;
            }
            if (silentGain) {
                try { silentGain.disconnect(); } catch {}
                silentGain = null;
            }
            if (micStream) {
                micStream.getTracks().forEach(track => track.stop());
                micStream = null;
            }
            if (inputMeterEl) inputMeterEl.style.width = '0%';
            resetDisplay();
        }

        function tick() {
            if (!isListening || !analyser) return;
            rafId = requestAnimationFrame(tick);

            const now = performance.now();
            if (now < muteMicUntil) return;

            if (audioCtx && audioCtx.state !== 'running') {
                statusPill.textContent = 'Tap anywhere to resume tuner';
                statusPill.className = 'tuner-status-pill flat';
                return;
            }

            if (!hasLiveMicTrack()) {
                resumePending = true;
                stopMic();
                statusPill.textContent = 'Mic paused — Tap to resume';
                statusPill.className = 'tuner-status-pill flat';
                armTapToResume();
                return;
            }

            analyser.getFloatTimeDomainData(timeData);
            const { freq, rms } = detectPitchYIN(timeData, audioCtx.sampleRate);

            // Update live mic input level bar
            if (inputMeterEl) {
                const levelPct = Math.min(100, Math.round(rms * 650));
                inputMeterEl.style.width = `${levelPct}%`;
            }

            if (!freq) {
                if (lastDetectedAt && (now - lastDetectedAt > 1200)) {
                    lastDetectedAt = 0;
                    resetDisplay();
                }
                return;
            }

            lastDetectedAt = now;
            const detectedMidi = freqToMidi(freq);

            // Pick target string (locked or closest in current tuning)
            let targetIdx = lockedStringIdx;
            if (targetIdx === null) {
                let bestDist = Infinity;
                currentTuning.midi.forEach((m, idx) => {
                    const dist = Math.abs(detectedMidi - m);
                    if (dist < bestDist) {
                        bestDist = dist;
                        targetIdx = idx;
                    }
                });
            }

            const targetMidi = currentTuning.midi[targetIdx];
            const rawCents = (detectedMidi - targetMidi) * 100;

            // Smooth needle movement
            const clampedCents = Math.max(-50, Math.min(50, rawCents));
            smoothedCents = smoothedCents * 0.72 + clampedCents * 0.28;

            const inTune = Math.abs(rawCents) <= 5;
            const close = Math.abs(rawCents) <= 15;

            // Update string highlight
            stringsGrid.querySelectorAll('.tuner-string-btn').forEach((btn, idx) => {
                btn.classList.toggle('detected', idx === targetIdx);
                btn.classList.toggle('in-tune', idx === targetIdx && inTune);
            });

            // Update readout
            const targetLabel = currentTuning.labels[targetIdx];
            const targetHz = midiToFreq(targetMidi).toFixed(1);
            noteReadout.textContent = Math.abs(rawCents) <= 250 ? targetLabel : midiToLabel(detectedMidi);
            noteReadout.className = `tuner-note-readout ${inTune ? 'in-tune' : (close ? 'close' : 'off')}`;

            freqReadout.textContent = `${freq.toFixed(1)} Hz  (Target ${targetLabel}: ${targetHz} Hz)`;

            const roundedCents = Math.round(rawCents);
            centsReadout.textContent = `${roundedCents > 0 ? '+' : ''}${roundedCents}¢`;

            // Needle position (0% = -50¢, 50% = 0¢, 100% = +50¢)
            const pct = 50 + (smoothedCents / 50) * 46;
            needleEl.style.left = `${Math.max(4, Math.min(96, pct))}%`;
            needleEl.className = `tuner-meter-needle ${inTune ? 'in-tune' : (close ? 'close' : 'off')}`;

            if (inTune) {
                statusPill.textContent = 'In Tune ✓';
                statusPill.className = 'tuner-status-pill in-tune';
            } else if (rawCents < 0) {
                statusPill.textContent = 'Too Flat — Tune Up ↑';
                statusPill.className = 'tuner-status-pill flat';
            } else {
                statusPill.textContent = 'Too Sharp — Tune Down ↓';
                statusPill.className = 'tuner-status-pill sharp';
            }
        }

        // Event Listeners
        btn3.addEventListener('click', () => setStringCount(3));
        btn4.addEventListener('click', () => setStringCount(4));
        presetSelect.addEventListener('change', (e) => {
            const found = TUNER_PRESETS[stringCount].find(t => t.id === e.target.value);
            if (found) {
                currentTuning = found;
                lockedStringIdx = null;
                renderStringButtons();
                resetDisplay();
            }
        });
        autoBtn.addEventListener('click', () => {
            lockedStringIdx = null;
            renderStringButtons();
            resetDisplay();
        });
        statusPill.style.cursor = 'pointer';
        statusPill.addEventListener('click', () => {
            startMic();
        });

        if (modalEl) {
            modalEl.addEventListener('hidden.bs.modal', () => {
                stopMic();
            });
        }

        // Standalone PWA Install handling
        if (isStandalone && installBtn) {
            const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
            if (isStandaloneMode) {
                installBtn.classList.add('d-none');
            }

            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                deferredInstallPrompt = e;
                installBtn.classList.remove('d-none');
            });

            window.addEventListener('appinstalled', () => {
                deferredInstallPrompt = null;
                installBtn.classList.add('d-none');
                installHelp.textContent = 'CBG Tuner installed!';
                installHelp.classList.remove('d-none');
            });

            installBtn.addEventListener('click', async () => {
                if (deferredInstallPrompt) {
                    deferredInstallPrompt.prompt();
                    await deferredInstallPrompt.userChoice;
                    deferredInstallPrompt = null;
                } else {
                    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
                    installHelp.innerHTML = isIOS
                        ? '<i class="bi bi-info-circle me-1"></i>On iPhone/iPad: tap the <strong>Share</strong> button in Safari, then choose <strong>Add to Home Screen</strong>.'
                        : '<i class="bi bi-info-circle me-1"></i>To install: open your browser menu and choose <strong>Install App</strong> or <strong>Add to Home Screen</strong>.';
                    installHelp.classList.remove('d-none');
                }
            });
        }

        // Initialize default (3-string Open G) or URL params
        const params = new URLSearchParams(window.location.search);
        const initStrings = params.get('strings') === '4' ? 4 : 3;
        const initTuning = params.get('tuning') || (initStrings === 4 ? 'GDGB' : 'GDG');
        setStringCount(initStrings, initTuning);

        // Auto-start & resume microphone across mobile PWA background/foreground transitions
        function handleResume() {
            const shouldBeActive = isStandalone || (modalEl && modalEl.classList.contains('show'));
            if (!shouldBeActive || document.hidden) return;
            if (!isMicHealthy() || resumePending) {
                startMic();
            }
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                // Keep the existing mic stream alive across quick app switches (avoids extra iOS prompts);
                // only re-acquire getUserMedia if the OS actually ended the track.
                setTimeout(handleResume, 180);
            }
        });

        window.addEventListener('pageshow', () => {
            setTimeout(handleResume, 180);
        });

        window.addEventListener('focus', () => {
            setTimeout(handleResume, 180);
        });

        if (isStandalone) {
            startMic();
            armTapToResume();
        }
    }

    document.addEventListener('DOMContentLoaded', initTuner);
})();
