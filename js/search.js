'use strict';

/* ============================================================================
   10. CHYTRÉ VYHLEDÁVÁNÍ, NAŠEPTÁVAČ A RYCHLÝ VÝBĚR
   ============================================================================ */
let suggestSeqToken = 0;
let suggestController = null;

async function showSuggestions(query) {
    const box = document.getElementById('stationSignSuggestions');
    const trimmed = query.trim();
    if (suggestController) {
        suggestController.abort();
        suggestController = null;
    }
    const reqToken = ++suggestSeqToken;

    if (trimmed.length < 2 || extractSzKeyFromInput(trimmed)) {
        box.classList.remove('open');
        return;
    }

    const qNorm = stripDiacritics(trimmed);
    const items = [];

    // 1) Nejprve uložené stanice z paměti SŽ
    state.szMemory
        .filter(s => stripDiacritics(s.name).includes(qNorm))
        .slice(0, 5)
        .forEach(s => items.push({ name: s.name, szKey: s.key, badge: `SŽ #${s.key}`, isSz: true }));

    // 2) Živé vyhledání stanic SŽ přes proxy (?search=...) s ochranou proti souběhu
    if (getActiveProxyUrl()) {
        const ctrl = new AbortController();
        suggestController = ctrl;
        try {
            const szFound = await searchSzStationViaProxy(trimmed, ctrl.signal);
            if (reqToken !== suggestSeqToken) return;
            for (const s of szFound.slice(0, 10)) {
                if (!items.some(it => it.szKey === s.key || stationMatchKey(it.name) === s.matchKey)) {
                    items.push({ name: s.name, szKey: s.key, badge: `SŽ #${s.key}`, isSz: true });
                }
            }
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        } finally {
            if (suggestController === ctrl) suggestController = null;
        }
    }
    if (reqToken !== suggestSeqToken) return;

    // Upřednostnit přesnou shodu a "hlavní nádraží" na začátku seznamu
    items.sort((a, b) => {
        const na = stripDiacritics(a.name), nb = stripDiacritics(b.name);
        const rank = (n) => {
            if (n === qNorm) return 0;
            if (n === `${qNorm} hlavni nadrazi`) return 1;
            if (n.includes('hlavni nadrazi') && n.startsWith(qNorm)) return 2;
            if (n.startsWith(qNorm)) return 3;
            return 4;
        };
        return rank(na) - rank(nb) || a.name.length - b.name.length;
    });

    if (items.length === 0) {
        box.classList.remove('open');
        return;
    }

    box.innerHTML = items.map((it, idx) => `
        <button type="button" class="suggestion-item" data-idx="${idx}">
            <span>${escapeHtml(it.name)}</span>
            <span class="suggestion-badge ${it.isSz ? 'is-sz' : ''}">${escapeHtml(it.badge)}</span>
        </button>
    `).join('');

    box.querySelectorAll('.suggestion-item').forEach((btn, idx) => {
        const pick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const picked = items[idx];
            closeStationSignSearch(false);
            selectStation(picked.name, picked.szKey);
        };
        btn.addEventListener('mousedown', pick);
        btn.addEventListener('click', pick);
    });

    box.classList.add('open');
}

function selectStation(name, szKey = '') {
    const remembered = !szKey ? findRememberedSzStation(name) : null;
    state.stationQuery = name;
    state.szKey = szKey || (remembered ? remembered.key : '');
    closeStationSignSearch(false);
    syncStationSignSize(name);
    if (state.source === 'demo') {
        state.source = 'sz';
        document.getElementById('sourceSelect').value = 'sz';
    }
    HisRailwayAnnouncer.resetSession();
    highlightActiveChip(name, state.szKey);
    saveSettings();
    loadDepartures(false);
}

function handleSmartSearchSubmit() {
    const input = document.getElementById('stationSignInput');
    const raw = (input ? input.value : '').trim();
    closeStationSignSearch(false);
    if (!raw) {
        syncStationSignSize(state.stationQuery);
        return;
    }

    const extractedKey = extractSzKeyFromInput(raw);
    if (extractedKey) {
        state.szKey = extractedKey;
        const existing = state.szMemory.find(s => s.key === extractedKey);
        state.stationQuery = existing ? existing.name : `Stanice SŽ #${extractedKey}`;
        if (state.source === 'demo') {
            state.source = 'sz';
            document.getElementById('sourceSelect').value = 'sz';
        }
        highlightActiveChip(state.stationQuery, extractedKey);
        saveSettings();
        loadDepartures(false);
        return;
    }

    selectStation(raw, '');
}

function renderQuickChips() {
    const container = document.getElementById('quickStations');
    if (!container) return;

    state.szMemory.forEach(st => {
        const existing = Array.from(container.querySelectorAll('.chip')).find(c =>
            stationMatchKey(c.getAttribute('data-name')) === st.matchKey || c.getAttribute('data-sz') === st.key
        );
        if (existing) {
            existing.setAttribute('data-sz', st.key);
        } else {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'chip';
            btn.setAttribute('data-name', st.name);
            btn.setAttribute('data-sz', st.key);
            btn.textContent = st.name;
            container.appendChild(btn);
            bindChip(btn);
        }
    });
    highlightActiveChip(state.stationQuery, state.szKey);
}

function bindChip(chip) {
    if (chip.dataset.bound === '1') return;
    chip.dataset.bound = '1';
    chip.addEventListener('click', () => {
        selectStation(chip.getAttribute('data-name'), chip.getAttribute('data-sz') || '');
    });
}

function highlightActiveChip(name, szKey) {
    const mk = stationMatchKey(name);
    document.querySelectorAll('.chip').forEach(c => {
        const match = (szKey && c.getAttribute('data-sz') === szKey) || stationMatchKey(c.getAttribute('data-name')) === mk;
        c.classList.toggle('active', match);
    });
}
