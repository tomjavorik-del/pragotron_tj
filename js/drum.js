'use strict';

/* ============================================================================
   4. TŘÍDA SPLITFLAPDRUM – SKUTEČNÁ 4VRSTVÁ 3D FYZIKA BUBNU PRAGOTRON
   ============================================================================ */
class SplitFlapDrum {
    constructor(containerEl, drumType) {
        this.type = drumType;
        this.cfg = DRUM_CONFIGS[drumType];
        this.list = [...this.cfg.baseList];
        this.currentIndex = 0;
        this.currentValue = '';
        this.targetValue = '';
        this.isFlipping = false;
        this.rafId = null;
        this.delayTimer = null;
        this.stepQueue = [];
        this.onComplete = null;

        // Individuální mechanický charakter bubnu (pro režim Patina)
        const isTired = Math.random() < 0.12;
        this.speedFactor = isTired
            ? (1.16 + Math.random() * 0.14)
            : (0.88 + Math.random() * 0.24);
        this.pitchJitter = 0.94 + Math.random() * 0.12;

        this.el = document.createElement('div');
        this.el.className = `sf-drum sf-align-${this.cfg.align}`;
        this.el.innerHTML = `
            <div class="sf-half sf-half-top sf-static-top"><div class="sf-text"></div></div>
            <div class="sf-half sf-half-bottom sf-static-bottom"><div class="sf-text"></div></div>
            <div class="sf-half sf-half-top sf-flip-top"><div class="sf-text"></div></div>
            <div class="sf-half sf-half-bottom sf-flip-bottom"><div class="sf-text"></div></div>
        `;
        containerEl.appendChild(this.el);

        this.staticTop = this.el.querySelector('.sf-static-top');
        this.staticBottom = this.el.querySelector('.sf-static-bottom');
        this.flipTop = this.el.querySelector('.sf-flip-top');
        this.flipBottom = this.el.querySelector('.sf-flip-bottom');

        this._paintHalf(this.staticTop, '');
        this._paintHalf(this.staticBottom, '');
    }

    _paintHalf(halfEl, value) {
        const isTop = halfEl.classList.contains('sf-half-top');
        const baseCls = isTop ? 'sf-half sf-half-top' : 'sf-half sf-half-bottom';
        const roleCls = halfEl === this.staticTop ? 'sf-static-top'
            : halfEl === this.staticBottom ? 'sf-static-bottom'
            : halfEl === this.flipTop ? 'sf-flip-top' : 'sf-flip-bottom';
        const tone = getFlapTone(value, this.type);
        halfEl.className = `${baseCls} ${roleCls}${tone ? ' ' + tone : ''}`;
        halfEl.firstElementChild.innerHTML = formatFlapHtml(value, this.type);
    }

    _ensureValueInDrum(value) {
        const idx = this.list.indexOf(value);
        if (idx !== -1) return idx;
        const pos = 1 + (hashString(value) % (this.list.length - 1));
        this.list.splice(pos, 0, value);
        if (pos <= this.currentIndex) this.currentIndex++;
        return pos;
    }

