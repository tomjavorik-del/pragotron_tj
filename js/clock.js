'use strict';

/* ============================================================================
   5. ANALOGOVÉ HODINY PRAGOTRON (BEZ SEKUNDOVÉ RUČIČKY)
   ============================================================================ */
function initClockTicks() {
    const g = document.getElementById('clockTicks');
    if (!g) return;
    let svg = '';
    for (let i = 0; i < 60; i++) {
        const angle = i * 6;
        const isMajor = i % 5 === 0;
        const y1 = isMajor ? 5.5 : 6.5;
        const y2 = isMajor ? 15.5 : 11.5;
        const w = isMajor ? 2.4 : 1.1;
        svg += `<line x1="50" y1="${y1}" x2="50" y2="${y2}" stroke="#141619" stroke-width="${w}" transform="rotate(${angle} 50 50)" />`;
    }
    g.innerHTML = svg;
}

let lastClockMinute = -1;
let clockImpulseRaf = null;

function setClockHands(hourDeg, minDeg) {
    const hourEl = document.getElementById('hourHand');
    const minEl = document.getElementById('minuteHand');
    if (hourEl) hourEl.setAttribute('transform', `rotate(${hourDeg.toFixed(2)} 50 50)`);
    if (minEl) minEl.setAttribute('transform', `rotate(${minDeg.toFixed(2)} 50 50)`);
}

function animateMinuteImpulse(fromHourDeg, toHourDeg, fromMinDeg, toMinDeg) {
    if (clockImpulseRaf) cancelAnimationFrame(clockImpulseRaf);
    const dur = 260;
    const start = performance.now();
    const minDelta = ((toMinDeg - fromMinDeg + 540) % 360) - 180;
    const hourDelta = ((toHourDeg - fromHourDeg + 540) % 360) - 180;
    const overshoot = state.patina ? 1.85 : 1.35;

    SoundEngine.playClockImpulse();

    const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        let curMinDeg;
        if (p < 0.42) {
            // Rychlý mechanický skok vpřed s lehkým přesahem
            const t = p / 0.42;
            const ease = 1 - Math.pow(1 - t, 3);
            curMinDeg = fromMinDeg + (minDelta + overshoot) * ease;
        } else if (p < 0.74) {
            // První zpětný dokmit
            const t = (p - 0.42) / 0.32;
            curMinDeg = toMinDeg + overshoot * (1 - t) - (overshoot * 0.28) * t;
        } else {
            // Dosednutí na přesnou minutovou rysku
            const t = (p - 0.74) / 0.26;
            curMinDeg = toMinDeg - (overshoot * 0.28) * (1 - t);
        }
        const curHourDeg = fromHourDeg + hourDelta * Math.min(1, p * 1.4);
        setClockHands(curHourDeg, curMinDeg);

        if (p < 1) {
            clockImpulseRaf = requestAnimationFrame(step);
        } else {
            clockImpulseRaf = null;
            setClockHands(toHourDeg, toMinDeg);
        }
    };
    clockImpulseRaf = requestAnimationFrame(step);
}

function initFlipClock() {
    const hSlot = document.getElementById('flipClockHourSlot');
    const mSlot = document.getElementById('flipClockMinSlot');
    if (!hSlot || !mSlot) return;
    hSlot.innerHTML = '';
    mSlot.innerHTML = '';
    state.flipClockDrums = {
        hour: new SplitFlapDrum(hSlot, 'hour'),
        minute: new SplitFlapDrum(mSlot, 'minute')
    };
}

function updateFlipClock(h24, m, instant = false) {
    if (!state.flipClockDrums) return;
    const hh = String(h24).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    if (instant) {
        const setNow = (drum, val) => {
            const idx = drum._ensureValueInDrum(val);
            drum.currentIndex = idx;
            drum.currentValue = val;
            drum.targetValue = val;
            drum._paintHalf(drum.staticTop, val);
            drum._paintHalf(drum.staticBottom, val);
        };
        setNow(state.flipClockDrums.hour, hh);
        setNow(state.flipClockDrums.minute, mm);
    } else {
        state.flipClockDrums.hour.setTarget(hh, 0);
        state.flipClockDrums.minute.setTarget(mm, 0);
    }
}

function updateClock() {
    const now = new Date();
    const h24 = now.getHours();
    const h = h24 % 12;
    const m = now.getMinutes();
    const targetHourDeg = (h * 30) + (m * 0.5);
    const targetMinDeg = m * 6;

    if (lastClockMinute === -1) {
        lastClockMinute = m;
        setClockHands(targetHourDeg, targetMinDeg);
        updateFlipClock(h24, m, true);
        return;
    }

    if (m !== lastClockMinute) {
        const prevM = lastClockMinute;
        const prevH = (m === 0 && prevM === 59) ? ((h + 11) % 12) : h;
        const fromHourDeg = (prevH * 30) + (prevM * 0.5);
        const fromMinDeg = prevM * 6;
        lastClockMinute = m;
        animateMinuteImpulse(fromHourDeg, targetHourDeg, fromMinDeg, targetMinDeg);
        updateFlipClock(h24, m, false);
    }
}
