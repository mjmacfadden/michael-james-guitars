(function() {
    // Registry for dynamically loaded per-song tab files in songs/<slug>.js
    const TAB_REGISTRY = {};
    const LOADING_PROMISES = {};

    window.registerCBGTab = function(slug, tabData) {
        TAB_REGISTRY[slug] = tabData;
    };

    const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const FLAT_NOTES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const NOTE_TO_PC = {
        'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'Fb': 4,
        'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11
    };

    const TUNINGS = {
        3: [
            { id: 'GDG', name: '3-Str Open G (G-D-G)', midi: [43, 50, 55] },
            { id: 'DAD', name: '3-Str Open D (D-A-D)', midi: [50, 57, 62] },
            { id: 'EBE', name: '3-Str Open E (E-B-E)', midi: [40, 47, 52] },
            { id: 'AEA', name: '3-Str Open A (A-E-A)', midi: [45, 52, 57] },
            { id: 'CGC', name: '3-Str Open C (C-G-C)', midi: [48, 55, 60] }
        ],
        4: [
            { id: 'GDGB',  name: '4-Str Open G (G-D-G-B)', midi: [43, 50, 55, 59] },
            { id: 'DADFs', name: '4-Str Open D (D-A-D-F#)', midi: [50, 57, 62, 66] },
            { id: 'DGBE',  name: '4-Str Chicago (D-G-B-E)', midi: [50, 55, 59, 64] }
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

    // Same ergonomic 3-string 1-5-1 shapes as the interactive chord chart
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

    function parseChordSymbol(sym) {
        const m = String(sym).trim().match(/^([A-G][#b]?)(.*)$/);
        if (!m) return null;
        const rootStr = m[1];
        const rawSuffix = (m[2] || '').trim();
        const pc = NOTE_TO_PC[rootStr];
        if (pc === undefined) return null;

        let quality = 'maj';
        const s = rawSuffix.toLowerCase();
        if (s === '' || s === 'maj') quality = 'maj';
        else if (s === 'm' || s === 'min') quality = 'min';
        else if (s === '7') quality = '7';
        else if (s === 'm7' || s === 'min7') quality = 'm7';
        else if (s === '6') quality = '6';
        else if (s === 'maj7' || s === 'Δ7') quality = 'maj7';
        else if (s === '9') quality = '9';
        else if (s.startsWith('dim')) quality = 'dim7';

        return { pc, rawSuffix, quality };
    }

    const FLAT_MAJOR_KEYS = new Set([1, 3, 5, 8, 10]); // Db, Eb, F, Ab, Bb
    const FLAT_MINOR_KEYS = new Set([0, 2, 5, 7, 10]); // Cm, Dm, Fm, Gm, Bbm

    function shouldUseFlatsForKey(baseKey, semitones) {
        if (!baseKey) return false;
        const parsed = parseChordSymbol(baseKey);
        if (!parsed) return false;
        const newPc = ((parsed.pc + semitones) % 12 + 12) % 12;
        const isMinor = parsed.quality === 'min' || parsed.quality === 'm7';
        return isMinor ? FLAT_MINOR_KEYS.has(newPc) : FLAT_MAJOR_KEYS.has(newPc);
    }

    function transposeChord(sym, semitones, useFlats) {
        if (semitones === 0) return sym;
        const parsed = parseChordSymbol(sym);
        if (!parsed) return sym;
        const newPc = ((parsed.pc + semitones) % 12 + 12) % 12;
        const names = useFlats ? FLAT_NOTES : SHARP_NOTES;
        return names[newPc] + parsed.rawSuffix;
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

        // Barre check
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

    // Web Audio chord strummer (matches chordsScripts.js, mobile-safe)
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
            const dur = 1.5;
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

    // Dynamic script loader for songs/<slug>.js
    function loadTabFile(slug) {
        if (TAB_REGISTRY[slug]) return Promise.resolve(TAB_REGISTRY[slug]);
        if (LOADING_PROMISES[slug]) return LOADING_PROMISES[slug];

        LOADING_PROMISES[slug] = new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = `songs/${encodeURIComponent(slug)}.js`;
            script.async = true;
            script.onload = () => resolve(TAB_REGISTRY[slug] || null);
            script.onerror = () => resolve(null);
            document.head.appendChild(script);
        });
        return LOADING_PROMISES[slug];
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // Parse a ChordPro line like "[D]I see the [A]bad [G]moon a-[D]rising" into aligned chord-above-lyric segments
    function renderChordProLine(line, transposeSteps, useFlats, highlightChords) {
        const regex = /\[([^\]]+)\]/g;
        if (!regex.test(line)) {
            return `<div class="tab-lyric-only">${escapeHtml(line)}</div>`;
        }
        regex.lastIndex = 0;

        let html = '<div class="tab-chord-line">';
        let lastIdx = 0;
        let match;

        // Leading text before first chord
        const firstMatch = regex.exec(line);
        if (firstMatch && firstMatch.index > 0) {
            const leadText = line.slice(0, firstMatch.index);
            html += `<span class="tab-pair"><span class="tab-chord-spacer">&nbsp;</span><span class="tab-lyric-seg">${escapeHtml(leadText)}</span></span>`;
        }
        regex.lastIndex = 0;

        const tokens = [];
        while ((match = regex.exec(line)) !== null) {
            tokens.push({ chord: match[1], start: match.index, end: regex.lastIndex });
        }

        for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            const nextStart = (i + 1 < tokens.length) ? tokens[i + 1].start : line.length;
            const textSeg = line.slice(t.end, nextStart);
            const transposed = transposeChord(t.chord, transposeSteps, useFlats);
            const pillClass = highlightChords ? 'tab-chord-pill highlighted' : 'tab-chord-pill';
            html += `<span class="tab-pair"><button type="button" class="${pillClass}" data-chord="${escapeHtml(transposed)}">${escapeHtml(transposed)}</button><span class="tab-lyric-seg">${textSeg ? escapeHtml(textSeg) : '&nbsp;'}</span></span>`;
        }

        html += '</div>';
        return html;
    }

    function extractUniqueChords(tabData, transposeSteps, useFlats) {
        const seen = new Set();
        const list = [];
        const regex = /\[([^\]]+)\]/g;
        (tabData.sections || []).forEach(sec => {
            (sec.lines || []).forEach(line => {
                let m;
                while ((m = regex.exec(line)) !== null) {
                    const tr = transposeChord(m[1], transposeSteps, useFlats);
                    if (!seen.has(tr)) {
                        seen.add(tr);
                        list.push(tr);
                    }
                }
            });
        });
        return list;
    }

    // Viewer Controller
    let activeContainer = null;
    let activeTabData = null;
    let activeSlug = null;
    let state = {
        strings: 3,
        tuningId: 'GDG',
        transpose: 0,
        fontSize: 15,
        highlightChords: true,
        leftHanded: false,
        autoScroll: false,
        scrollSpeed: 0.5,
        expanded: false
    };
    let scrollRaf = null;
    let scrollAccum = 0;

    function setExpanded(flag) {
        state.expanded = Boolean(flag);
        document.body.classList.toggle('cbg-tab-fullscreen-open', state.expanded);
    }

    function closeExpandedSmoothly() {
        if (!state.expanded) return;
        const card = activeContainer && activeContainer.querySelector('.cbg-tab-expanded');
        if (card) {
            card.classList.add('cbg-tab-closing');
            setTimeout(() => {
                setExpanded(false);
                renderViewer();
            }, 180);
        } else {
            setExpanded(false);
            renderViewer();
        }
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.expanded) {
            closeExpandedSmoothly();
        }
    });

    function stopAutoScroll() {
        state.autoScroll = false;
        if (scrollRaf) {
            cancelAnimationFrame(scrollRaf);
            scrollRaf = null;
        }
        const btn = document.getElementById('tabAutoScrollBtn');
        if (btn) {
            btn.classList.remove('active');
            btn.innerHTML = '<i class="bi bi-play-fill me-1"></i>Autoscroll';
        }
    }

    function startAutoScroll() {
        if (state.autoScroll) return;
        state.autoScroll = true;
        scrollAccum = 0;
        const btn = document.getElementById('tabAutoScrollBtn');
        if (btn) {
            btn.classList.add('active');
            btn.innerHTML = '<i class="bi bi-pause-fill me-1"></i>Scrolling';
        }
        function step() {
            if (!state.autoScroll) return;
            scrollAccum += state.scrollSpeed * 0.7;
            if (scrollAccum >= 1) {
                const px = Math.floor(scrollAccum);
                const expandedCard = state.expanded ? activeContainer.querySelector('.cbg-tab-expanded') : null;
                if (expandedCard) {
                    expandedCard.scrollBy(0, px);
                    if (expandedCard.scrollTop + expandedCard.clientHeight >= expandedCard.scrollHeight - 4) {
                        stopAutoScroll();
                        return;
                    }
                } else {
                    window.scrollBy(0, px);
                    if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 4) {
                        stopAutoScroll();
                        return;
                    }
                }
                scrollAccum -= px;
            }
            scrollRaf = requestAnimationFrame(step);
        }
        scrollRaf = requestAnimationFrame(step);
    }

    function getCurrentTuning() {
        const list = TUNINGS[state.strings] || TUNINGS[3];
        return list.find(t => t.id === state.tuningId) || list[0];
    }

    function showChordPopover(anchorEl, chordName, frets, midi) {
        document.querySelectorAll('.tab-chord-popover').forEach(p => p.remove());
        const pop = document.createElement('div');
        pop.className = 'tab-chord-popover';
        pop.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-1">
                <strong>${escapeHtml(chordName)}</strong>
                <span class="small text-muted">${frets.join('-')}</span>
            </div>
            ${renderMiniDiagramSvg(frets, state.leftHanded)}
        `;
        document.body.appendChild(pop);

        const rect = anchorEl.getBoundingClientRect();
        if (state.expanded) {
            pop.style.position = 'fixed';
            const top = Math.max(12, rect.top - pop.offsetHeight - 8);
            const left = Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, rect.left + rect.width / 2 - pop.offsetWidth / 2));
            pop.style.top = `${top}px`;
            pop.style.left = `${left}px`;
        } else {
            const top = window.scrollY + rect.top - pop.offsetHeight - 8;
            const left = Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, window.scrollX + rect.left + rect.width / 2 - pop.offsetWidth / 2));
            pop.style.top = `${Math.max(window.scrollY + 8, top)}px`;
            pop.style.left = `${left}px`;
        }

        const dismiss = (e) => {
            if (!pop.contains(e.target) && e.target !== anchorEl) {
                pop.remove();
                document.removeEventListener('pointerdown', dismiss);
            }
        };
        setTimeout(() => document.addEventListener('pointerdown', dismiss), 10);
    }

    function renderViewer() {
        if (!activeContainer || !activeTabData) return;
        const tab = activeTabData;
        const tuning = getCurrentTuning();
        const useFlats = shouldUseFlatsForKey(tab.key, state.transpose);
        const transposedKey = tab.key ? transposeChord(tab.key, state.transpose, useFlats) : '';
        const chordsUsed = extractUniqueChords(tab, state.transpose, useFlats);

        const tuningOpts = [
            ...TUNINGS[3].map(t => ({ ...t, strings: 3 })),
            ...TUNINGS[4].map(t => ({ ...t, strings: 4 }))
        ];

        const chordCardsHtml = chordsUsed.map(ch => {
            const parsed = parseChordSymbol(ch);
            const frets = parsed ? solveVoicing(tuning.midi, parsed.pc, parsed.quality) : tuning.midi.map(() => 0);
            return `
                <button type="button" class="tab-diagram-card" data-chord="${escapeHtml(ch)}" data-frets="${frets.join(',')}" title="Click to hear ${escapeHtml(ch)}">
                    <div class="tab-diagram-name">${escapeHtml(ch)}</div>
                    ${renderMiniDiagramSvg(frets, state.leftHanded)}
                </button>
            `;
        }).join('');

        const strummingHtml = (tab.strumming && tab.strumming.length)
            ? `<div class="tab-strumming-bar mb-3">
                   <div class="tab-sub-label mb-1"><i class="bi bi-arrow-down-up me-1"></i>Strumming Pattern ${tab.bpm ? `<span class="text-muted fw-normal">(${tab.bpm} BPM)</span>` : ''}</div>
                   <div class="d-flex flex-wrap gap-2">
                       ${tab.strumming.map(st => `
                           <div class="tab-strum-pill">
                               <span class="tab-strum-title">${escapeHtml(st.label)}:</span>
                               <code class="tab-strum-arrows">${escapeHtml(st.pattern)}</code>
                           </div>
                       `).join('')}
                   </div>
               </div>`
            : '';

        const cbgTabHtml = (tab.cbgTab && tab.cbgTab.length && state.strings === 3 && state.tuningId === 'GDG' && state.transpose === 0)
            ? `<div class="tab-ascii-wrap mb-3">
                   <div class="tab-sub-label mb-1"><i class="bi bi-music-note me-1"></i>3-String CBG Tablature (Open G: G-D-G)</div>
                   <pre class="tab-ascii-pre mb-0">${escapeHtml(tab.cbgTab.join('\n'))}</pre>
               </div>`
            : '';

        const sectionsHtml = (tab.sections || []).map(sec => `
            <div class="tab-section mb-3">
                <div class="tab-section-heading">[${escapeHtml(sec.name)}]</div>
                <div class="tab-section-lines">
                    ${(sec.lines || []).map(line => renderChordProLine(line, state.transpose, useFlats, state.highlightChords)).join('')}
                </div>
            </div>
        `).join('');

        activeContainer.innerHTML = `
            <div class="cbg-tab-card${state.expanded ? ' cbg-tab-expanded' : ''}">
                <!-- Header -->
                <div class="cbg-tab-header">
                    <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div class="d-flex align-items-center gap-2 flex-wrap">
                            <h3 class="cbg-tab-title mb-0">
                                <i class="bi bi-file-earmark-music me-1 no-print"></i><span class="tab-title-screen">${state.expanded ? `${escapeHtml(tab.title)} — ${escapeHtml(tab.artist)}` : 'CBG Chord Sheet &amp; Tab'}</span><span class="tab-title-print">${escapeHtml(tab.title)} — ${escapeHtml(tab.artist)}</span>
                            </h3>
                            ${tab.difficulty ? `<span class="badge tab-meta-badge">${escapeHtml(tab.difficulty)}</span>` : ''}
                            ${transposedKey ? `<span class="badge tab-meta-badge">Key: ${escapeHtml(transposedKey)}</span>` : ''}
                            ${tab.capo ? `<span class="badge tab-meta-badge">${escapeHtml(tab.capo)}</span>` : ''}
                            <span class="badge tab-meta-badge tab-print-only">${escapeHtml(tuning.name)}</span>
                        </div>
                        <div class="d-flex align-items-center gap-1 flex-shrink-0 no-print">
                            <button type="button" class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" id="tabPrintBtn" title="Print chord sheet &amp; tab">
                                <i class="bi bi-printer"></i><span>Print</span>
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" id="tabExpandBtn" title="${state.expanded ? 'Exit full width view (Esc)' : 'Expand tab to full window width'}">
                                ${state.expanded
                                    ? '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 2l4 4M6 2.5V6H2.5M14 2l-4 4M10 2.5V6h3.5M2 14l4-4M6 13.5V10H2.5M14 14l-4-4M10 13.5V10h3.5"/></svg><span>Close</span>'
                                    : '<i class="bi bi-arrows-fullscreen"></i><span>Expand</span>'
                                }
                            </button>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-2 no-print">
                        <select id="tabTuningSelect" class="form-select form-select-sm" style="width: auto;" aria-label="CBG tuning for chord diagrams">
                            ${tuningOpts.map(t => `<option value="${t.strings}:${t.id}" ${(t.strings === state.strings && t.id === state.tuningId) ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
                        </select>
                    </div>
                </div>

                <!-- Interactive Controls Toolbar (UG-style) -->
                <div class="cbg-tab-toolbar d-flex flex-wrap align-items-center gap-2 no-print">
                    <!-- Autoscroll -->
                    <div class="btn-group btn-group-sm" role="group">
                        <button type="button" class="btn btn-outline-secondary ${state.autoScroll ? 'active' : ''}" id="tabAutoScrollBtn">
                            <i class="bi bi-${state.autoScroll ? 'pause' : 'play'}-fill me-1"></i>${state.autoScroll ? 'Scrolling' : 'Autoscroll'}
                        </button>
                        <button type="button" class="btn btn-outline-secondary" id="tabScrollSlower" title="Slower scroll">−</button>
                        <span class="btn btn-outline-secondary disabled tab-step-val">${state.scrollSpeed.toFixed(1)}x</span>
                        <button type="button" class="btn btn-outline-secondary" id="tabScrollFaster" title="Faster scroll">+</button>
                    </div>

                    <!-- Transpose -->
                    <div class="btn-group btn-group-sm" role="group">
                        <button type="button" class="btn btn-outline-secondary" id="tabTransDown" title="Transpose down 1 semitone">−</button>
                        <span class="btn btn-outline-secondary disabled tab-step-val">Transpose ${state.transpose > 0 ? '+' + state.transpose : state.transpose}</span>
                        <button type="button" class="btn btn-outline-secondary" id="tabTransUp" title="Transpose up 1 semitone">+</button>
                    </div>

                    <!-- Font Size -->
                    <div class="btn-group btn-group-sm" role="group">
                        <button type="button" class="btn btn-outline-secondary" id="tabFontDown" title="Smaller text">A−</button>
                        <button type="button" class="btn btn-outline-secondary" id="tabFontUp" title="Larger text">A+</button>
                    </div>

                    <!-- Highlight & Left-handed -->
                    <button type="button" class="btn btn-sm btn-outline-secondary ${state.highlightChords ? 'active' : ''}" id="tabHighlightBtn" title="Highlight inline chords">Highlight</button>
                    <button type="button" class="btn btn-sm btn-outline-secondary ${state.leftHanded ? 'active' : ''}" id="tabLeftyBtn" title="Left-handed diagrams">Lefty</button>
                </div>

                <!-- CBG Chord Diagrams Strip -->
                <div class="cbg-tab-chords-strip">
                    <div class="tab-sub-label mb-2"><i class="bi bi-grid-3x3-gap me-1 no-print"></i>Chords Used <span class="text-muted fw-normal no-print">(tap any diagram to hear it)</span></div>
                    <div class="tab-diagrams-row">${chordCardsHtml}</div>
                </div>

                <!-- Strumming + Optional 3-String ASCII Tab -->
                <div class="cbg-tab-body" style="font-size: ${state.fontSize}px;">
                    ${strummingHtml}
                    ${cbgTabHtml}
                    ${sectionsHtml}
                </div>
            </div>
        `;

        // Wire up controls
        document.getElementById('tabPrintBtn').addEventListener('click', () => {
            stopAutoScroll();
            window.print();
        });

        document.getElementById('tabExpandBtn').addEventListener('click', () => {
            if (state.expanded) {
                closeExpandedSmoothly();
            } else {
                setExpanded(true);
                renderViewer();
            }
        });

        document.getElementById('tabTuningSelect').addEventListener('change', (e) => {
            const [s, tid] = e.target.value.split(':');
            state.strings = parseInt(s, 10);
            state.tuningId = tid;
            renderViewer();
        });

        document.getElementById('tabAutoScrollBtn').addEventListener('click', () => {
            if (state.autoScroll) stopAutoScroll();
            else startAutoScroll();
        });
        document.getElementById('tabScrollSlower').addEventListener('click', () => {
            state.scrollSpeed = Math.max(0.2, Math.round((state.scrollSpeed - 0.2) * 10) / 10);
            renderViewer();
        });
        document.getElementById('tabScrollFaster').addEventListener('click', () => {
            state.scrollSpeed = Math.min(2.5, Math.round((state.scrollSpeed + 0.2) * 10) / 10);
            renderViewer();
        });

        document.getElementById('tabTransDown').addEventListener('click', () => {
            state.transpose = state.transpose <= -6 ? 6 : state.transpose - 1;
            renderViewer();
        });
        document.getElementById('tabTransUp').addEventListener('click', () => {
            state.transpose = state.transpose >= 6 ? -6 : state.transpose + 1;
            renderViewer();
        });

        document.getElementById('tabFontDown').addEventListener('click', () => {
            state.fontSize = Math.max(12, state.fontSize - 1);
            renderViewer();
        });
        document.getElementById('tabFontUp').addEventListener('click', () => {
            state.fontSize = Math.min(22, state.fontSize + 1);
            renderViewer();
        });
        document.getElementById('tabHighlightBtn').addEventListener('click', () => {
            state.highlightChords = !state.highlightChords;
            renderViewer();
        });
        document.getElementById('tabLeftyBtn').addEventListener('click', () => {
            state.leftHanded = !state.leftHanded;
            renderViewer();
        });

        // Wire top chord diagram cards
        activeContainer.querySelectorAll('.tab-diagram-card').forEach(card => {
            card.addEventListener('click', () => {
                const frets = card.dataset.frets.split(',').map(Number);
                strumChord(frets, tuning.midi);
                card.classList.add('strummed');
                setTimeout(() => card.classList.remove('strummed'), 220);
            });
        });

        // Wire inline chord pills
        activeContainer.querySelectorAll('.tab-chord-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const ch = pill.dataset.chord;
                const parsed = parseChordSymbol(ch);
                if (!parsed) return;
                const frets = solveVoicing(tuning.midi, parsed.pc, parsed.quality);
                strumChord(frets, tuning.midi);
                showChordPopover(pill, ch, frets, tuning.midi);
            });
        });
    }

    // Public API
    window.CBGTabViewer = {
        async load(song, containerEl) {
            stopAutoScroll();
            setExpanded(false);
            activeContainer = containerEl;
            if (!containerEl) return;

            if (!song || !song.tabSlug) {
                activeTabData = null;
                activeSlug = null;
                containerEl.innerHTML = '';
                containerEl.classList.add('d-none');
                return;
            }

            const slug = song.tabSlug;
            activeSlug = slug;
            containerEl.classList.remove('d-none');
            containerEl.innerHTML = '<div class="cbg-tab-card p-3 text-center text-muted small">Loading CBG chord sheet...</div>';

            const data = await loadTabFile(slug);
            // Ignore stale load if user switched songs mid-fetch
            if (activeSlug !== slug) return;

            if (!data) {
                containerEl.innerHTML = '';
                containerEl.classList.add('d-none');
                return;
            }

            const is4Str = (song.tags || '').toLowerCase().includes('#4string');
            state.strings = is4Str ? 4 : 3;
            state.tuningId = is4Str ? (data.defaultTuning4 || 'GDGB') : (data.defaultTuning3 || 'GDG');
            state.transpose = 0;
            activeTabData = data;
            renderViewer();
        }
    };
})();