    _cancelFrame() {
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    _finishIfIdle() {
        const cb = this.onComplete;
        this.onComplete = null;
        if (cb) cb();
    }

    setTarget(newValue, startDelayMs = 0, onComplete = null) {
        const val = String(newValue || '');
        this.targetValue = val;
        this.onComplete = onComplete;

        if (this.delayTimer) {
            clearTimeout(this.delayTimer);
            this.delayTimer = null;
        }

        if (val === this.currentValue && !this.isFlipping) {
            this._finishIfIdle();
            return;
        }

        const targetIdx = this._ensureValueInDrum(val);
        const size = this.list.length;
        let totalSteps = (targetIdx - this.currentIndex + size) % size;

        if (totalSteps === 0) {
            this.stepQueue = [];
            if (!this.isFlipping) this._finishIfIdle();
            return;
        }

        const steps = [];
        if (totalSteps <= this.cfg.maxSteps) {
            for (let i = 1; i <= totalSteps; i++) {
                steps.push((this.currentIndex + i) % size);
            }
        } else {
            const tailCount = this.cfg.maxSteps;
            const startFrom = (targetIdx - tailCount + size) % size;
            for (let i = 1; i <= tailCount; i++) {
                steps.push((startFrom + i) % size);
            }
        }

        this.stepQueue = steps;

        if (!this.isFlipping) {
            if (startDelayMs > 0) {
                this.delayTimer = setTimeout(() => {
                    this.delayTimer = null;
                    this._runNextStep();
                }, startDelayMs);
            } else {
                this._runNextStep();
            }
        }
    }

    _runNextStep() {
        this._cancelFrame();
        if (this.stepQueue.length === 0) {
            this.isFlipping = false;
            this.flipTop.style.display = 'none';
            this.flipBottom.style.display = 'none';
            this._paintHalf(this.staticTop, this.currentValue);
            this._paintHalf(this.staticBottom, this.currentValue);
            this._finishIfIdle();
            return;
        }

        this.isFlipping = true;
        const nextIdx = this.stepQueue.shift();
        const nextVal = this.list[nextIdx];
        const prevVal = this.currentValue;
        const usePatina = state.patina;
        const duration = usePatina ? Math.round(this.cfg.stepMs * this.speedFactor) : this.cfg.stepMs;
        const halfDur = duration * 0.5;
        // Občasné mechanické „zaváhání“ lamely uprostřed překlopení (Patina)
        const hesitateMs = (usePatina && Math.random() < 0.028) ? (70 + Math.random() * 45) : 0;
        const totalDur = duration + hesitateMs;
        const drumPitch = usePatina ? (this.cfg.pitch * this.pitchJitter) : this.cfg.pitch;

        this._paintHalf(this.staticTop, nextVal);
        this._paintHalf(this.staticBottom, prevVal);
        this._paintHalf(this.flipTop, prevVal);
        this._paintHalf(this.flipBottom, nextVal);

        this.flipTop.style.display = 'block';
        this.flipTop.style.transform = 'rotateX(0deg)';
        this.flipTop.style.filter = 'brightness(1)';

        this.flipBottom.style.display = 'none';
        this.flipBottom.style.transform = 'rotateX(90deg)';
        this.flipBottom.style.filter = 'brightness(1.18)';

        const startTime = performance.now();
        let clickFired = false;

        const tick = (now) => {
            const elapsed = now - startTime;
            if (elapsed < halfDur) {
                const p = elapsed / halfDur;
                const deg = -90 * p;
                const bright = 1 - 0.55 * p;
                this.flipTop.style.transform = `rotateX(${deg.toFixed(1)}deg)`;
                this.flipTop.style.filter = `brightness(${bright.toFixed(2)})`;
                this.rafId = requestAnimationFrame(tick);
            } else if (hesitateMs > 0 && elapsed < halfDur + hesitateMs) {
                // Lamela se na zlomek sekundy zachytí téměř kolmo před pádem
                const wobble = Math.sin((elapsed - halfDur) * 0.09) * 1.4;
                this.flipTop.style.transform = `rotateX(${(-85 + wobble).toFixed(1)}deg)`;
                this.flipTop.style.filter = 'brightness(0.48)';
                this.rafId = requestAnimationFrame(tick);
            } else if (elapsed < totalDur) {
                if (!clickFired) {
                    clickFired = true;
                    this.flipTop.style.display = 'none';
                    this.flipBottom.style.display = 'block';
                    SoundEngine.playFlapClick(drumPitch, false, hesitateMs > 0);
                }
                const p = (elapsed - halfDur - hesitateMs) / halfDur;
                const deg = 90 * (1 - p);
                const bright = 1.22 - 0.22 * p;
                this.flipBottom.style.transform = `rotateX(${deg.toFixed(1)}deg)`;
                this.flipBottom.style.filter = `brightness(${bright.toFixed(2)})`;
                this.rafId = requestAnimationFrame(tick);
            } else {
                this.currentIndex = nextIdx;
                this.currentValue = nextVal;
                this.flipTop.style.display = 'none';
                this.flipBottom.style.display = 'none';
                this._paintHalf(this.staticTop, nextVal);
                this._paintHalf(this.staticBottom, nextVal);
                this._runNextStep();
            }
        };

        this.rafId = requestAnimationFrame(tick);
    }

    // Spustí testovací protočení bubnu o zvolený počet lamel a vrátí se na cílovou hodnotu
    spinTest(extraSteps = 10, startDelayMs = 0, onComplete = null) {
        this.onComplete = onComplete;
        if (this.delayTimer) {
            clearTimeout(this.delayTimer);
            this.delayTimer = null;
        }
        const targetIdx = this._ensureValueInDrum(this.targetValue);
        const size = this.list.length;
        const count = Math.max(4, Math.min(extraSteps, this.cfg.maxSteps));
        const steps = [];
        for (let i = 1; i < count; i++) {
            steps.push((this.currentIndex + i) % size);
        }
        steps.push(targetIdx);
        this.stepQueue = steps;

        if (!this.isFlipping) {
            if (startDelayMs > 0) {
                this.delayTimer = setTimeout(() => {
                    this.delayTimer = null;
                    this._runNextStep();
                }, startDelayMs);
            } else {
                this._runNextStep();
            }
        }
    }
}
