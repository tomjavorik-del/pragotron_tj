'use strict';

/* ============================================================================
   6. INICIALIZACE JEDNOTNÉHO DOMU TABULE (10 ŘÁDKŮ × 7 NEZÁVISLÝCH BUBNŮ)
   ============================================================================ */
function initBoardDOM() {
    const container = document.getElementById('boardRows');
    container.innerHTML = '';
    state.drums = [];

    for (let i = 0; i < ROW_COUNT; i++) {
        const rowEl = document.createElement('div');
        rowEl.className = 'board-row';

        const slotDest = createSlot('slot-dest', 'Cílová stanice');
        const drumDest = new SplitFlapDrum(slotDest, 'dest');

        const slotVia = createSlot('slot-via', 'Směr jízdy');
        const drumVia = new SplitFlapDrum(slotVia, 'via');

        const slotType = createSlot('slot-type', 'Druh');
        const drumType = new SplitFlapDrum(slotType, 'type');

        const slotTime = createSlot('slot-time', 'Odjezd');
        const timePair = document.createElement('div');
        timePair.className = 'time-pair';
        const drumHour = new SplitFlapDrum(timePair, 'hour');
        const drumMin = new SplitFlapDrum(timePair, 'minute');
        slotTime.appendChild(timePair);

        const slotDelay = createSlot('slot-delay', 'Zpožd.');
        const drumDelay = new SplitFlapDrum(slotDelay, 'delay');

        const slotPlat = createSlot('slot-platform', 'Nást.');
        const drumPlat = new SplitFlapDrum(slotPlat, 'platform');

        rowEl.append(slotDest, slotVia, slotType, slotTime, slotDelay, slotPlat);
        rowEl.addEventListener('click', () => {
            const item = getEffectiveQueue()[i];
            if (item) openTrainModal(item);
        });
        container.appendChild(rowEl);

        state.drums.push({
            rowEl,
            dest: drumDest,
            via: drumVia,
            type: drumType,
            hour: drumHour,
            minute: drumMin,
            delay: drumDelay,
            platform: drumPlat
        });
    }
}

function createSlot(cls, mobileLabel) {
    const div = document.createElement('div');
    div.className = `cell-slot ${cls}`;
    const lbl = document.createElement('div');
    lbl.className = 'mobile-slot-label';
    lbl.textContent = mobileLabel;
    div.appendChild(lbl);
    return div;
}

let boardSeqToken = 0;

// Skutečné řádkové přestavování Pragotron: další řádek se spustí až po doklapání předchozího
// Textový přehled tabule pro čtečky obrazovky (bubny samy o sobě nejsou čitelné).
function buildBoardSummary(queue, mode) {
    const arr = mode === 'arr';
    const rows = (queue || []).filter(Boolean).map(i => {
        const parts = [`${i.type || 'vlak'} ${i.hour}:${i.minute} ${arr ? 'ze směru' : 'do'} ${i.dest}`];
        if (i.delay) parts.push(`zpoždění ${i.delay}`);
        if (i.platform) parts.push(`nástupiště ${i.platform}`);
        return parts.join(', ');
    });
    const label = arr ? 'Příjezdy' : 'Odjezdy';
    return rows.length ? `${label}: ${rows.join('; ')}.` : `${label}: žádné spoje.`;
}

function renderQueueToBoard(queue) {
    const token = ++boardSeqToken;
    const summaryEl = document.getElementById('boardSummary');
    if (summaryEl) summaryEl.textContent = buildBoardSummary(queue, state.boardMode);
    const cols = ['dest', 'via', 'type', 'hour', 'minute', 'delay', 'platform'];

    const runRow = (rowIdx) => {
        if (token !== boardSeqToken || rowIdx >= ROW_COUNT) return;
        const item = queue[rowIdx] || null;
        const rowDrums = state.drums[rowIdx];
        if (rowDrums.rowEl) {
            rowDrums.rowEl.classList.toggle('has-train', Boolean(item));
            rowDrums.rowEl.title = item ? 'Klikněte pro detail spoje' : '';
        }

        let remaining = cols.length;
        let anyChanged = false;
        const onDrumDone = () => {
            if (token !== boardSeqToken) return;
            remaining--;
            if (remaining === 0) {
                // Krátká reléová pauza mezi přepnutím na další řádek (pokud se řádek měnil)
                const pauseMs = anyChanged ? 75 : 0;
                if (pauseMs > 0) {
                    setTimeout(() => runRow(rowIdx + 1), pauseMs);
                } else {
                    runRow(rowIdx + 1);
                }
            }
        };

        cols.forEach((col, c) => {
            const nextVal = item ? String(item[col] || '') : '';
            if (nextVal !== rowDrums[col].currentValue || rowDrums[col].isFlipping) {
                anyChanged = true;
            }
            rowDrums[col].setTarget(nextVal, c * 14, onDrumDone);
        });
    };

    runRow(0);
}

function runBoardTestWave() {
    const btn = document.getElementById('btnTestBoard');
    if (btn) btn.classList.add('btn-active');

    const token = ++boardSeqToken;
    const cols = ['dest', 'via', 'type', 'hour', 'minute', 'delay', 'platform'];
    const stepCounts = { dest: 8, via: 8, type: 6, hour: 8, minute: 10, delay: 6, platform: 6 };

    const runRow = (rowIdx) => {
        if (token !== boardSeqToken || rowIdx >= ROW_COUNT) {
            if (token === boardSeqToken && btn) btn.classList.remove('btn-active');
            return;
        }
        const rowDrums = state.drums[rowIdx];
        let remaining = cols.length;
        const onDrumDone = () => {
            if (token !== boardSeqToken) return;
            remaining--;
            if (remaining === 0) {
                setTimeout(() => runRow(rowIdx + 1), 65);
            }
        };

        cols.forEach((col, c) => {
            rowDrums[col].spinTest(stepCounts[col], c * 16, onDrumDone);
        });
    };

    runRow(0);
}

/* ============================================================================
   6B. FÁZE 4: SYSTÉM HLÁŠENÍ HIS (STYL VÁCLAVA KNOPA)
   ============================================================================ */
function getEffectiveQueue() {
    if (state.customRow) {
        return [state.customRow, ...state.departuresQueue];
    }
    return state.departuresQueue;
}
