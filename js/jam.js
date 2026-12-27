(function () {
    const tracks = Array.isArray(window.CBG_JAM_TRACKS) ? window.CBG_JAM_TRACKS : [];

    // =========================================================
    // CBG TUNINGS & CHORD SOLVER (matches chordsScripts & cbgTabViewer)
    // =========================================================
    const NOTE_TO_PC = {
        'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'Fb': 4,
        'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11
    };

    const TUNINGS = {
        3: [
            { id: 'GDG', name: '3-Str Open G (G-D-G)', labels: ['G', 'D', 'G'], midi: [43, 50, 55] },
            { id: 'DAD', name: '3-Str Open D (D-A-D)', labels: ['D', 'A', 'D'], midi: [50, 57, 62] },
            { id: 'EBE', name: '3-Str Open E (E-B-E)', labels: ['E', 'B', 'E'], midi: [40, 47, 52] },
            { id: 'AEA', name: '3-Str Open A (A-E-A)', labels: ['A', 'E', 'A'], midi: [45, 52, 57] },
            { id: 'CGC', name: '3-Str Open C (C-G-C)', labels: ['C', 'G', 'C'], midi: [48, 55, 60] }
        ],
        4: [
            { id: 'GDGB',  name: '4-Str Open G (G-D-G-B)',  labels: ['G', 'D', 'G', 'B'],  midi: [43, 50, 55, 59] },
            { id: 'DADFs', name: '4-Str Open D (D-A-D-F#)', labels: ['D', 'A', 'D', 'F#'], midi: [50, 57, 62, 66] },
            { id: 'DGBE',  name: '4-Str Chicago (D-G-B-E)', labels: ['D', 'G', 'B', 'E'],  midi: [50, 55, 59, 64] }
        ]
    };

    const CHORD_DEFS = {
        maj:  { tones: [0, 4, 7],        req3: [0, 4],     req4: [0, 4, 7] },
        min:  { tones: [0, 3, 7],        req3: [0, 3],     req4: [0, 3, 7] },
        '7':  { tones: [0, 4, 7, 10],    req3: [0, 4, 10], req4: [0, 4, 10] },
        m7:   { tones: [0, 3, 7, 10],    req3: [0, 3, 10], req4: [0, 3, 10] },
        '6':  { tones: [0, 4, 7, 9],     req3: [0, 4, 9],  req4: [0, 4, 9] },
        maj7: { tones: [0, 4, 7, 11],    req3: [0, 4, 11], req4: [0, 4, 11] },
        '9':  { tones: [0, 4, 7, 10, 2], req3: [0, 10, 2], req4: [0, 4, 10, 2] },
        dim7: { tones: [0, 3, 6, 9],     req3: [0, 3, 6],  req4: [0, 3, 6, 9] }
    };

    const PC_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const PC_NAMES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const FLAT_KEY_PCS = new Set([0, 3, 5, 7, 10]); // C, Eb, F, G (blues/minor), Bb

    const SCALES = {
        blues:      { name: 'Blues Scale',      intervals: [0, 3, 5, 6, 7, 10],    blueNote: 6 },
        minPent:    { name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10],       blueNote: -1 },
        majPent:    { name: 'Major Pentatonic', intervals: [0, 2, 4, 7, 9],        blueNote: -1 },
        mixolydian: { name: 'Mixolydian',       intervals: [0, 2, 4, 5, 7, 9, 10], blueNote: -1 },
        dorian:     { name: 'Dorian',           intervals: [0, 2, 3, 5, 7, 9, 10], blueNote: -1 },
        major:      { name: 'Major Scale',      intervals: [0, 2, 4, 5, 7, 9, 11], blueNote: -1 }
    };

    function getNoteNamesForKey(keyStr) {
        const p = parseChordSymbol(keyStr);
        if (!p) return PC_NAMES_FLAT;
        return FLAT_KEY_PCS.has(p.pc) ? PC_NAMES_FLAT : PC_NAMES_SHARP;
    }

    const CURATED_151 = {
        0:  { maj:[0,0,4],   min:[0,0,3],   '7':[0,3,4],   m7:[0,3,3],   '6':[0,2,4],   maj7:[0,4,4],   '9':[0,3,2],    dim7:[0,2,3] },
        1:  { maj:[1,1,1],   min:[1,1,4],   '7':[8,10,11], m7:[1,4,4],   '6':[1,3,1],   maj7:[1,1,0],   '9':[1,4,3],    dim7:[1,3,4] },
        2:  { maj:[2,2,2],   min:[2,2,5],   '7':[2,2,0],   m7:[2,5,5],   '6':[2,4,2],   maj7:[2,2,1],   '9':[2,5,4],    dim7:[2,4,5] },
        3:  { maj:[3,3,3],   min:[3,3,6],   '7':[3,0,1],   m7:[3,6,6],   '6':[3,5,3],   maj7:[3,3,2],   '9':[3,6,5],    dim7:[3,5,6] },
        4:  { maj:[4,4,4],   min:[4,0,4],   '7':[4,1,2],   m7:[4,7,7],   '6':[4,6,4],   maj7:[4,4,3],   '9':[4,7,6],    dim7:[4,6,7] },
        5:  { maj:[5,2,0],   min:[5,5,8],   '7':[0,2,3],   m7:[5,8,8],   '6':[5,2,2],   maj7:[5,2,4],   '9':[5,8,7],    dim7:[5,7,8] },
        6:  { maj:[6,6,6],   min:[6,6,9],   '7':[1,3,4],   m7:[6,9,9],   '6':[6,3,3],   maj7:[6,3,5],   '9':[6,9,8],    dim7:[6,8,9] },
        7:  { maj:[2,0,2],   min:[7,7,10],  '7':[7,4,5],   m7:[7,10,10], '6':[7,4,4],   maj7:[7,4,6],   '9':[7,10,9],   dim7:[7,9,10] },
        8:  { maj:[0,1,3],   min:[8,8,11],  '7':[8,5,6],   m7:[8,11,11], '6':[8,5,5],   maj7:[8,5,7],   '9':[8,11,10],  dim7:[8,10,11] },
        9:  { maj:[1,2,4],   min:[0,2,4],   '7':[9,6,7],   m7:[9,12,12], '6':[9,6,6],   maj7:[9,6,8],   '9':[9,12,11],  dim7:[9,11,12] },
        10: { maj:[5,3,2],   min:[1,3,1],   '7':[5,7,8],   m7:[10,13,13],'6':[10,7,7],  maj7:[10,7,9],  '9':[10,13,12], dim7:[10,12,13] },
        11: { maj:[6,4,3],   min:[2,4,2],   '7':[11,8,9],  m7:[11,14,14],'6':[11,8,8],  maj7:[11,8,10], '9':[11,14,13], dim7:[11,13,14] }
    };

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function parseChordSymbol(sym) {
        const m = String(sym).trim().match(/^([A-G][#b]?)(.*)$/);
        if (!m) return null;
        const pc = NOTE_TO_PC[m[1]];
        if (pc === undefined) return null;
        const rawSuffix = (m[2] || '').trim();
        const s = rawSuffix.toLowerCase();
        let quality = 'maj';
        if (s === '' || s === 'maj') quality = 'maj';
        else if (s === 'm' || s === 'min') quality = 'min';
        else if (s === '7') quality = '7';
        else if (s === 'm7' || s === 'min7') quality = 'm7';
        else if (s === '6') quality = '6';
        else if (s === 'maj7' || s === 'Δ7') quality = 'maj7';
        else if (s === '9') quality = '9';
        else if (s.startsWith('dim')) quality = 'dim7';
        return { root: m[1], pc, rawSuffix, quality };
    }

    function applyBlues7th(sym, use7th) {
        if (!use7th) return sym;
        const p = parseChordSymbol(sym);
        if (!p) return sym;
        if (p.quality === 'maj') return p.root + '7';
        return sym;
    }

    function is151(midi) {
        return midi.length === 3 && (midi[1] - midi[0]) === 7 && (midi[2] - midi[0]) === 12;
    }

    function solveVoicing(midiTuning, rootPc, quality) {
        if (is151(midiTuning)) {
            const offset = (rootPc - (midiTuning[0] % 12) + 12) % 12;
            if (CURATED_151[offset] && CURATED_151[offset][quality]) {
                return CURATED_151[offset][quality];
            }
        }
        const def = CHORD_DEFS[quality] || CHORD_DEFS.maj;
        const n = midiTuning.length;
        const allowed = new Set(def.tones.map(t => (rootPc + t) % 12));
        const req = (n === 3 ? def.req3 : def.req4).map(t => (rootPc + t) % 12);

        const cands = midiTuning.map(openM => {
            const arr = [];
            for (let f = 0; f <= 12; f++) if (allowed.has((openM + f) % 12)) arr.push(f);
            return arr;
        });

        let best = null;
        const cur = new Array(n);
        function search(maxSpan) {
            best = null;
            function dfs(i) {
                if (i === n) {
                    const nz = cur.filter(f => f > 0);
                    const minF = nz.length ? Math.min(...nz) : 0;
                    const maxF = nz.length ? Math.max(...nz) : 0;
                    if (nz.length && maxF - minF > maxSpan) return;
                    if (nz.length < n && maxF > 5) return;
                    const pcs = new Set(cur.map((f, idx) => (midiTuning[idx] + f) % 12));
                    for (const r of req) if (!pcs.has(r)) return;
                    const span = nz.length ? maxF - minF : 0;
                    const avg = cur.reduce((a, b) => a + b, 0) / n;
                    const bassBonus = ((midiTuning[0] + cur[0]) % 12) === rootPc ? 0 : 1.5;
                    const score = avg * 1.1 + span * 1.6 + bassBonus - pcs.size * 1.2 - (n - nz.length) * 0.4;
                    if (!best || score < best.score) best = { frets: [...cur], score };
                    return;
                }
                for (const f of cands[i]) { cur[i] = f; dfs(i + 1); }
            }
            dfs(0);
            return best;
        }
        const res = search(3) || search(4) || search(5);
        return res ? res.frets : midiTuning.map(() => 0);
    }

    function renderMiniDiagramSvg(frets, leftHanded) {
        const disp = leftHanded ? [...frets].reverse() : frets;
        const n = disp.length;
        const nz = disp.filter(f => f > 0);
        const minF = nz.length ? Math.min(...nz) : 1;
        const maxF = nz.length ? Math.max(...nz) : 1;
        const baseFret = maxF > 4 ? minF : 1;
        const numFrets = Math.max(4, maxF - baseFret + 1);

        const w = 78, h = 84;
        const padL = 16, padR = 10, padT = 15, padB = 13;
        const gW = w - padL - padR;
        const gH = h - padT - padB;
        const sStep = gW / (n - 1);
        const fStep = gH / numFrets;

        let svg = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="chord-svg" role="img">`;
        if (baseFret === 1) {
            svg += `<line x1="${padL - 1}" y1="${padT}" x2="${padL + gW + 1}" y2="${padT}" stroke="var(--diagram-ink, #0f172a)" stroke-width="2.8" />`;
        } else {
            svg += `<line x1="${padL}" y1="${padT}" x2="${padL + gW}" y2="${padT}" stroke="var(--diagram-muted, #556677)" stroke-width="1.2" />`;
            svg += `<text x="${padL - 5}" y="${padT + fStep * 0.7}" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--diagram-ink, #0f172a)">${baseFret}</text>`;
        }
        for (let f = 1; f <= numFrets; f++) {
            const y = padT + f * fStep;
            svg += `<line x1="${padL}" y1="${y}" x2="${padL + gW}" y2="${y}" stroke="var(--diagram-fret, #94a3b8)" stroke-width="1" />`;
        }
        for (let s = 0; s < n; s++) {
            const x = padL + s * sStep;
            svg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + gH}" stroke="var(--diagram-string, #334155)" stroke-width="1.2" />`;
        }

        if (nz.length >= 2) {
            const pos = [];
            for (let s = 0; s < n; s++) if (disp[s] === minF) pos.push(s);
            if (pos.length >= 2) {
                let ok = true;
                for (let s = pos[0]; s <= pos[pos.length - 1]; s++) if (disp[s] < minF) ok = false;
                if (ok) {
                    const y = padT + (minF - baseFret + 0.5) * fStep;
                    svg += `<line x1="${padL + pos[0] * sStep}" y1="${y}" x2="${padL + pos[pos.length - 1] * sStep}" y2="${y}" stroke="var(--diagram-ink, #0f172a)" stroke-width="6.5" stroke-linecap="round" />`;
                }
            }
        }

        for (let s = 0; s < n; s++) {
            const f = disp[s];
            const x = padL + s * sStep;
            if (f === 0) {
                svg += `<circle cx="${x}" cy="${padT - 6}" r="3" fill="none" stroke="var(--diagram-ink, #0f172a)" stroke-width="1.4" />`;
            } else {
                const y = padT + (f - baseFret + 0.5) * fStep;
                svg += `<circle cx="${x}" cy="${y}" r="4.2" fill="var(--diagram-ink, #0f172a)" />`;
            }
            svg += `<text x="${x}" y="${padT + gH + 10}" text-anchor="middle" font-size="7.5" fill="var(--diagram-muted, #556677)">${f}</text>`;
        }
        svg += '</svg>';
        return svg;
    }

    // Web Audio chord strummer
    let audioCtx = null;
    function strumChord(frets, midiTuning) {
        try {
            if (navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch {}
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx || audioCtx.state === 'closed' || audioCtx.state === 'interrupted') {
            audioCtx = new AC();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        const now = audioCtx.currentTime + 0.015;
        frets.forEach((f, idx) => {
            const startTime = now + idx * 0.042;
            const freq = 440 * Math.pow(2, (midiTuning[idx] + f - 69) / 12);
            const dur = 1.4;
            const filter = audioCtx.createBiquadFilter();
            const gain = audioCtx.createGain();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(freq * 9, 4200), startTime);
            filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.5, 550), startTime + dur);

            gain.gain.setValueAtTime(0.0001, startTime);
            gain.gain.linearRampToValueAtTime(0.3, startTime + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

            [
                { mult: 1, type: 'triangle', vol: 0.48 },
                { mult: 2, type: 'triangle', vol: 0.34 },
                { mult: 3, type: 'sine',     vol: 0.18 }
            ].forEach(h => {
                const osc = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                osc.type = h.type;
                osc.frequency.setValueAtTime(freq * h.mult, startTime);
                g.gain.value = h.vol;
                osc.connect(g);
                g.connect(filter);
                osc.start(startTime);
                osc.stop(startTime + dur + 0.05);
            });
            filter.connect(gain);
            gain.connect(audioCtx.destination);
        });
    }

    function pluckNote(midi) {
        try {
            if (navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch {}
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx || audioCtx.state === 'closed' || audioCtx.state === 'interrupted') {
            audioCtx = new AC();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        const startTime = audioCtx.currentTime + 0.01;
        const freq = 440 * Math.pow(2, (midi - 69) / 12);
        const dur = 1.25;
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(freq * 9, 4400), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.5, 600), startTime + dur);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(0.32, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

        [
            { mult: 1, type: 'triangle', vol: 0.5 },
            { mult: 2, type: 'triangle', vol: 0.34 },
            { mult: 3, type: 'sine',     vol: 0.16 }
        ].forEach(h => {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = h.type;
            osc.frequency.setValueAtTime(freq * h.mult, startTime);
            g.gain.value = h.vol;
            osc.connect(g);
            g.connect(filter);
            osc.start(startTime);
            osc.stop(startTime + dur + 0.05);
        });
        filter.connect(gain);
        gain.connect(audioCtx.destination);
    }

    // =========================================================
    // STATE & YOUTUBE IFRAME PLAYER SYNC
    // =========================================================
    const state = {
        currentTrack: null,
        selectedKeyFilter: '',
        searchQuery: '',
        strings: 3,
        tuningId: 'GDG',
        use7th: false,
        leftHanded: false,
        liveSync: true,
        syncOffset: 0, // seconds added to track.startOffset
        bpmOverride: null,
        activeTab: 'timeline', // 'timeline' | 'scales'
        scaleId: 'blues',
        targetChordNotes: true,
        manualChordPreview: '', // '' = follow live chord (or tonic when paused)
        activeBarIdx: -1,
        activeBeatIdx: -1
    };

    function getActiveBpm(track) {
        return state.bpmOverride || (track && track.bpm) || 60;
    }

    function loadSavedSync(track) {
        try {
            const raw = localStorage.getItem('mjgJamSync_' + track.id);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            // Ignore stale saved offsets if the track's calibrated startOffset/bpm was updated
            if (parsed.baseOffset !== (track.startOffset || 0) || parsed.baseBpm !== (track.bpm || 60)) {
                localStorage.removeItem('mjgJamSync_' + track.id);
                return null;
            }
            return parsed;
        } catch { return null; }
    }

    function saveSync(track) {
        try {
            localStorage.setItem('mjgJamSync_' + track.id, JSON.stringify({
                baseOffset: track.startOffset || 0,
                baseBpm: track.bpm || 60,
                syncOffset: state.syncOffset,
                bpmOverride: state.bpmOverride
            }));
        } catch {}
    }

    function clearSavedSync(track) {
        try {
            localStorage.removeItem('mjgJamSync_' + track.id);
        } catch {}
    }

    let ytPlayer = null;
    let ytApiReady = false;
    let ytPlayerReady = false;
    let pendingVideoId = null;
    let syncRaf = null;

    function getCurrentTuning() {
        const list = TUNINGS[state.strings] || TUNINGS[3];
        return list.find(t => t.id === state.tuningId) || list[0];
    }

    function loadYouTubeApi() {
        if (window.YT && window.YT.Player) {
            ytApiReady = true;
            if (pendingVideoId) initOrLoadYtPlayer(pendingVideoId);
            return;
        }
        window.onYouTubeIframeAPIReady = function () {
            ytApiReady = true;
            if (pendingVideoId) initOrLoadYtPlayer(pendingVideoId);
        };
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
    }

    function initOrLoadYtPlayer(videoId) {
        pendingVideoId = videoId;
        if (!ytApiReady) {
            // Render fallback iframe immediately while API script loads if needed
            return;
        }
        if (ytPlayer && ytPlayerReady && typeof ytPlayer.loadVideoById === 'function') {
            ytPlayer.cueVideoById(videoId);
            return;
        }
        const mount = document.getElementById('jamYtMount');
        if (!mount) return;
        const playerVars = {
            rel: 0,
            modestbranding: 1,
            playsinline: 1
        };
        if (window.location && /^https?:/.test(window.location.protocol)) {
            playerVars.origin = window.location.origin;
        }
        ytPlayer = new window.YT.Player('jamYtMount', {
            videoId: videoId,
            playerVars: playerVars,
            events: {
                onReady: function () {
                    ytPlayerReady = true;
                    const iframe = ytPlayer.getIframe && ytPlayer.getIframe();
                    if (iframe) {
                        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                    }
                    startSyncLoop();
                },
                onStateChange: function (e) {
                    updatePlayButtonState(e.data === window.YT.PlayerState.PLAYING);
                    if (e.data === window.YT.PlayerState.PLAYING) {
                        startSyncLoop();
                    } else if (e.data === window.YT.PlayerState.ENDED || e.data === window.YT.PlayerState.PAUSED) {
                        updateTimelineHighlightFromTime();
                    }
                }
            }
        });
    }

    function startSyncLoop() {
        if (syncRaf) cancelAnimationFrame(syncRaf);
        function tick() {
            updateTimelineHighlightFromTime();
            syncRaf = requestAnimationFrame(tick);
        }
        syncRaf = requestAnimationFrame(tick);
    }

    function updatePlayButtonState(isPlaying) {
        const btn = document.getElementById('jamPlayPauseBtn');
        if (!btn) return;
        btn.innerHTML = isPlaying
            ? '<i class="bi bi-pause-fill me-1"></i>Pause'
            : '<i class="bi bi-play-fill me-1"></i>Play';
        btn.classList.toggle('active', Boolean(isPlaying));
    }

    function updateTimelineHighlightFromTime() {
        const track = state.currentTrack;
        if (!track || !state.liveSync || !ytPlayer || !ytPlayerReady || typeof ytPlayer.getCurrentTime !== 'function') {
            clearActiveHighlight();
            return;
        }
        const pState = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
        if (pState === 3) return; // Hold current highlight while buffering
        if (pState !== 1 && pState !== 2) { // 1=PLAYING, 2=PAUSED
            clearActiveHighlight();
            return;
        }
        const bpm = getActiveBpm(track);
        const beatsPerBar = track.beatsPerBar || 4;
        const secPerBeat = 60 / bpm;
        const totalBars = (track.bars || []).length;
        if (!totalBars) return;

        const bar1Start = (track.startOffset || 0) + state.syncOffset;
        const t = ytPlayer.getCurrentTime() - bar1Start;
        const statusEl = document.getElementById('jamSyncStatus');
        if (t < 0) {
            clearActiveHighlight();
            if (statusEl) {
                const beatsLeft = Math.ceil(Math.abs(t) / secPerBeat);
                statusEl.textContent = beatsLeft <= beatsPerBar
                    ? `Count-in: ${beatsPerBar - beatsLeft + 1} / ${beatsPerBar}`
                    : `Intro (${Math.abs(t).toFixed(1)}s)`;
            }
            return;
        }
        const totalBeats = Math.floor(t / secPerBeat);
        const barIdx = Math.floor(totalBeats / beatsPerBar) % totalBars;
        const beatIdx = totalBeats % beatsPerBar;
        if (statusEl) {
            const curChord = normalizeBarChords(track.bars[barIdx]).join(' / ');
            const nextChord = normalizeBarChords(track.bars[(barIdx + 1) % totalBars]).join(' / ');
            statusEl.textContent = `Now: ${curChord} (Bar ${barIdx + 1} · Beat ${beatIdx + 1}) → Next: ${nextChord}`;
        }

        if (barIdx !== state.activeBarIdx || beatIdx !== state.activeBeatIdx) {
            state.activeBarIdx = barIdx;
            state.activeBeatIdx = beatIdx;
            applyActiveHighlight(barIdx, beatIdx);
        }
    }

    function clearActiveHighlight() {
        if (state.activeBarIdx === -1 && state.activeBeatIdx === -1) return;
        state.activeBarIdx = -1;
        state.activeBeatIdx = -1;
        document.querySelectorAll('.jam-bar-cell.is-playing').forEach(el => el.classList.remove('is-playing'));
        document.querySelectorAll('.jam-beat-dot.is-active').forEach(el => el.classList.remove('is-active'));
        applyScaleChordTargetHighlight();
    }

    function applyActiveHighlight(barIdx, beatIdx) {
        document.querySelectorAll('.jam-bar-cell.is-playing').forEach(el => el.classList.remove('is-playing'));
        document.querySelectorAll('.jam-beat-dot.is-active').forEach(el => el.classList.remove('is-active'));
        const barEl = document.querySelector(`.jam-bar-cell[data-bar-idx="${barIdx}"]`);
        if (barEl) {
            barEl.classList.add('is-playing');
            const beatEl = barEl.querySelector(`.jam-beat-dot[data-beat="${beatIdx}"]`);
            if (beatEl) beatEl.classList.add('is-active');
        }
        applyScaleChordTargetHighlight();
    }

    function getActiveChordForTargeting() {
        const track = state.currentTrack;
        if (!track) return null;
        if (state.manualChordPreview) return state.manualChordPreview;
        if (state.activeBarIdx >= 0 && track.bars && track.bars[state.activeBarIdx]) {
            const chords = normalizeBarChords(track.bars[state.activeBarIdx]);
            if (chords.length > 1) {
                const beatsPerBar = track.beatsPerBar || 4;
                const half = Math.max(1, Math.floor(beatsPerBar / chords.length));
                const idx = Math.min(chords.length - 1, Math.floor(Math.max(0, state.activeBeatIdx) / half));
                return chords[idx];
            }
            return chords[0];
        }
        if (track.bars && track.bars.length) {
            return normalizeBarChords(track.bars[0])[0];
        }
        return track.key || null;
    }

    function applyScaleChordTargetHighlight() {
        const mount = document.getElementById('jamScaleFretboard');
        const readout = document.getElementById('jamTargetReadout');
        const track = state.currentTrack;
        if (!mount || !track) return;

        const dots = mount.querySelectorAll('.fb-note-dot[data-pc]');
        const activeChord = getActiveChordForTargeting();
        const parsed = activeChord ? parseChordSymbol(activeChord) : null;

        if (!state.targetChordNotes || !parsed) {
            dots.forEach(d => d.classList.remove('is-target-root', 'is-target-tone', 'is-passing'));
            if (readout) {
                readout.innerHTML = `<span class="text-muted">Showing full <strong>${escapeHtml(track.key)} ${(SCALES[state.scaleId] || SCALES.blues).name}</strong></span>`;
            }
            return;
        }

        const def = CHORD_DEFS[parsed.quality] || CHORD_DEFS.maj;
        const chordTonePcs = new Set(def.tones.map(iv => (parsed.pc + iv) % 12));
        const names = getNoteNamesForKey(track.key);
        const targetLabels = def.tones.map((iv, idx) => {
            const n = names[(parsed.pc + iv) % 12];
            return idx === 0 ? `<strong class="jam-target-root-text">${escapeHtml(n)} (root)</strong>` : `<strong class="jam-target-tone-text">${escapeHtml(n)}</strong>`;
        }).join(' · ');

        const modeTag = state.manualChordPreview
            ? '<span class="badge tab-meta-badge ms-1">Preview</span>'
            : (state.activeBarIdx >= 0 ? '<span class="badge jam-live-badge ms-1">Live</span>' : '<span class="badge tab-meta-badge ms-1">Ready</span>');

        if (readout) {
            readout.innerHTML = `Best target notes over <strong>${escapeHtml(activeChord)}</strong>${modeTag}: ${targetLabels}`;
        }

        dots.forEach(d => {
            const pc = parseInt(d.dataset.pc, 10);
            d.classList.remove('is-target-root', 'is-target-tone', 'is-passing');
            if (pc === parsed.pc) {
                d.classList.add('is-target-root');
            } else if (chordTonePcs.has(pc)) {
                d.classList.add('is-target-tone');
            } else {
                d.classList.add('is-passing');
            }
        });
    }

    // =========================================================
    // RENDERING: TRACK INFO & INTERACTIVE TABLATURE TIMELINE
    // =========================================================
    function normalizeBarChords(barEntry) {
        const raw = Array.isArray(barEntry) ? barEntry : [barEntry];
        return raw.map(ch => applyBlues7th(ch, state.use7th));
    }

    function getUniqueChords(track) {
        const seen = new Set();
        const out = [];
        (track.bars || []).forEach(bar => {
            normalizeBarChords(bar).forEach(ch => {
                if (!seen.has(ch)) {
                    seen.add(ch);
                    out.push(ch);
                }
            });
        });
        return out;
    }

    function renderTrackInfo(track) {
        const el = document.getElementById('jamTrackInfo');
        if (!el || !track) return;
        el.innerHTML = `
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div>
                    <h1 class="h4 fw-bold mb-1" style="font-family: 'Oswald', sans-serif; letter-spacing: 0.02em;">${escapeHtml(track.title)}</h1>
                    <div class="d-flex flex-wrap align-items-center gap-2 small">
                        <span class="badge jam-key-pill">Key of ${escapeHtml(track.key)}</span>
                        ${track.bpm ? `<span class="badge tab-meta-badge"><i class="bi bi-speedometer2 me-1"></i>${track.bpm} BPM</span>` : ''}
                        ${track.style ? `<span class="badge tab-meta-badge">${escapeHtml(track.style)}</span>` : ''}
                        ${track.artist ? `<span class="text-muted"><i class="bi bi-youtube me-1 text-danger"></i>${escapeHtml(track.artist)}</span>` : ''}
                    </div>
                </div>
            </div>
            ${track.notes ? `<p class="small text-muted mb-0 mt-2">${escapeHtml(track.notes)}</p>` : ''}
        `;
    }

    function renderTabTimeline() {
        const container = document.getElementById('jamTabContainer');
        const track = state.currentTrack;
        if (!container || !track) return;

        const tuning = getCurrentTuning();
        const beatsPerBar = track.beatsPerBar || 4;
        const bars = track.bars || [];
        const uniqueChords = getUniqueChords(track);

        // Standard tab orientation: highest string on top
        const stringLabelsTopDown = [...tuning.labels].reverse();
        const tuningOpts = [
            ...TUNINGS[3].map(t => ({ ...t, strings: 3 })),
            ...TUNINGS[4].map(t => ({ ...t, strings: 4 }))
        ];

        // Chunk bars into rows of 4 for clean 12-bar / 8-bar / 16-bar staff layout
        const barsPerRow = 4;
        let rowsHtml = '';
        for (let rStart = 0; rStart < bars.length; rStart += barsPerRow) {
            const slice = bars.slice(rStart, rStart + barsPerRow);
            const rowBarsHtml = slice.map((barEntry, offset) => {
                const barIdx = rStart + offset;
                const chords = normalizeBarChords(barEntry);
                const chordLabel = chords.join(' / ');
                const voicings = chords.map(ch => {
                    const p = parseChordSymbol(ch);
                    return p ? solveVoicing(tuning.midi, p.pc, p.quality) : tuning.midi.map(() => 0);
                });

                // Build string lines (top-down = reversed midi order)
                const stringsHtml = stringLabelsTopDown.map((sLbl, topIdx) => {
                    const origStrIdx = tuning.midi.length - 1 - topIdx;
                    const fretMarkers = voicings.map(v => `<span class="jam-fret-num">${v[origStrIdx]}</span>`).join('');
                    return `
                        <div class="jam-tab-string-row">
                            <span class="jam-string-line"></span>
                            <div class="jam-fret-slots">${fretMarkers}</div>
                        </div>
                    `;
                }).join('');

                const beatDots = Array.from({ length: beatsPerBar }, (_, b) =>
                    `<span class="jam-beat-dot" data-beat="${b}" title="Beat ${b + 1}">${b + 1}</span>`
                ).join('');

                return `
                    <div class="jam-bar-cell" role="button" tabindex="0" data-bar-idx="${barIdx}" data-frets="${voicings[0].join(',')}" title="Click to hear ${escapeHtml(chordLabel)}">
                        <div class="jam-bar-header">
                            <span class="jam-bar-num">Bar ${barIdx + 1}</span>
                            <span class="jam-bar-chord">${escapeHtml(chordLabel)}</span>
                        </div>
                        <div class="jam-bar-staff">
                            ${stringsHtml}
                        </div>
                        <div class="jam-bar-beats no-print">
                            ${beatDots}
                        </div>
                    </div>
                `;
            }).join('');

            const stringKeyHtml = stringLabelsTopDown.map(lbl => `<div class="jam-staff-key-label">${escapeHtml(lbl)}</div>`).join('');

            rowsHtml += `
                <div class="jam-timeline-row">
                    <div class="jam-staff-key" aria-hidden="true">
                        <div class="jam-staff-key-spacer"></div>
                        <div class="jam-staff-key-strings">${stringKeyHtml}</div>
                        <div class="jam-staff-key-beats no-print"></div>
                    </div>
                    <div class="jam-timeline-bars">${rowBarsHtml}</div>
                </div>
            `;
        }

        const chordCardsHtml = uniqueChords.map(ch => {
            const p = parseChordSymbol(ch);
            const frets = p ? solveVoicing(tuning.midi, p.pc, p.quality) : tuning.midi.map(() => 0);
            return `
                <button type="button" class="tab-diagram-card" data-chord="${escapeHtml(ch)}" data-frets="${frets.join(',')}" title="Click to hear ${escapeHtml(ch)}">
                    <div class="tab-diagram-name">${escapeHtml(ch)}</div>
                    ${renderMiniDiagramSvg(frets, state.leftHanded)}
                </button>
            `;
        }).join('');

        const scalesHtml = (track.recommendedScales && track.recommendedScales.length)
            ? `
                <div class="jam-scales-strip">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                        <div class="tab-sub-label mb-0"><i class="bi bi-music-note-beamed me-1"></i>Recommended Scales for Key of ${escapeHtml(track.key)}</div>
                        <button type="button" class="btn btn-sm btn-outline-secondary no-print" id="jamOpenScalesTabBtn" style="font-size: 0.76rem; padding: 0.15rem 0.55rem;">
                            <i class="bi bi-sliders2 me-1"></i>Explore Solo Scales Fretboard &rarr;
                        </button>
                    </div>
                    <div class="d-flex flex-wrap gap-2">
                        ${track.recommendedScales.map(sc => `
                            <button type="button" class="tab-strum-pill jam-scale-quick-pill" data-scale-id="${escapeHtml(sc.id || 'blues')}" title="Open ${escapeHtml(sc.name)} on the Solo Scales fretboard">
                                <span class="tab-strum-title">${escapeHtml(sc.name)}:</span>
                                <code class="tab-strum-arrows">${escapeHtml(sc.notes)}</code>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `
            : '';

        // Build Interactive Solo Scales Fretboard HTML
        const keyParsed = parseChordSymbol(track.key);
        const keyRootPc = keyParsed ? keyParsed.pc : 7;
        const noteNames = getNoteNamesForKey(track.key);
        const activeScale = SCALES[state.scaleId] || SCALES.blues;
        const scalePcs = new Set(activeScale.intervals.map(iv => (keyRootPc + iv) % 12));
        const bluePc = activeScale.blueNote >= 0 ? (keyRootPc + activeScale.blueNote) % 12 : -1;
        const inlays = new Set([3, 5, 7, 9, 12]);
        const stringsMidiTopDown = [...tuning.midi].reverse();

        // Order recommended scales first, then remaining scales
        const recIds = (track.recommendedScales || []).map(s => s.id).filter(id => SCALES[id]);
        const allScaleIds = [...new Set([...recIds, ...Object.keys(SCALES)])];
        const scalePillsHtml = allScaleIds.map(sid => {
            const isRec = recIds.includes(sid);
            const activeCls = state.scaleId === sid ? ' active' : '';
            return `<button type="button" class="btn btn-sm btn-outline-secondary jam-scale-pill${activeCls}" data-select-scale="${sid}">${escapeHtml(track.key.replace(/m$/, ''))} ${escapeHtml(SCALES[sid].name)}${isRec ? ' ★' : ''}</button>`;
        }).join('');

        const chordPreviewPillsHtml = `
            <button type="button" class="btn btn-sm btn-outline-secondary${state.manualChordPreview === '' ? ' active' : ''}" data-preview-chord="">Auto (Live)</button>
            ${uniqueChords.map(ch => `<button type="button" class="btn btn-sm btn-outline-secondary${state.manualChordPreview === ch ? ' active' : ''}" data-preview-chord="${escapeHtml(ch)}">${escapeHtml(ch)}</button>`).join('')}
        `;

        let fbHtml = '<table class="fretboard-table"><thead><tr><th class="fb-open-head">Open</th>';
        for (let f = 1; f <= 12; f++) {
            fbHtml += `<th class="fb-fret-head${inlays.has(f) ? ' has-inlay' : ''}">${f}</th>`;
        }
        fbHtml += '</tr></thead><tbody>';
        stringsMidiTopDown.forEach((openMidi, sIdx) => {
            fbHtml += '<tr>';
            for (let f = 0; f <= 12; f++) {
                const midi = openMidi + f;
                const pc = midi % 12;
                const nName = noteNames[pc];
                const isRoot = pc === keyRootPc;
                const isBlue = pc === bluePc;
                const inScale = scalePcs.has(pc);
                const cellClass = f === 0 ? 'fb-cell fb-open-cell' : 'fb-cell';
                let dotHtml = '';
                if (inScale) {
                    const dotClass = isRoot ? 'root' : (isBlue ? 'blue' : 'tone');
                    dotHtml = `<button type="button" class="fb-note-dot ${dotClass}" data-midi="${midi}" data-pc="${pc}" title="${nName} (Fret ${f})">${nName}</button>`;
                } else if (f === 0) {
                    dotHtml = `<span class="fb-open-label">${escapeHtml(stringLabelsTopDown[sIdx])}</span>`;
                }
                fbHtml += `<td class="${cellClass}">${dotHtml}</td>`;
            }
            fbHtml += '</tr>';
        });
        fbHtml += '</tbody></table>';

        const soloScalesPaneHtml = `
            <div class="jam-scales-pane">
                <div class="d-flex flex-wrap align-items-center gap-1 mb-2 no-print">
                    ${scalePillsHtml}
                </div>
                <div class="jam-target-controls d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 no-print">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <div class="form-check form-switch mb-0">
                            <input class="form-check-input" type="checkbox" role="switch" id="jamTargetToggle" ${state.targetChordNotes ? 'checked' : ''}>
                            <label class="form-check-label small fw-semibold" for="jamTargetToggle">Target Best Notes for Current Chord</label>
                        </div>
                    </div>
                    <div class="btn-group btn-group-sm flex-wrap" role="group" aria-label="Preview chord target notes">
                        ${chordPreviewPillsHtml}
                    </div>
                </div>
                <div class="jam-target-readout small mb-2" id="jamTargetReadout"></div>
                <div class="fretboard-scroll-wrap" id="jamScaleFretboard">${fbHtml}</div>
                <div class="d-flex flex-wrap align-items-center gap-3 mt-2 small text-muted">
                    <span><span class="jam-legend-dot target-root"></span> Best Landing Note (Chord Root)</span>
                    <span><span class="jam-legend-dot target-tone"></span> Sweet Chord Tone (3rd / 5th / 7th)</span>
                    <span><span class="scale-legend-dot blue"></span> Blue Note</span>
                    <span><span class="jam-legend-dot passing"></span> Scale Passing Note</span>
                </div>
            </div>
        `;

        const offsetDisplay = state.syncOffset === 0 ? '0.0s' : `${state.syncOffset > 0 ? '+' : ''}${state.syncOffset.toFixed(1)}s`;

        container.innerHTML = `
            <div class="cbg-tab-card jam-tab-card mt-3">
                <!-- Header -->
                <div class="cbg-tab-header">
                    <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div class="d-flex align-items-center gap-2 flex-wrap">
                            <h3 class="cbg-tab-title mb-0">
                                <i class="bi bi-sliders me-1 no-print"></i><span class="tab-title-screen">Interactive CBG Jam Studio</span><span class="tab-title-print">${escapeHtml(track.title)}</span>
                            </h3>
                            <span class="badge jam-key-pill">Key of ${escapeHtml(track.key)}</span>
                            ${track.bpm ? `<span class="badge tab-meta-badge">${track.bpm} BPM</span>` : ''}
                            <span class="badge tab-meta-badge">${bars.length}-Bar Loop</span>
                            <span class="badge tab-meta-badge tab-print-only">${escapeHtml(tuning.name)}</span>
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-secondary flex-shrink-0 no-print d-inline-flex align-items-center gap-1" id="jamPrintBtn" title="Print jam tab sheet">
                            <i class="bi bi-printer"></i><span>Print</span>
                        </button>
                    </div>
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 no-print">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <select id="jamTuningSelect" class="form-select form-select-sm" style="width: auto;" aria-label="CBG tuning">
                                ${tuningOpts.map(t => `<option value="${t.strings}:${t.id}" ${(t.strings === state.strings && t.id === state.tuningId) ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
                            </select>
                            <button type="button" class="btn btn-sm btn-outline-secondary ${state.use7th ? 'active' : ''}" id="jam7thBtn" title="Use 7th blues chord voicings">7th Chords</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary ${state.leftHanded ? 'active' : ''}" id="jamLeftyBtn" title="Left-handed chord diagrams">Lefty</button>
                        </div>
                        <div class="btn-group btn-group-sm jam-mode-switch" role="tablist" aria-label="Jam view mode">
                            <button type="button" class="btn btn-outline-secondary ${state.activeTab === 'timeline' ? 'active' : ''}" data-jam-tab="timeline" role="tab" aria-selected="${state.activeTab === 'timeline'}">
                                <i class="bi bi-music-note-list me-1"></i>Chord Timeline
                            </button>
                            <button type="button" class="btn btn-outline-secondary ${state.activeTab === 'scales' ? 'active' : ''}" data-jam-tab="scales" role="tab" aria-selected="${state.activeTab === 'scales'}">
                                <i class="bi bi-sliders2 me-1"></i>Solo Scales
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Live Sync Toolbar -->
                <div class="cbg-tab-toolbar d-flex flex-wrap align-items-center gap-2 no-print">
                    <button type="button" class="btn btn-sm btn-outline-secondary" id="jamPlayPauseBtn" title="Play or pause the backing track">
                        <i class="bi bi-play-fill me-1"></i>Play
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary ${state.liveSync ? 'active' : ''}" id="jamSyncToggleBtn" title="Highlight active bar as video plays">
                        <i class="bi bi-broadcast me-1"></i>Live Sync ${state.liveSync ? 'On' : 'Off'}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary" id="jamMarkBar1Btn" title="Lock Bar 1 Beat 1 to the video's current timestamp">
                        <i class="bi bi-flag me-1"></i>Sync Bar 1 Here
                    </button>
                    <div class="btn-group btn-group-sm" role="group" aria-label="Fine sync nudge">
                        <button type="button" class="btn btn-outline-secondary" id="jamNudgeBack" title="Shift timeline earlier (−0.2s)">−</button>
                        <span class="btn btn-outline-secondary disabled tab-step-val">Offset ${offsetDisplay}</span>
                        <button type="button" class="btn btn-outline-secondary" id="jamNudgeFwd" title="Shift timeline later (+0.2s)">+</button>
                    </div>
                    <div class="btn-group btn-group-sm" role="group" aria-label="Adjust sync BPM">
                        <button type="button" class="btn btn-outline-secondary" id="jamBpmDown" title="Decrease sync BPM">−</button>
                        <span class="btn btn-outline-secondary disabled tab-step-val">${getActiveBpm(track)} BPM</span>
                        <button type="button" class="btn btn-outline-secondary" id="jamBpmUp" title="Increase sync BPM">+</button>
                    </div>
                    ${(state.syncOffset !== 0 || state.bpmOverride !== null) ? `<button type="button" class="btn btn-sm btn-outline-secondary" id="jamResetSyncBtn" title="Reset sync to track defaults">Reset</button>` : ''}
                    <span class="small fw-semibold ms-auto" id="jamSyncStatus" style="color: var(--cbg-accent-deep);">Tap any bar to hear the chord</span>
                </div>

                ${state.activeTab === 'timeline' ? `
                <!-- Interactive Tablature Timeline -->
                <div class="jam-timeline-body">
                    ${rowsHtml}
                </div>

                <!-- Chord Diagrams Strip -->
                <div class="cbg-tab-chords-strip">
                    <div class="tab-sub-label mb-2"><i class="bi bi-grid-3x3-gap me-1 no-print"></i>Chords Used <span class="text-muted fw-normal no-print">(tap any diagram to hear it)</span></div>
                    <div class="tab-diagrams-row">${chordCardsHtml}</div>
                </div>

                <!-- Recommended Scales Strip -->
                ${scalesHtml}
                ` : soloScalesPaneHtml}
            </div>
        `;

        // Wire controls
        document.getElementById('jamPrintBtn').addEventListener('click', () => window.print());
        document.getElementById('jamTuningSelect').addEventListener('change', (e) => {
            const [s, tid] = e.target.value.split(':');
            state.strings = parseInt(s, 10);
            state.tuningId = tid;
            renderTabTimeline();
        });
        document.getElementById('jam7thBtn').addEventListener('click', () => {
            state.use7th = !state.use7th;
            renderTabTimeline();
        });
        document.getElementById('jamLeftyBtn').addEventListener('click', () => {
            state.leftHanded = !state.leftHanded;
            renderTabTimeline();
        });
        document.getElementById('jamPlayPauseBtn').addEventListener('click', () => {
            if (!ytPlayer || !ytPlayerReady) return;
            const pState = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
            if (pState === 1) ytPlayer.pauseVideo();
            else ytPlayer.playVideo();
        });
        document.getElementById('jamSyncToggleBtn').addEventListener('click', () => {
            state.liveSync = !state.liveSync;
            if (!state.liveSync) clearActiveHighlight();
            renderTabTimeline();
        });
        document.getElementById('jamMarkBar1Btn').addEventListener('click', () => {
            if (ytPlayer && ytPlayerReady && typeof ytPlayer.getCurrentTime === 'function') {
                const nowSec = ytPlayer.getCurrentTime();
                state.syncOffset = Math.round((nowSec - (track.startOffset || 0)) * 10) / 10;
                state.liveSync = true;
                saveSync(track);
                renderTabTimeline();
            }
        });
        document.getElementById('jamNudgeBack').addEventListener('click', () => {
            state.syncOffset = Math.round((state.syncOffset - 0.2) * 10) / 10;
            saveSync(track);
            renderTabTimeline();
        });
        document.getElementById('jamNudgeFwd').addEventListener('click', () => {
            state.syncOffset = Math.round((state.syncOffset + 0.2) * 10) / 10;
            saveSync(track);
            renderTabTimeline();
        });
        document.getElementById('jamBpmDown').addEventListener('click', () => {
            state.bpmOverride = Math.max(30, getActiveBpm(track) - 1);
            saveSync(track);
            renderTabTimeline();
        });
        document.getElementById('jamBpmUp').addEventListener('click', () => {
            state.bpmOverride = Math.min(260, getActiveBpm(track) + 1);
            saveSync(track);
            renderTabTimeline();
        });
        const resetBtn = document.getElementById('jamResetSyncBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                state.syncOffset = 0;
                state.bpmOverride = null;
                clearSavedSync(track);
                renderTabTimeline();
            });
        }

        // Click any bar in the tablature timeline to hear its chord
        container.querySelectorAll('.jam-bar-cell').forEach(barEl => {
            const playBar = () => {
                const frets = barEl.dataset.frets.split(',').map(Number);
                strumChord(frets, tuning.midi);
                barEl.classList.add('strummed');
                setTimeout(() => barEl.classList.remove('strummed'), 220);
            };
            barEl.addEventListener('click', playBar);
            barEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playBar();
                }
            });
        });

        // Click any mini chord diagram
        container.querySelectorAll('.tab-diagram-card').forEach(card => {
            card.addEventListener('click', () => {
                const frets = card.dataset.frets.split(',').map(Number);
                strumChord(frets, tuning.midi);
                card.classList.add('strummed');
                setTimeout(() => card.classList.remove('strummed'), 220);
            });
        });

        // Wire mode switcher tabs (Chord Timeline | Solo Scales)
        container.querySelectorAll('[data-jam-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.activeTab = btn.dataset.jamTab;
                renderTabTimeline();
            });
        });

        const openScalesBtn = document.getElementById('jamOpenScalesTabBtn');
        if (openScalesBtn) {
            openScalesBtn.addEventListener('click', () => {
                state.activeTab = 'scales';
                renderTabTimeline();
            });
        }

        container.querySelectorAll('.jam-scale-quick-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                if (SCALES[btn.dataset.scaleId]) state.scaleId = btn.dataset.scaleId;
                state.activeTab = 'scales';
                renderTabTimeline();
            });
        });

        // Wire Solo Scales controls
        container.querySelectorAll('[data-select-scale]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.scaleId = btn.dataset.selectScale;
                renderTabTimeline();
            });
        });

        const targetToggle = document.getElementById('jamTargetToggle');
        if (targetToggle) {
            targetToggle.addEventListener('change', (e) => {
                state.targetChordNotes = e.target.checked;
                applyScaleChordTargetHighlight();
            });
        }

        container.querySelectorAll('[data-preview-chord]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.manualChordPreview = btn.dataset.previewChord;
                renderTabTimeline();
            });
        });

        container.querySelectorAll('#jamScaleFretboard .fb-note-dot').forEach(dot => {
            dot.addEventListener('click', () => {
                const midi = parseInt(dot.dataset.midi, 10);
                pluckNote(midi);
                dot.classList.add('plucked');
                setTimeout(() => dot.classList.remove('plucked'), 220);
            });
        });

        // Sync play/pause button state if already playing
        if (ytPlayer && ytPlayerReady && typeof ytPlayer.getPlayerState === 'function') {
            updatePlayButtonState(ytPlayer.getPlayerState() === 1);
        }

        // Re-apply active bar highlight & chord-tone targeting
        if (state.activeBarIdx >= 0) {
            applyActiveHighlight(state.activeBarIdx, state.activeBeatIdx);
        } else {
            applyScaleChordTargetHighlight();
        }
    }

    // =========================================================
    // TRACK LIBRARY & FILTERS
    // =========================================================
    function renderKeyFilters() {
        const bar = document.getElementById('jamKeyFilterBar');
        if (!bar) return;
        const keys = Array.from(new Set(tracks.map(t => t.key).filter(Boolean)));
        bar.innerHTML = `
            <button type="button" class="btn btn-sm filter-btn ${state.selectedKeyFilter === '' ? 'active' : ''}" data-key="">All Keys</button>
            ${keys.map(k => `<button type="button" class="btn btn-sm filter-btn ${state.selectedKeyFilter === k ? 'active' : ''}" data-key="${escapeHtml(k)}">Key of ${escapeHtml(k)}</button>`).join('')}
        `;
        bar.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                state.selectedKeyFilter = btn.dataset.key;
                renderKeyFilters();
                renderTrackList();
            });
        });
    }

    function getFilteredTracks() {
        const q = state.searchQuery.trim().toLowerCase();
        return tracks.filter(t => {
            if (state.selectedKeyFilter && t.key !== state.selectedKeyFilter) return false;
            if (!q) return true;
            const hay = `${t.title} ${t.artist || ''} ${t.key || ''} ${t.style || ''} ${t.tags || ''}`.toLowerCase();
            return hay.includes(q);
        });
    }

    function renderTrackList() {
        const listEl = document.getElementById('jamTrackList');
        const countEl = document.getElementById('jamCountBadge');
        if (!listEl) return;
        const filtered = getFilteredTracks();
        if (countEl) {
            countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'track' : 'tracks'}`;
        }
        if (!filtered.length) {
            listEl.innerHTML = `<li class="list-group-item text-center text-muted py-4 small">No backing tracks match your filter.</li>`;
            return;
        }
        listEl.innerHTML = filtered.map(t => {
            const isActive = state.currentTrack && state.currentTrack.id === t.id;
            return `
                <li class="list-group-item list-group-item-action jam-track-item ${isActive ? 'active' : ''}" data-track-id="${t.id}" role="button" tabindex="0">
                    <div class="d-flex align-items-start justify-content-between gap-2">
                        <div class="min-w-0">
                            <div class="fw-semibold text-truncate">${escapeHtml(t.title)}</div>
                            <div class="small ${isActive ? 'opacity-75' : 'text-muted'}">
                                ${escapeHtml(t.style || 'Backing Track')}${t.bpm ? ` · ${t.bpm} BPM` : ''}${t.artist ? ` · ${escapeHtml(t.artist)}` : ''}
                            </div>
                        </div>
                        <span class="badge jam-key-pill flex-shrink-0">Key: ${escapeHtml(t.key)}</span>
                    </div>
                </li>
            `;
        }).join('');

        listEl.querySelectorAll('.jam-track-item').forEach(item => {
            const pick = () => {
                const id = parseInt(item.dataset.trackId, 10);
                const found = tracks.find(tr => tr.id === id);
                if (found) selectTrack(found);
            };
            item.addEventListener('click', pick);
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pick();
                }
            });
        });
    }

    function selectTrack(track) {
        state.currentTrack = track;
        const saved = loadSavedSync(track);
        state.syncOffset = saved && typeof saved.syncOffset === 'number' ? saved.syncOffset : 0;
        state.bpmOverride = saved && typeof saved.bpmOverride === 'number' ? saved.bpmOverride : null;
        state.scaleId = (track.defaultScale && SCALES[track.defaultScale]) ? track.defaultScale : 'blues';
        state.manualChordPreview = '';
        state.activeBarIdx = -1;
        state.activeBeatIdx = -1;

        renderTrackInfo(track);
        renderTabTimeline();
        renderTrackList();
        initOrLoadYtPlayer(track.youtubeId);

        // Update URL query param without reloading
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('id', track.id);
            window.history.replaceState({}, '', url);
        } catch {}
    }

    // =========================================================
    // INIT
    // =========================================================
    document.addEventListener('DOMContentLoaded', () => {
        loadYouTubeApi();
        renderKeyFilters();

        const searchInput = document.getElementById('jamSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                state.searchQuery = e.target.value;
                renderTrackList();
            });
        }

        const shuffleBtn = document.getElementById('jamShuffleBtn');
        if (shuffleBtn) {
            shuffleBtn.addEventListener('click', () => {
                const pool = getFilteredTracks();
                if (!pool.length) return;
                const next = pool[Math.floor(Math.random() * pool.length)];
                selectTrack(next);
            });
        }

        const shareBtn = document.getElementById('jamShareButton');
        if (shareBtn) {
            shareBtn.addEventListener('click', async () => {
                const shareUrl = window.location.href;
                try {
                    if (navigator.share) {
                        await navigator.share({ title: state.currentTrack ? state.currentTrack.title : 'CBG Jam Session', url: shareUrl });
                    } else if (navigator.clipboard) {
                        await navigator.clipboard.writeText(shareUrl);
                        shareBtn.innerHTML = '<i class="bi bi-check2"></i>';
                        setTimeout(() => { shareBtn.innerHTML = '<i class="bi bi-share"></i>'; }, 1500);
                    }
                } catch {}
            });
        }

        // Load requested track (?id=) or first track
        if (tracks.length) {
            const params = new URLSearchParams(window.location.search);
            const reqId = parseInt(params.get('id'), 10);
            const initial = tracks.find(t => t.id === reqId) || tracks[0];
            selectTrack(initial);
        }
    });

    window.hideHelloBar = function () {
        const bar = document.getElementById('helloBar');
        if (bar) bar.style.display = 'none';
    };
})();
