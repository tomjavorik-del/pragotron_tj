'use strict';

/* ============================================================================
   7. ULOŽENÍ STAVU A PAMĚŤ STANIC SŽ (localStorage)
   ============================================================================ */
function loadSettings() {
    try {
        const rawCurrent = localStorage.getItem(STORAGE_KEY);
        let raw = rawCurrent;
        if (!raw) {
            for (const k of LEGACY_STORAGE_KEYS) {
                const candidate = localStorage.getItem(k);
                if (candidate) { raw = candidate; break; }
            }
        }
        if (raw) {
            const saved = JSON.parse(raw);
            if (saved.source === 'demo' || saved.source === 'sz') state.source = saved.source; else state.source = 'sz';
            if (saved.boardMode === 'arr' || saved.boardMode === 'dep') state.boardMode = saved.boardMode;
            if (saved.stationQuery) state.stationQuery = saved.stationQuery;
            if (typeof saved.szKey === 'string') state.szKey = saved.szKey;
            if (typeof saved.customProxy === 'string' && sanitizeProxyUrl(saved.customProxy)) {
                state.customProxy = sanitizeProxyUrl(saved.customProxy);
            } else {
                state.customProxy = DEFAULT_PROXY_URL;
            }
            if (typeof saved.wallTheme === 'boolean') state.wallTheme = saved.wallTheme;
            if (typeof saved.patina === 'boolean') state.patina = saved.patina;
            if (typeof saved.nightMode === 'boolean') state.nightMode = saved.nightMode;
            if (saved.clockStyle === 'analog' || saved.clockStyle === 'flip') state.clockStyle = saved.clockStyle;
            if (rawCurrent) {
                if (typeof saved.gongEnabled === 'boolean') state.gongEnabled = saved.gongEnabled;
                if (typeof saved.voiceEnabled === 'boolean') state.voiceEnabled = saved.voiceEnabled;
                if (typeof saved.hisPaEffect === 'boolean') state.hisPaEffect = saved.hisPaEffect;
                if (typeof saved.hisAutoPhases === 'boolean') state.hisAutoPhases = saved.hisAutoPhases;
                if (typeof saved.hisForeignNative === 'boolean') state.hisForeignNative = saved.hisForeignNative;
                if (saved.hisDensity === 'compact' || saved.hisDensity === 'full') state.hisDensity = saved.hisDensity;
                if (typeof saved.soundEnabled === 'boolean') {
                    state.soundEnabled = saved.soundEnabled;
                }
            } else {
                state.gongEnabled = true;
                state.voiceEnabled = true;
                state.hisPaEffect = true;
                state.hisAutoPhases = true;
                state.hisForeignNative = true;
                state.hisDensity = 'full';
                state.soundEnabled = true;
            }
        } else {
            state.customProxy = DEFAULT_PROXY_URL;
        }
    } catch {
        state.customProxy = DEFAULT_PROXY_URL;
    }

    try {
        const rawMem = localStorage.getItem(SZ_MEMORY_KEY);
        if (rawMem) {
            const parsed = JSON.parse(rawMem);
            if (Array.isArray(parsed)) state.szMemory = parsed;
        }
    } catch {}

    if (!state.szMemory.some(s => s.key === '1622')) {
        state.szMemory.unshift({ name: 'Chomutov', key: '1622', matchKey: stationMatchKey('Chomutov') });
    }
}

function saveSettings() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            source: state.source,
            boardMode: state.boardMode,
            stationQuery: state.stationQuery,
            szKey: state.szKey,
            customProxy: state.customProxy,
            wallTheme: state.wallTheme,
            patina: state.patina,
            nightMode: state.nightMode,
            clockStyle: state.clockStyle,
            gongEnabled: state.gongEnabled,
            voiceEnabled: state.voiceEnabled,
            hisPaEffect: state.hisPaEffect,
            hisAutoPhases: state.hisAutoPhases,
            hisForeignNative: state.hisForeignNative,
            hisDensity: state.hisDensity,
            soundEnabled: state.soundEnabled
        }));
    } catch {}
}

function rememberSzStation(name, key) {
    const clean = cleanHeaderStationName(name);
    if (!clean || !key || /^Stanice SŽ/i.test(clean)) return;
    const rec = { name: clean, key: String(key), matchKey: stationMatchKey(clean) };
    const idx = state.szMemory.findIndex(s => s.key === rec.key);
    if (idx >= 0) state.szMemory[idx] = rec;
    else state.szMemory.push(rec);

    try {
        localStorage.setItem(SZ_MEMORY_KEY, JSON.stringify(state.szMemory));
    } catch {}
    renderQuickChips();
}

function findRememberedSzStation(query) {
    if (!query) return null;
    const qKey = stationMatchKey(query);
    const qNorm = stripDiacritics(query).trim();
    // Pouze přesná shoda, aby uložená podstanice (např. Praha-Bubny) neunesla dotaz "Praha"
    return state.szMemory.find(s => s.matchKey === qKey || stripDiacritics(s.name) === qNorm)
        || null;
}
