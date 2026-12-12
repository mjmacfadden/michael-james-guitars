document.addEventListener('DOMContentLoaded', function() {
    // Chromatic note rows (matching classic A -> G#/Ab layout)
    const NOTES = [
        { pc: 9,  label: 'A',     sub: '',   name: 'A' },
        { pc: 10, label: 'A♯',    sub: 'B♭', name: 'A# / Bb' },
        { pc: 11, label: 'B',     sub: '',   name: 'B' },
        { pc: 0,  label: 'C',     sub: '',   name: 'C' },
        { pc: 1,  label: 'C♯',    sub: 'D♭', name: 'C# / Db' },
        { pc: 2,  label: 'D',     sub: '',   name: 'D' },
        { pc: 3,  label: 'D♯',    sub: 'E♭', name: 'D# / Eb' },
        { pc: 4,  label: 'E',     sub: '',   name: 'E' },
        { pc: 5,  label: 'F',     sub: '',   name: 'F' },
        { pc: 6,  label: 'F♯',    sub: 'G♭', name: 'F# / Gb' },
        { pc: 7,  label: 'G',     sub: '',   name: 'G' },
        { pc: 8,  label: 'G♯',    sub: 'A♭', name: 'G# / Ab' }
    ];

    const PC_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const KEY_PC_MAP = { 'G': 7, 'C': 0, 'D': 2, 'A': 9, 'E': 4, 'F': 5, 'Bb': 10 };

    // Chord quality columns
    const CHORDS = [
        { id: 'maj',  label: 'Major', suffix: 'Major', tones: [0, 4, 7],        req3: [0, 4],     req4: [0, 4, 7] },
        { id: 'min',  label: 'Minor', suffix: 'Minor', tones: [0, 3, 7],        req3: [0, 3],     req4: [0, 3, 7] },
        { id: '7',    label: '7',     suffix: '7',     tones: [0, 4, 7, 10],    req3: [0, 4, 10], req4: [0, 4, 10] },
        { id: 'm7',   label: 'm7',    suffix: 'm7',    tones: [0, 3, 7, 10],    req3: [0, 3, 10], req4: [0, 3, 10] },
        { id: '6',    label: '6',     suffix: '6',     tones: [0, 4, 7, 9],     req3: [0, 4, 9],  req4: [0, 4, 9] },
        { id: 'maj7', label: 'Maj 7', suffix: 'Maj 7', tones: [0, 4, 7, 11],    req3: [0, 4, 11], req4: [0, 4, 11] },
        { id: '9',    label: '9',     suffix: '9',     tones: [0, 4, 7, 10, 2], req3: [0, 10, 2], req4: [0, 4, 10, 2] },
        { id: 'dim7', label: 'dim7°', suffix: 'dim7°', tones: [0, 3, 6, 9],     req3: [0, 3, 6],  req4: [0, 3, 6, 9] }
    ];

    // Tuning presets (MIDI note numbers from lowest string to highest string, true CBG octaves)
    const TUNINGS = {
        3: [
            { id: 'GDG',    name: 'Open G (G-D-G)',       short: 'G-D-G',     midi: [43, 50, 55], labels: ['G', 'D', 'G'] },
            { id: 'DAD',    name: 'Open D (D-A-D)',       short: 'D-A-D',     midi: [50, 57, 62], labels: ['D', 'A', 'D'] },
            { id: 'EBE',    name: 'Open E (E-B-E)',       short: 'E-B-E',     midi: [40, 47, 52], labels: ['E', 'B', 'E'] },
            { id: 'AEA',    name: 'Open A (A-E-A)',       short: 'A-E-A',     midi: [45, 52, 57], labels: ['A', 'E', 'A'] },
            { id: 'CGC',    name: 'Open C (C-G-C)',       short: 'C-G-C',     midi: [48, 55, 60], labels: ['C', 'G', 'C'] },
            { id: 'FCF',    name: 'Open F (F-C-F)',       short: 'F-C-F',     midi: [41, 48, 53], labels: ['F', 'C', 'F'] },
            { id: 'FsCsFs', name: 'Open F# (F#-C#-F#)',   short: 'F#-C#-F#',  midi: [42, 49, 54], labels: ['F#', 'C#', 'F#'] },
            { id: 'GBD',    name: 'Open G Triad (G-B-D)', short: 'G-B-D',     midi: [43, 47, 50], labels: ['G', 'B', 'D'] }
        ],
        4: [
            { id: 'GDGB',   name: 'Open G (G-D-G-B)',          short: 'G-D-G-B',   midi: [43, 50, 55, 59], labels: ['G', 'D', 'G', 'B'] },
            { id: 'DADFs',  name: 'Open D (D-A-D-F#)',         short: 'D-A-D-F#',  midi: [50, 57, 62, 66], labels: ['D', 'A', 'D', 'F#'] },
            { id: 'EBEGs',  name: 'Open E (E-B-E-G#)',         short: 'E-B-E-G#',  midi: [40, 47, 52, 56], labels: ['E', 'B', 'E', 'G#'] },
            { id: 'AEACs',  name: 'Open A (A-E-A-C#)',         short: 'A-E-A-C#',  midi: [45, 52, 57, 61], labels: ['A', 'E', 'A', 'C#'] },
            { id: 'CGCE',   name: 'Open C (C-G-C-E)',          short: 'C-G-C-E',   midi: [48, 55, 60, 64], labels: ['C', 'G', 'C', 'E'] },
            { id: 'DGBE',   name: 'Chicago / Guitar (D-G-B-E)',short: 'D-G-B-E',   midi: [50, 55, 59, 64], labels: ['D', 'G', 'B', 'E'] },
            { id: 'GDGBb',  name: 'Open G Minor (G-D-G-Bb)',   short: 'G-D-G-Bb',  midi: [43, 50, 55, 58], labels: ['G', 'D', 'G', 'Bb'] }
        ]
    };

    // Curated ergonomic 3-string 1-5-1 shapes (max 3-fret span, inspired by Kalymi chart)
    // Keyed by semitone offset (0..11) from the tuning's open root (e.g., 0 = G in G-D-G)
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

    function is151Tuning(midiTuning) {
        return midiTuning.length === 3 &&
            (midiTuning[1] - midiTuning[0]) === 7 &&
            (midiTuning[2] - midiTuning[0]) === 12;
    }

    // State
    let stringCount = 3;
    let currentTuning = TUNINGS[3][0];
    let leftHanded = false;
    let highlightKey = '';
    let activeDetail = null; // { note, chord, voicings, voicingIdx }
    let audioCtx = null;
    let allMobileExpanded = false;

    // DOM Elements
    const btn3String = document.getElementById('btn3String');
    const btn4String = document.getElementById('btn4String');
    const tuningSelect = document.getElementById('tuningSelect');
    const keyHighlightSelect = document.getElementById('keyHighlightSelect');
    const leftHandedToggle = document.getElementById('leftHandedToggle');
    const tuningSubtitle = document.getElementById('tuningSubtitle');
    const chordHeaderRow = document.getElementById('chordHeaderRow');
    const chordGridBody = document.getElementById('chordGridBody');
    const chordMobileAccordion = document.getElementById('chordMobileAccordion');
    const btnToggleAllNotes = document.getElementById('btnToggleAllNotes');
    const detailModalEl = document.getElementById('chordDetailModal');
    const detailModal = new bootstrap.Modal(detailModalEl);

    // Voicing Solver
    function findVoicings(midiTuning, rootPc, chord, maxSpan = 4, maxFret = 12) {
        const n = midiTuning.length;
        const allowed = new Set(chord.tones.map(t => (rootPc + t) % 12));
        const req = (n === 3 ? chord.req3 : chord.req4).map(t => (rootPc + t) % 12);

        const candidatesPerString = midiTuning.map(openMidi => {
            const frets = [];
            for (let f = 0; f <= maxFret; f++) {
                if (allowed.has((openMidi + f) % 12)) frets.push(f);
            }
            return frets;
        });

        const results = [];
        const current = new Array(n);

        function dfs(idx) {
            if (idx === n) {
                const nonZero = current.filter(f => f > 0);
                const minF = nonZero.length ? Math.min(...nonZero) : 0;
                const maxF = nonZero.length ? Math.max(...nonZero) : 0;
                if (nonZero.length && (maxF - minF) > maxSpan) return;
                if (nonZero.length < n && maxF > 5) return;

                const pcs = new Set(current.map((f, i) => (midiTuning[i] + f) % 12));
                for (let i = 0; i < req.length; i++) {
                    if (!pcs.has(req[i])) return;
                }

                const span = nonZero.length ? (maxF - minF) : 0;
                const avgFret = current.reduce((a, b) => a + b, 0) / n;
                const bassPc = (midiTuning[0] + current[0]) % 12;
                const rootInBass = bassPc === rootPc ? 0 : 1.5;
                const uniqueTonesBonus = -pcs.size * 1.2;
                const openBonus = (n - nonZero.length) * -0.4;
                const score = avgFret * 1.1 + span * 1.6 + rootInBass + uniqueTonesBonus + openBonus;
                results.push({ frets: [...current], score });
                return;
            }
            const opts = candidatesPerString[idx];
            for (let i = 0; i < opts.length; i++) {
                current[idx] = opts[i];
                dfs(idx + 1);
            }
        }

        dfs(0);
        results.sort((a, b) => a.score - b.score);

        // Deduplicate by fret signature and cap to top 6 distinct voicings
        const unique = [];
        const seen = new Set();
        for (const v of results) {
            const key = v.frets.join('-');
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(v.frets);
                if (unique.length >= 6) break;
            }
        }
        return unique;
    }

    function getVoicings(midiTuning, rootPc, chord) {
        // Prefer comfortable 3-fret span first, then fall back to 4 or 5 if needed
        let solved = findVoicings(midiTuning, rootPc, chord, 3, 12);
        if (solved.length < 3) {
            const wider = findVoicings(midiTuning, rootPc, chord, 4, 12);
            const seen = new Set(solved.map(f => f.join('-')));
            for (const f of wider) {
                const k = f.join('-');
                if (!seen.has(k)) {
                    seen.add(k);
                    solved.push(f);
                    if (solved.length >= 6) break;
                }
            }
        }
        if (!solved.length) solved = findVoicings(midiTuning, rootPc, chord, 5, 14);

        // For 3-string Open 1-5-1 tunings, put the curated ergonomic Kalymi shape first
        if (is151Tuning(midiTuning)) {
            const tuningRootPc = midiTuning[0] % 12;
            const offset = (rootPc - tuningRootPc + 12) % 12;
            const curated = CURATED_151[offset] && CURATED_151[offset][chord.id];
            if (curated) {
                const key = curated.join('-');
                const rest = solved.filter(f => f.join('-') !== key);
                return [curated, ...rest].slice(0, 6);
            }
        }
        return solved;
    }

    // SVG Chord Diagram Renderer
    function renderChordSvg(frets, midiTuning, options = {}) {
        const large = Boolean(options.large);
        const displayFrets = leftHanded ? [...frets].reverse() : frets;
        const displayMidi = leftHanded ? [...midiTuning].reverse() : midiTuning;
        const n = displayFrets.length;

        const nonZero = displayFrets.filter(f => f > 0);
        const minFret = nonZero.length ? Math.min(...nonZero) : 1;
        const maxFret = nonZero.length ? Math.max(...nonZero) : 1;

        let baseFret = 1;
        if (maxFret > 4) {
            baseFret = minFret;
        }
        const numFrets = Math.max(4, maxFret - baseFret + 1);

        // Geometry
        const w = large ? 220 : 88;
        const h = large ? 230 : 94;
        const padLeft = large ? 42 : 18;
        const padRight = large ? 24 : 10;
        const padTop = large ? 38 : 16;
        const padBottom = large ? 30 : 14;

        const gridW = w - padLeft - padRight;
        const gridH = h - padTop - padBottom;
        const stringSpacing = gridW / (n - 1);
        const fretSpacing = gridH / numFrets;
        const dotR = large ? 12 : 4.6;

        let svg = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="chord-svg ${large ? 'chord-svg-lg' : ''}" role="img">`;

        // Nut or base fret indicator
        if (baseFret === 1) {
            svg += `<line x1="${padLeft - 1}" y1="${padTop}" x2="${padLeft + gridW + 1}" y2="${padTop}" stroke="var(--diagram-ink, #1E1E1E)" stroke-width="${large ? 5 : 3}" stroke-linecap="square" />`;
        } else {
            svg += `<line x1="${padLeft}" y1="${padTop}" x2="${padLeft + gridW}" y2="${padTop}" stroke="var(--diagram-muted, #555)" stroke-width="${large ? 2 : 1.2}" />`;
            svg += `<text x="${padLeft - (large ? 14 : 6)}" y="${padTop + fretSpacing * 0.68}" text-anchor="end" font-size="${large ? 15 : 9}" font-weight="700" fill="var(--diagram-ink, #333)">${baseFret}</text>`;
        }

        // Horizontal fret lines
        for (let f = 1; f <= numFrets; f++) {
            const y = padTop + f * fretSpacing;
            svg += `<line x1="${padLeft}" y1="${y}" x2="${padLeft + gridW}" y2="${y}" stroke="var(--diagram-fret, #888)" stroke-width="${large ? 1.5 : 1}" />`;
        }

        // Vertical string lines
        for (let s = 0; s < n; s++) {
            const x = padLeft + s * stringSpacing;
            svg += `<line x1="${x}" y1="${padTop}" x2="${x}" y2="${padTop + gridH}" stroke="var(--diagram-string, #333)" stroke-width="${large ? 2 : 1.2}" />`;
        }

        // Detect barre at minFret (2+ strings at minFret and no lower fretted notes in between)
        let barreStart = -1;
        let barreEnd = -1;
        if (nonZero.length >= 2) {
            const minPositions = [];
            for (let s = 0; s < n; s++) {
                if (displayFrets[s] === minFret) minPositions.push(s);
            }
            if (minPositions.length >= 2) {
                const first = minPositions[0];
                const last = minPositions[minPositions.length - 1];
                let canBarre = true;
                for (let s = first; s <= last; s++) {
                    if (displayFrets[s] < minFret) {
                        canBarre = false;
                        break;
                    }
                }
                if (canBarre) {
                    barreStart = first;
                    barreEnd = last;
                }
            }
        }

        // Draw barre bar (if compact diagram; in large view we still draw barre behind note dots)
        if (barreStart !== -1) {
            const y = padTop + (minFret - baseFret + 0.5) * fretSpacing;
            const x1 = padLeft + barreStart * stringSpacing;
            const x2 = padLeft + barreEnd * stringSpacing;
            svg += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="var(--diagram-ink, #1E1E1E)" stroke-width="${large ? 16 : 7}" stroke-linecap="round" />`;
        }

        // Draw open markers and fretted dots
        for (let s = 0; s < n; s++) {
            const f = displayFrets[s];
            const x = padLeft + s * stringSpacing;
            const noteName = PC_NAMES[(displayMidi[s] + f) % 12];

            if (f === 0) {
                const oy = padTop - (large ? 14 : 6.5);
                const or = large ? 6.5 : 3.2;
                svg += `<circle cx="${x}" cy="${oy}" r="${or}" fill="none" stroke="var(--diagram-ink, #1E1E1E)" stroke-width="${large ? 2.2 : 1.4}" />`;
            } else {
                const y = padTop + (f - baseFret + 0.5) * fretSpacing;
                svg += `<circle cx="${x}" cy="${y}" r="${dotR}" fill="var(--diagram-ink, #1E1E1E)" />`;
                if (large) {
                    svg += `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--diagram-dot-text, #fff)">${noteName}</text>`;
                }
            }

            // Bottom fret number / string label
            const labelY = padTop + gridH + (large ? 20 : 10.5);
            svg += `<text x="${x}" y="${labelY}" text-anchor="middle" font-size="${large ? 12 : 8}" fill="var(--diagram-muted, #555)">${f === 0 ? '0' : f}</text>`;
        }

        svg += '</svg>';
        return svg;
    }

    // Web Audio API plucked-string chord synthesizer
    function ensureAudio() {
        try {
            if (navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch {}
        if (!audioCtx || audioCtx.state === 'closed' || audioCtx.state === 'interrupted') {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioCtx = new AudioContextClass();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    let activeNodes = [];

    function stopActiveAudio() {
        const ctx = audioCtx;
        const now = ctx ? ctx.currentTime : 0;
        activeNodes.forEach(({ osc, gain }) => {
            try {
                if (gain && ctx) {
                    gain.gain.cancelScheduledValues(now);
                    gain.gain.setTargetAtTime(0.0001, now, 0.015);
                }
                if (osc) osc.stop(now + 0.04);
            } catch {}
        });
        activeNodes = [];
    }

    function playNote(midi, startTime, duration = 1.6, sustain = false) {
        const ctx = ensureAudio();
        if (!ctx) return;

        const freq = 440 * Math.pow(2, (midi - 69) / 12);

        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(freq * 9, 4400), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.5, 550), startTime + duration);

        gain.gain.setValueAtTime(0.0001, startTime);
        if (sustain) {
            // Hold a warm full ring across the note, then fade cleanly right before the next note
            gain.gain.linearRampToValueAtTime(0.38, startTime + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.16, startTime + Math.max(0.1, duration - 0.09));
            gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
        } else {
            gain.gain.linearRampToValueAtTime(0.32, startTime + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
        }

        const harmonics = [
            { mult: 1, type: 'triangle', vol: 0.48 },
            { mult: 2, type: 'triangle', vol: 0.34 },
            { mult: 3, type: 'sine',     vol: 0.18 }
        ];

        harmonics.forEach(h => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = h.type;
            osc.frequency.setValueAtTime(freq * h.mult, startTime);
            g.gain.value = h.vol;
            osc.connect(g);
            g.connect(filter);
            osc.start(startTime);
            osc.stop(startTime + duration + 0.05);
            activeNodes.push({ osc, gain });
        });

        filter.connect(gain);
        gain.connect(ctx.destination);
    }

    function playChord(frets, midiTuning, arpeggio = false) {
        const ctx = ensureAudio();
        if (!ctx) return;
        stopActiveAudio();
        const now = ctx.currentTime + 0.02;
        if (arpeggio) {
            // One sustained tone at a time with virtually no dead silence between notes; last note rings extra long
            const step = 0.85;
            frets.forEach((f, idx) => {
                const isLast = idx === frets.length - 1;
                const duration = isLast ? 1.8 : 0.84;
                playNote(midiTuning[idx] + f, now + idx * step, duration, true);
            });
        } else {
            const step = 0.045;
            const duration = 1.8;
            frets.forEach((f, idx) => {
                playNote(midiTuning[idx] + f, now + idx * step, duration, false);
            });
        }
    }

    // Diatonic key highlight check (Major scale: I maj, ii min, iii min, IV maj, V maj/7, vi min, vii dim)
    function isDiatonicChord(notePc, chordId, keyStr) {
        if (!keyStr || !(keyStr in KEY_PC_MAP)) return false;
        const keyPc = KEY_PC_MAP[keyStr];
        const interval = (notePc - keyPc + 12) % 12;
        if (interval === 0 && (chordId === 'maj' || chordId === 'maj7' || chordId === '6')) return true;
        if (interval === 2 && (chordId === 'min' || chordId === 'm7')) return true;
        if (interval === 4 && (chordId === 'min' || chordId === 'm7')) return true;
        if (interval === 5 && (chordId === 'maj' || chordId === 'maj7' || chordId === '6')) return true;
        if (interval === 7 && (chordId === 'maj' || chordId === '7' || chordId === '9')) return true;
        if (interval === 9 && (chordId === 'min' || chordId === 'm7')) return true;
        if (interval === 11 && chordId === 'dim7') return true;
        return false;
    }

    // Populate tuning dropdown for current stringCount
    function populateTuningSelect(preferredId) {
        const list = TUNINGS[stringCount];
        tuningSelect.innerHTML = '';
        list.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.id;
            opt.textContent = t.name;
            tuningSelect.appendChild(opt);
        });
        const match = list.find(t => t.id === preferredId) || list[0];
        currentTuning = match;
        tuningSelect.value = match.id;
    }

    // Render full chord chart table
    function renderChart() {
        tuningSubtitle.textContent = `${stringCount}-STRING TUNED ${currentTuning.short.toUpperCase()} (${currentTuning.name.split(' (')[0].toUpperCase()})`;

        // Header row
        chordHeaderRow.innerHTML = '';
        const leftCorner = document.createElement('th');
        leftCorner.className = 'note-col-header note-col-left';
        leftCorner.textContent = '';
        chordHeaderRow.appendChild(leftCorner);

        CHORDS.forEach(c => {
            const th = document.createElement('th');
            th.className = 'variation-header';
            th.textContent = c.label;
            chordHeaderRow.appendChild(th);
        });

        const rightCorner = document.createElement('th');
        rightCorner.className = 'note-col-header note-col-right';
        rightCorner.textContent = '';
        chordHeaderRow.appendChild(rightCorner);

        // Body rows (12 chromatic notes) — Desktop Table & Mobile Accordion
        chordGridBody.innerHTML = '';
        chordMobileAccordion.innerHTML = '';
        allMobileExpanded = false;
        btnToggleAllNotes.textContent = 'Expand All';

        const defaultOpenPc = currentTuning.midi[0] % 12;

        NOTES.forEach(note => {
            const tr = document.createElement('tr');

            const leftTd = document.createElement('th');
            leftTd.className = 'note-label-cell note-col-left';
            leftTd.innerHTML = note.sub
                ? `<span class="note-main">${note.label}</span><span class="note-sub">${note.sub}</span>`
                : `<span class="note-main">${note.label}</span>`;
            tr.appendChild(leftTd);

            // Mobile accordion item for this root note
            const collapseId = `collapseNote_${note.pc}`;
            const isExpanded = note.pc === defaultOpenPc;
            const hasDiatonic = CHORDS.some(ch => isDiatonicChord(note.pc, ch.id, highlightKey));

            const accItem = document.createElement('div');
            accItem.className = 'accordion-item chord-acc-item';

            const accHeader = document.createElement('h2');
            accHeader.className = 'accordion-header';

            const accBtn = document.createElement('button');
            accBtn.className = `accordion-button chord-acc-btn${isExpanded ? '' : ' collapsed'}`;
            accBtn.type = 'button';
            accBtn.setAttribute('data-bs-toggle', 'collapse');
            accBtn.setAttribute('data-bs-target', `#${collapseId}`);
            accBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
            accBtn.setAttribute('aria-controls', collapseId);
            accBtn.innerHTML = `
                <span class="chord-acc-note">${note.name}</span>
                ${hasDiatonic ? '<span class="badge ms-2" style="background: var(--cbg-accent-gradient); color: var(--cbg-accent-ink);">In Key</span>' : ''}
                <span class="chord-acc-meta ms-auto me-2">${CHORDS.length} chords</span>
            `;
            accHeader.appendChild(accBtn);

            const accCollapse = document.createElement('div');
            accCollapse.id = collapseId;
            accCollapse.className = `accordion-collapse collapse${isExpanded ? ' show' : ''}`;

            const accBody = document.createElement('div');
            accBody.className = 'accordion-body p-2';

            const mobileGrid = document.createElement('div');
            mobileGrid.className = 'chord-mobile-grid';

            CHORDS.forEach(chord => {
                const isDiatonic = isDiatonicChord(note.pc, chord.id, highlightKey);
                const voicings = getVoicings(currentTuning.midi, note.pc, chord);

                // Desktop cell
                const td = document.createElement('td');
                td.className = 'chord-cell';
                if (isDiatonic) td.classList.add('diatonic-highlight');

                // Mobile card (div so nested chevron buttons are valid HTML)
                const card = document.createElement('div');
                card.setAttribute('role', 'button');
                card.tabIndex = 0;
                card.className = `chord-mobile-card${isDiatonic ? ' diatonic-highlight' : ''}`;

                if (voicings.length > 0) {
                    let vIdx = 0;
                    const hasMultiple = voicings.length > 1;

                    const deskSvgWrap = document.createElement('div');
                    deskSvgWrap.className = 'chord-cell-svg-wrap';
                    td.appendChild(deskSvgWrap);

                    const mobileTitle = document.createElement('div');
                    mobileTitle.className = 'chord-mobile-card-title';
                    mobileTitle.textContent = `${note.label} ${chord.label}`;
                    const mobileSvgWrap = document.createElement('div');
                    mobileSvgWrap.className = 'chord-cell-svg-wrap';
                    card.appendChild(mobileTitle);
                    card.appendChild(mobileSvgWrap);

                    const deskBadge = document.createElement('span');
                    deskBadge.className = 'chord-voicing-badge no-print';
                    const mobileBadge = document.createElement('span');
                    mobileBadge.className = 'chord-voicing-badge no-print';

                    const updateCellVoicing = () => {
                        const frets = voicings[vIdx];
                        const svgHtml = renderChordSvg(frets, currentTuning.midi, { large: false });
                        deskSvgWrap.innerHTML = svgHtml;
                        mobileSvgWrap.innerHTML = svgHtml;
                        td.title = `${note.name} ${chord.suffix} (${frets.join('-')}) — Voicing ${vIdx + 1}/${voicings.length}`;
                        if (hasMultiple) {
                            const txt = `${vIdx + 1}/${voicings.length}`;
                            deskBadge.textContent = txt;
                            mobileBadge.textContent = txt;
                            deskBadge.classList.toggle('is-alt', vIdx > 0);
                            mobileBadge.classList.toggle('is-alt', vIdx > 0);
                        }
                    };

                    if (hasMultiple) {
                        const makeNav = (dir) => {
                            const btn = document.createElement('button');
                            btn.type = 'button';
                            btn.className = `chord-voicing-nav ${dir < 0 ? 'prev' : 'next'} no-print`;
                            btn.setAttribute('aria-label', dir < 0 ? 'Previous voicing' : 'Next voicing');
                            btn.innerHTML = `<i class="bi bi-chevron-${dir < 0 ? 'left' : 'right'}"></i>`;
                            btn.addEventListener('click', (e) => {
                                e.stopPropagation();
                                vIdx = (vIdx + dir + voicings.length) % voicings.length;
                                updateCellVoicing();
                                playChord(voicings[vIdx], currentTuning.midi, false);
                            });
                            return btn;
                        };
                        td.appendChild(makeNav(-1));
                        td.appendChild(makeNav(1));
                        td.appendChild(deskBadge);

                        card.appendChild(makeNav(-1));
                        card.appendChild(makeNav(1));
                        card.appendChild(mobileBadge);
                    }

                    updateCellVoicing();

                    const openCurrent = () => {
                        playChord(voicings[vIdx], currentTuning.midi, false);
                        openChordDetail(note, chord, voicings, vIdx);
                    };
                    td.addEventListener('click', openCurrent);
                    card.addEventListener('click', openCurrent);
                } else {
                    td.innerHTML = '<span class="text-muted small">—</span>';
                    card.innerHTML = `<div class="chord-mobile-card-title">${note.label} ${chord.label}</div><span class="text-muted small">—</span>`;
                }

                tr.appendChild(td);
                mobileGrid.appendChild(card);
            });

            const rightTd = document.createElement('th');
            rightTd.className = 'note-label-cell note-col-right';
            rightTd.innerHTML = leftTd.innerHTML;
            tr.appendChild(rightTd);

            chordGridBody.appendChild(tr);

            accBody.appendChild(mobileGrid);
            accCollapse.appendChild(accBody);
            accItem.appendChild(accHeader);
            accItem.appendChild(accCollapse);
            chordMobileAccordion.appendChild(accItem);
        });

        renderScaleFretboard();
        render12BarBlues();
        syncUrl();
    }

    // =========================================================
    // INTERACTIVE SCALE & FRETBOARD EXPLORER
    // =========================================================
    const SCALES = {
        blues:      { name: 'Blues Scale',      intervals: [0, 3, 5, 6, 7, 10], blueNote: 6 },
        minPent:    { name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10],    blueNote: -1 },
        majPent:    { name: 'Major Pentatonic', intervals: [0, 2, 4, 7, 9],     blueNote: -1 },
        major:      { name: 'Major Scale',      intervals: [0, 2, 4, 5, 7, 9, 11], blueNote: -1 },
        mixolydian: { name: 'Mixolydian',       intervals: [0, 2, 4, 5, 7, 9, 10], blueNote: -1 }
    };

    const scaleRootSelect = document.getElementById('scaleRootSelect');
    const scaleTypeSelect = document.getElementById('scaleTypeSelect');
    const scaleFretboardMount = document.getElementById('scaleFretboardMount');

    function renderScaleFretboard() {
        if (!scaleFretboardMount) return;
        const rootPc = parseInt(scaleRootSelect.value, 10);
        const scale = SCALES[scaleTypeSelect.value] || SCALES.blues;
        const scalePcs = new Set(scale.intervals.map(i => (rootPc + i) % 12));
        const bluePc = scale.blueNote >= 0 ? (rootPc + scale.blueNote) % 12 : -1;

        const numFrets = 12;
        // High string on top (standard tab orientation)
        const stringsTopDown = [...currentTuning.midi].reverse();
        const labelsTopDown = [...currentTuning.labels].reverse();
        const inlays = new Set([3, 5, 7, 9, 12]);

        let html = '<table class="fretboard-table"><thead><tr><th class="fb-open-head">Open</th>';
        for (let f = 1; f <= numFrets; f++) {
            html += `<th class="fb-fret-head${inlays.has(f) ? ' has-inlay' : ''}">${f}</th>`;
        }
        html += '</tr></thead><tbody>';

        stringsTopDown.forEach((openMidi, sIdx) => {
            html += `<tr>`;
            for (let f = 0; f <= numFrets; f++) {
                const midi = openMidi + f;
                const pc = midi % 12;
                const noteName = PC_NAMES[pc];
                const isRoot = pc === rootPc;
                const isBlue = pc === bluePc;
                const inScale = scalePcs.has(pc);
                const cellClass = f === 0 ? 'fb-cell fb-open-cell' : 'fb-cell';

                let dotHtml = '';
                if (inScale) {
                    const dotClass = isRoot ? 'root' : (isBlue ? 'blue' : 'tone');
                    dotHtml = `<button type="button" class="fb-note-dot ${dotClass}" data-midi="${midi}" title="${noteName} (Fret ${f})">${noteName}</button>`;
                } else if (f === 0) {
                    dotHtml = `<span class="fb-open-label">${labelsTopDown[sIdx]}</span>`;
                }

                html += `<td class="${cellClass}">${dotHtml}</td>`;
            }
            html += `</tr>`;
        });
        html += '</tbody></table>';
        scaleFretboardMount.innerHTML = html;

        scaleFretboardMount.querySelectorAll('.fb-note-dot').forEach(btn => {
            btn.addEventListener('click', () => {
                const midi = parseInt(btn.dataset.midi, 10);
                const ctx = ensureAudio();
                if (ctx) playNote(midi, ctx.currentTime + 0.01, 1.1);
                btn.classList.add('plucked');
                setTimeout(() => btn.classList.remove('plucked'), 220);
            });
        });
    }

    if (scaleRootSelect) scaleRootSelect.addEventListener('change', renderScaleFretboard);
    if (scaleTypeSelect) scaleTypeSelect.addEventListener('change', renderScaleFretboard);

    // =========================================================
    // 12-BAR BLUES PROGRESSION HELPER
    // =========================================================
    const bluesKeySelect = document.getElementById('bluesKeySelect');
    const bluesFlavor7 = document.getElementById('bluesFlavor7');
    const bluesFlavorMaj = document.getElementById('bluesFlavorMaj');
    const bluesChordsRow = document.getElementById('bluesChordsRow');
    const blues12BarGrid = document.getElementById('blues12BarGrid');
    let bluesUse7th = true;

    function render12BarBlues() {
        if (!bluesChordsRow || !blues12BarGrid) return;
        const keyPc = parseInt(bluesKeySelect.value, 10);
        const chordObj = CHORDS.find(c => c.id === (bluesUse7th ? '7' : 'maj'));
        const suffix = bluesUse7th ? '7' : '';

        const degrees = [
            { roman: `I${suffix}`,  pc: keyPc,            role: 'Home / Tonic' },
            { roman: `IV${suffix}`, pc: (keyPc + 5) % 12, role: 'Subdominant' },
            { roman: `V${suffix}`,  pc: (keyPc + 7) % 12, role: 'Turnaround' }
        ];

        const chordMap = {};
        bluesChordsRow.innerHTML = '';

        degrees.forEach(deg => {
            const noteName = PC_NAMES[deg.pc];
            const voicings = getVoicings(currentTuning.midi, deg.pc, chordObj);
            const frets = voicings[0] || [];
            chordMap[deg.roman] = { noteName, frets, chordName: `${noteName}${suffix}` };

            const col = document.createElement('div');
            col.className = 'col-12 col-sm-4';
            col.innerHTML = `
                <div class="blues-chord-card text-center p-3" role="button" tabindex="0">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                        <span class="badge" style="background: var(--cbg-accent-gradient); color: var(--cbg-accent-ink);">${deg.roman}</span>
                        <span class="small text-muted">${deg.role}</span>
                    </div>
                    <div class="fw-bold fs-5 mb-1">${noteName}${suffix}</div>
                    ${frets.length ? renderChordSvg(frets, currentTuning.midi, { large: false }) : ''}
                    <div class="small text-muted mt-1">Frets: ${frets.join('-')}</div>
                </div>
            `;
            col.querySelector('.blues-chord-card').addEventListener('click', () => {
                if (frets.length) playChord(frets, currentTuning.midi, false);
            });
            bluesChordsRow.appendChild(col);
        });

        const progression = [
            degrees[0].roman, degrees[0].roman, degrees[0].roman, degrees[0].roman,
            degrees[1].roman, degrees[1].roman, degrees[0].roman, degrees[0].roman,
            degrees[2].roman, degrees[1].roman, degrees[0].roman, degrees[2].roman
        ];

        blues12BarGrid.innerHTML = '';
        progression.forEach((rom, idx) => {
            const info = chordMap[rom];
            const bar = document.createElement('button');
            bar.type = 'button';
            bar.className = 'blues-bar-cell';
            bar.innerHTML = `
                <span class="blues-bar-num">Bar ${idx + 1}</span>
                <span class="blues-bar-chord">${info.chordName}</span>
                <span class="blues-bar-roman">${rom}</span>
            `;
            bar.addEventListener('click', () => {
                if (info.frets.length) playChord(info.frets, currentTuning.midi, false);
                bar.classList.add('active');
                setTimeout(() => bar.classList.remove('active'), 320);
            });
            blues12BarGrid.appendChild(bar);
        });
    }

    if (bluesKeySelect) bluesKeySelect.addEventListener('change', render12BarBlues);
    if (bluesFlavor7) {
        bluesFlavor7.addEventListener('click', () => {
            bluesUse7th = true;
            bluesFlavor7.className = 'btn btn-dark';
            bluesFlavorMaj.className = 'btn btn-outline-dark';
            render12BarBlues();
        });
    }
    if (bluesFlavorMaj) {
        bluesFlavorMaj.addEventListener('click', () => {
            bluesUse7th = false;
            bluesFlavorMaj.className = 'btn btn-dark';
            bluesFlavor7.className = 'btn btn-outline-dark';
            render12BarBlues();
        });
    }

    // Chord Detail Modal
    function openChordDetail(note, chord, voicings, initialIdx = 0) {
        activeDetail = { note, chord, voicings, voicingIdx: initialIdx };
        renderChordDetail();
        detailModal.show();
    }

    function renderChordDetail() {
        if (!activeDetail) return;
        const { note, chord, voicings, voicingIdx } = activeDetail;
        const frets = voicings[voicingIdx];

        document.getElementById('chordDetailTitle').textContent = `${note.name} ${chord.suffix}`;
        document.getElementById('chordDetailSub').textContent = `${stringCount}-String ${currentTuning.name}${leftHanded ? ' (Left-Handed)' : ''}`;
        document.getElementById('chordDetailSvg').innerHTML = renderChordSvg(frets, currentTuning.midi, { large: true });
        document.getElementById('chordDetailFrets').textContent = frets.join(' - ');
        document.getElementById('chordDetailNotes').textContent = frets
            .map((f, i) => PC_NAMES[(currentTuning.midi[i] + f) % 12])
            .join(' - ');
        document.getElementById('voicingCounter').textContent = `Voicing ${voicingIdx + 1} of ${voicings.length}`;
        document.getElementById('btnPrevVoicing').disabled = voicings.length <= 1;
        document.getElementById('btnNextVoicing').disabled = voicings.length <= 1;
    }

    document.getElementById('btnStrumChord').addEventListener('click', () => {
        if (!activeDetail) return;
        playChord(activeDetail.voicings[activeDetail.voicingIdx], currentTuning.midi, false);
    });

    document.getElementById('btnArpeggioChord').addEventListener('click', () => {
        if (!activeDetail) return;
        playChord(activeDetail.voicings[activeDetail.voicingIdx], currentTuning.midi, true);
    });

    document.getElementById('btnPrevVoicing').addEventListener('click', () => {
        if (!activeDetail) return;
        activeDetail.voicingIdx = (activeDetail.voicingIdx - 1 + activeDetail.voicings.length) % activeDetail.voicings.length;
        renderChordDetail();
        playChord(activeDetail.voicings[activeDetail.voicingIdx], currentTuning.midi, false);
    });

    document.getElementById('btnNextVoicing').addEventListener('click', () => {
        if (!activeDetail) return;
        activeDetail.voicingIdx = (activeDetail.voicingIdx + 1) % activeDetail.voicings.length;
        renderChordDetail();
        playChord(activeDetail.voicings[activeDetail.voicingIdx], currentTuning.midi, false);
    });

    // Control Listeners
    function setStringCount(count, preferredTuningId) {
        stringCount = count;
        btn3String.className = count === 3 ? 'btn btn-dark' : 'btn btn-outline-dark';
        btn4String.className = count === 4 ? 'btn btn-dark' : 'btn btn-outline-dark';
        populateTuningSelect(preferredTuningId);
        renderChart();
    }

    btn3String.addEventListener('click', () => setStringCount(3));
    btn4String.addEventListener('click', () => setStringCount(4));

    tuningSelect.addEventListener('change', (e) => {
        const found = TUNINGS[stringCount].find(t => t.id === e.target.value);
        if (found) {
            currentTuning = found;
            renderChart();
        }
    });

    keyHighlightSelect.addEventListener('change', (e) => {
        highlightKey = e.target.value;
        renderChart();
    });

    leftHandedToggle.addEventListener('change', (e) => {
        leftHanded = e.target.checked;
        renderChart();
    });

    btnToggleAllNotes.addEventListener('click', () => {
        allMobileExpanded = !allMobileExpanded;
        btnToggleAllNotes.textContent = allMobileExpanded ? 'Collapse All' : 'Expand All';
        chordMobileAccordion.querySelectorAll('.accordion-collapse').forEach(el => {
            const instance = bootstrap.Collapse.getOrCreateInstance(el, { toggle: false });
            if (allMobileExpanded) instance.show();
            else instance.hide();
        });
    });

    // URL State Sync
    function syncUrl() {
        const url = new URL(window.location);
        url.searchParams.set('strings', String(stringCount));
        url.searchParams.set('tuning', currentTuning.id);
        window.history.replaceState({}, '', url);
    }

    // Share Button
    const shareButton = document.getElementById('chordShareButton');
    shareButton.addEventListener('click', function() {
        const shareUrl = window.location.href;
        const shareMessage = `Check out this ${stringCount}-string ${currentTuning.name} cigar box guitar chord chart: ${shareUrl}`;
        if (navigator.share) {
            navigator.share({ title: document.title, text: shareMessage });
        } else {
            const textField = document.createElement('textarea');
            textField.value = shareMessage;
            document.body.appendChild(textField);
            textField.select();
            document.execCommand('copy');
            document.body.removeChild(textField);
            displayMessage('Chord chart link copied to clipboard!');
        }
    });

    function displayMessage(message) {
        const el = document.createElement('div');
        el.textContent = message;
        el.style.backgroundColor = 'rgba(0, 123, 255, 1)';
        el.style.color = '#fff';
        el.style.padding = '10px 16px';
        el.style.position = 'fixed';
        el.style.top = '70px';
        el.style.left = '50%';
        el.style.transform = 'translate(-50%, -50%)';
        el.style.zIndex = '9999';
        el.style.borderRadius = '4px';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 3000);
    }

    // Initialize from URL params (default: 3-string Open G GDG)
    const params = new URLSearchParams(window.location.search);
    const initStrings = params.get('strings') === '4' ? 4 : 3;
    const initTuning = params.get('tuning') || (initStrings === 4 ? 'GDGB' : 'GDG');
    setStringCount(initStrings, initTuning);
});

// Hello Bar
function hideHelloBar() {
    document.getElementById('helloBar').style.display = 'none';
}
