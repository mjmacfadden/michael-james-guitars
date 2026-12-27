(function() {
    function buildMetronomeHtml() {
        return `
            <div class="modal fade" id="cbgMetronomeModal" tabindex="-1" aria-labelledby="cbgMetronomeModalLabel" aria-hidden="true">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content metro-modal-content">
                        <div class="modal-header border-secondary">
                            <h5 class="modal-title fw-bold text-white" id="cbgMetronomeModalLabel">
                                <i class="bi bi-stopwatch me-2" style="color: #30BDB7;"></i>Metronome &amp; Blues Stompbox
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body p-3">
                            <!-- Rhythm Mode -->
                            <div class="btn-group w-100 mb-3" role="group" aria-label="Rhythm mode">
                                <button type="button" class="btn btn-sm btn-accent fw-semibold" data-metro-mode="stomp">Blues Stomp</button>
                                <button type="button" class="btn btn-sm btn-outline-light" data-metro-mode="shuffle">Blues Shuffle</button>
                                <button type="button" class="btn btn-sm btn-outline-light" data-metro-mode="click">Classic Click</button>
                            </div>

                            <!-- BPM Display & Beat Dots -->
                            <div class="metro-display text-center mb-3">
                                <div class="metro-beats mb-2" id="metroBeats">
                                    <span class="metro-dot" data-beat="0"></span>
                                    <span class="metro-dot" data-beat="1"></span>
                                    <span class="metro-dot" data-beat="2"></span>
                                    <span class="metro-dot" data-beat="3"></span>
                                </div>
                                <div class="metro-bpm-value"><span id="metroBpmReadout">92</span> <small>BPM</small></div>
                                <div class="d-flex align-items-center justify-content-center gap-2 mt-2">
                                    <button type="button" class="btn btn-sm btn-outline-light" id="metroBpmDown" aria-label="Decrease BPM">−5</button>
                                    <input type="range" class="form-range metro-slider" id="metroBpmSlider" min="40" max="200" value="92">
                                    <button type="button" class="btn btn-sm btn-outline-light" id="metroBpmUp" aria-label="Increase BPM">+5</button>
                                </div>
                            </div>

                            <!-- Controls -->
                            <div class="d-flex gap-2">
                                <button type="button" class="btn btn-success btn-lg flex-grow-1 fw-semibold" id="metroPlayBtn">
                                    <i class="bi bi-play-fill me-1"></i>Start Beat
                                </button>
                                <button type="button" class="btn btn-outline-light btn-lg fw-semibold" id="metroTapBtn">
                                    Tap
                                </button>
                            </div>
                            <p class="small text-secondary text-center mt-2 mb-0">
                                Tip: Close this window while playing to jam along with the chord chart or songs.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function initMetronome() {
        const triggers = document.querySelectorAll('[data-open-metronome]');
        if (!triggers.length) return;

        const wrap = document.createElement('div');
        wrap.innerHTML = buildMetronomeHtml();
        document.body.appendChild(wrap.firstElementChild);

        const modalEl = document.getElementById('cbgMetronomeModal');
        const modal = new bootstrap.Modal(modalEl);

        const bpmSlider = document.getElementById('metroBpmSlider');
        const bpmReadout = document.getElementById('metroBpmReadout');
        const bpmDown = document.getElementById('metroBpmDown');
        const bpmUp = document.getElementById('metroBpmUp');
        const playBtn = document.getElementById('metroPlayBtn');
        const tapBtn = document.getElementById('metroTapBtn');
        const dots = document.querySelectorAll('#metroBeats .metro-dot');
        const modeBtns = document.querySelectorAll('[data-metro-mode]');

        let bpm = 92;
        let mode = 'stomp'; // 'stomp' | 'shuffle' | 'click'
        let isPlaying = false;
        let audioCtx = null;
        let nextNoteTime = 0;
        let currentStep = 0; // 12 steps per bar (triplets per beat) for shuffle accuracy
        let timerId = null;
        let tapTimes = [];

        function ensureAudio() {
            try {
                if (navigator.audioSession) navigator.audioSession.type = 'playback';
            } catch {}
            if (!audioCtx || audioCtx.state === 'closed' || audioCtx.state === 'interrupted') {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) audioCtx = new AC();
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            return audioCtx;
        }

        // Synthesize deep blues stompbox kick
        function playStompKick(time, accent) {
            const ctx = ensureAudio();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(accent ? 125 : 105, time);
            osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

            gain.gain.setValueAtTime(accent ? 0.55 : 0.4, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(time);
            osc.stop(time + 0.19);
        }

        // Synthesize crisp snare / wood-slap backbeat
        function playSnare(time, level = 0.25) {
            const ctx = ensureAudio();
            const bufferSize = Math.floor(ctx.sampleRate * 0.08);
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

            const noise = ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(1600, time);

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(level, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            noise.start(time);
            noise.stop(time + 0.085);
        }

        // Synthesize brushed hi-hat for shuffle
        function playHat(time, level = 0.1) {
            const ctx = ensureAudio();
            const bufferSize = Math.floor(ctx.sampleRate * 0.035);
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

            const noise = ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(6500, time);

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(level, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            noise.start(time);
            noise.stop(time + 0.04);
        }

        // Classic woodblock click
        function playClick(time, accent) {
            const ctx = ensureAudio();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(accent ? 1200 : 840, time);
            gain.gain.setValueAtTime(accent ? 0.35 : 0.2, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(time);
            osc.stop(time + 0.05);
        }

        function highlightBeat(beatIdx) {
            dots.forEach((d, idx) => {
                d.classList.toggle('active', idx === beatIdx);
                d.classList.toggle('accent', idx === 0 && beatIdx === 0);
            });
        }

        function scheduleStep(step, time) {
            const beat = Math.floor(step / 3); // 0..3
            const sub = step % 3;              // 0, 1, 2 (triplet grid)

            if (sub === 0) {
                const delayMs = Math.max(0, (time - audioCtx.currentTime) * 1000);
                setTimeout(() => {
                    if (isPlaying) highlightBeat(beat);
                }, delayMs);
            }

            if (mode === 'click') {
                if (sub === 0) playClick(time, beat === 0);
            } else if (mode === 'stomp') {
                if (sub === 0) {
                    playStompKick(time, beat === 0 || beat === 2);
                    if (beat === 1 || beat === 3) playSnare(time, 0.24);
                }
            } else if (mode === 'shuffle') {
                if (sub === 0) {
                    playStompKick(time, beat === 0 || beat === 2);
                    if (beat === 1 || beat === 3) playSnare(time, 0.22);
                    playHat(time, 0.12);
                } else if (sub === 2) {
                    // Swung triplet upbeat
                    playHat(time, 0.08);
                }
            }
        }

        function scheduler() {
            const secondsPerTriplet = (60.0 / bpm) / 3.0;
            while (nextNoteTime < audioCtx.currentTime + 0.12) {
                scheduleStep(currentStep, nextNoteTime);
                nextNoteTime += secondsPerTriplet;
                currentStep = (currentStep + 1) % 12;
            }
        }

        function updateTriggerPulse() {
            triggers.forEach(btn => btn.classList.toggle('metro-running', isPlaying));
        }

        function start() {
            const ctx = ensureAudio();
            if (!ctx) return;
            isPlaying = true;
            currentStep = 0;
            nextNoteTime = ctx.currentTime + 0.04;
            timerId = setInterval(scheduler, 25);
            playBtn.innerHTML = '<i class="bi bi-stop-fill me-1"></i>Stop Beat';
            playBtn.className = 'btn btn-danger btn-lg flex-grow-1 fw-semibold';
            updateTriggerPulse();
        }

        function stop() {
            isPlaying = false;
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
            dots.forEach(d => d.classList.remove('active', 'accent'));
            playBtn.innerHTML = '<i class="bi bi-play-fill me-1"></i>Start Beat';
            playBtn.className = 'btn btn-success btn-lg flex-grow-1 fw-semibold';
            updateTriggerPulse();
        }

        function setBpm(val) {
            bpm = Math.max(40, Math.min(200, Math.round(val)));
            bpmSlider.value = String(bpm);
            bpmReadout.textContent = String(bpm);
        }

        triggers.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                modal.show();
            });
        });

        playBtn.addEventListener('click', () => {
            if (isPlaying) stop();
            else start();
        });

        bpmSlider.addEventListener('input', (e) => setBpm(Number(e.target.value)));
        bpmDown.addEventListener('click', () => setBpm(bpm - 5));
        bpmUp.addEventListener('click', () => setBpm(bpm + 5));

        modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                mode = btn.dataset.metroMode;
                modeBtns.forEach(b => {
                    const active = b === btn;
                    b.className = active ? 'btn btn-sm btn-accent fw-semibold' : 'btn btn-sm btn-outline-light';
                });
            });
        });

        tapBtn.addEventListener('click', () => {
            const now = performance.now();
            tapTimes = tapTimes.filter(t => now - t < 2500);
            tapTimes.push(now);
            if (tapTimes.length >= 2) {
                let sum = 0;
                for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
                const avgMs = sum / (tapTimes.length - 1);
                setBpm(60000 / avgMs);
            }
        });

        try {
            const params = new URLSearchParams(window.location.search);
            if (params.get('open') === 'metronome') {
                modal.show();
            }
        } catch {}
    }

    document.addEventListener('DOMContentLoaded', initMetronome);
})();
