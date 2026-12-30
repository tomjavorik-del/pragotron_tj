'use strict';

/* ============================================================================
   2. ZVUKOVÝ ENGINE PRAGOTRON (WEB AUDIO API + DYNAMICS COMPRESSOR)
   ============================================================================ */
const SoundEngine = (() => {
    let ctx = null;
    let compressor = null;
    let noiseBuffer = null;
    let lastClickMs = 0;

    function ensureContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!ctx) {
            ctx = new AudioCtx();
            compressor = ctx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-16, ctx.currentTime);
            compressor.knee.setValueAtTime(18, ctx.currentTime);
            compressor.ratio.setValueAtTime(8, ctx.currentTime);
            compressor.attack.setValueAtTime(0.002, ctx.currentTime);
            compressor.release.setValueAtTime(0.08, ctx.currentTime);
            compressor.connect(ctx.destination);

            // Krátký šumový buffer (28 ms) pro ostrý plastový dopad lamelky
            const len = Math.floor(ctx.sampleRate * 0.028);
            noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
            }
        }
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        return ctx;
    }

    function isRunning() {
        return Boolean(ctx && ctx.state === 'running');
    }

    async function tryAutoStart() {
        const c = ensureContext();
        if (!c) return false;
        if (c.state === 'suspended') {
            try { await c.resume(); } catch {}
        }
        return c.state === 'running';
    }

    function unlockAndTest() {
        const c = ensureContext();
        if (!c) return false;
        playFlapClick(0.85, true);
        setTimeout(() => playFlapClick(1.15, true), 90);
        return true;
    }

    function playFlapClick(pitch = 1.0, force = false, dull = false) {
        if (!force && !state.soundEnabled) return;
        const nowMs = performance.now();
        if (!force && nowMs - lastClickMs < 18) return; // Throttling proti přebuzení
        lastClickMs = nowMs;

        const c = ensureContext();
        if (!c || c.state !== 'running') return;

        const t = c.currentTime;
        const freqScale = dull ? 0.78 : 1.0;

        // 1) Plastový šumový impuls
        const noise = c.createBufferSource();
        noise.buffer = noiseBuffer;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400 * pitch * freqScale + (Math.random() * 140 - 70), t);
        filter.Q.setValueAtTime(dull ? 1.2 : 1.6, t);

        const nGain = c.createGain();
        nGain.gain.setValueAtTime(dull ? 0.30 : 0.38, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.026);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(compressor);
        noise.start(t);

        // 2) Mechanické rezonanční tělo dopadu
        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210 * pitch * freqScale, t);
        osc.frequency.exponentialRampToValueAtTime(75 * pitch * freqScale, t + 0.022);

        const oGain = c.createGain();
        oGain.gain.setValueAtTime(dull ? 0.20 : 0.24, t);
        oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.024);

        osc.connect(oGain);
        oGain.connect(compressor);
        osc.start(t);
        osc.stop(t + 0.026);
    }

    // Elektromagnetický minutový impuls podružných hodin Pragotron
    function playClockImpulse() {
        if (!state.soundEnabled) return;
        const c = ensureContext();
        if (!c || c.state !== 'running') return;

        const t = c.currentTime;

        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(155, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.045);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

        osc.connect(gain);
        gain.connect(compressor);
        osc.start(t);
        osc.stop(t + 0.055);

        // Jemné cvaknutí kotvy relé
        const noise = c.createBufferSource();
        noise.buffer = noiseBuffer;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(920, t);
        filter.Q.setValueAtTime(2.2, t);

        const nGain = c.createGain();
        nGain.gain.setValueAtTime(0.18, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(compressor);
        noise.start(t);
    }

    // Zvuk 2× cvaknutí startéru a tichého brumu při rozsvícení zářivky
    function playFluorescentIgnite() {
        if (!state.soundEnabled) return;
        const c = ensureContext();
        if (!c || c.state !== 'running') return;

        const t = c.currentTime;
        const pingAt = (offset) => {
            const osc = c.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1750, t + offset);
            osc.frequency.exponentialRampToValueAtTime(620, t + offset + 0.025);
            const g = c.createGain();
            g.gain.setValueAtTime(0.11, t + offset);
            g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.03);
            osc.connect(g);
            g.connect(compressor);
            osc.start(t + offset);
            osc.stop(t + offset + 0.035);
        };

        // 2× zablikání startéru sladěné s CSS animací
        pingAt(0.11);
        pingAt(0.46);

        // Jemný 100Hz tlumivkový brum při rozsvícení
        const hum = c.createOscillator();
        hum.type = 'sawtooth';
        hum.frequency.setValueAtTime(100, t + 0.46);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(240, t + 0.46);
        const hg = c.createGain();
        hg.gain.setValueAtTime(0.0001, t + 0.46);
        hg.gain.linearRampToValueAtTime(0.055, t + 0.56);
        hg.gain.exponentialRampToValueAtTime(0.0008, t + 1.35);

        hum.connect(lp);
        lp.connect(hg);
        hg.connect(compressor);
        hum.start(t + 0.46);
        hum.stop(t + 1.38);
    }

    return { isRunning, tryAutoStart, unlockAndTest, playFlapClick, playClockImpulse, playFluorescentIgnite };
})();
