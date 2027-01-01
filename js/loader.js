'use strict';

/* ============================================================================
   9. HLAVNÍ ŘÍZENÍ NAČÍTÁNÍ + AUTOMATICKÉ MAZÁNÍ ODJETÝCH VLAKŮ
   ============================================================================ */
// Přizpůsobí šířku a velikost písma cedule počtu znaků i skutečně dostupnému prostoru (bez ořezu "...")
function syncStationSignSize(rawName) {
    const signEl = document.getElementById('szStationSign');
    const textEl = document.getElementById('szStationSignText');
    const stripEl = document.getElementById('sceneTopStrip');
    if (!signEl || !textEl) return;
    const label = String(rawName || '').trim() || 'Chomutov';
    textEl.textContent = label;
    const len = Array.from(label).length;
    let scale = len > 18 ? Math.max(0.62, 1 - (len - 18) * 0.020) : 1;
    signEl.style.setProperty('--sign-scale', scale.toFixed(3));

    // Dynamická korekce podle reálné šířky okna, aby se dlouhé názvy nikdy neořízly trojtečkou
    if (stripEl) {
        const stripW = stripEl.clientWidth;
        if (stripW > 0) {
            const isThreeCol = window.innerWidth >= 721;
            let availW = stripW - 12;
            if (isThreeCol) {
                const clockEl = document.getElementById('clockAssembly');
                const clockW = clockEl ? Math.max(clockEl.offsetWidth, 100) : 150;
                availW = Math.max(160, stripW - 2 * (clockW + 24));
            }
            const neededW = textEl.scrollWidth;
            if (neededW > availW && neededW > 0) {
                scale = Math.max(0.46, scale * ((availW - 4) / neededW));
                signEl.style.setProperty('--sign-scale', scale.toFixed(3));
            }
        }
    }
}

function openStationSignSearch() {
    const signEl = document.getElementById('szStationSign');
    const input = document.getElementById('stationSignInput');
    if (!signEl || !input || signEl.classList.contains('is-editing')) return;
    signEl.classList.add('is-editing');
    input.value = state.stationQuery || '';
    syncStationSignSize(input.value || input.placeholder);
    input.focus();
    input.select();
}

function closeStationSignSearch(restore = true) {
    const signEl = document.getElementById('szStationSign');
    const box = document.getElementById('stationSignSuggestions');
    if (box) box.classList.remove('open');
    if (!signEl) return;
    signEl.classList.remove('is-editing');
    if (restore) syncStationSignSize(state.stationQuery);
}

function setStatusUI(pillType, pillText, stationTitle, diagMsg, isError = false) {
    const pill = document.getElementById('statusPill');
    if (pill) pill.className = `status-pill ${pillType}`;
    const pillTextEl = document.getElementById('statusPillText');
    if (pillTextEl) pillTextEl.textContent = pillText;
    const warning = document.getElementById('dataWarning');
    if (warning) {
        if (pillType === 'stale' || (pillType === 'loading' && state.liveBoardStale)) {
            warning.textContent = `Živá data nejsou aktuální. Poslední aktualizace: ${new Date(state.liveBoardMeta.updatedAt).toLocaleString('cs-CZ')}.`;
            warning.hidden = false;
        } else if (pillType === 'error') {
            warning.textContent = 'Živá data nejsou dostupná. Pro tuto stanici nejsou uložené spoje.';
            warning.hidden = false;
        } else {
            warning.hidden = true;
        }
    }
    if (stationTitle) {
        const signEl = document.getElementById('szStationSign');
        if (!signEl || !signEl.classList.contains('is-editing')) {
            syncStationSignSize(stationTitle);
        }
    }
    const diag = document.getElementById('diagLine');
    if (diag && diagMsg) {
        diag.textContent = diagMsg;
        diag.classList.toggle('is-error', isError);
    }
}

function isLiveBoardForStation(key, query, mode) {
    const meta = state.liveBoardMeta;
    if (!meta || meta.mode !== mode) return false;
    if (key) return meta.szKey === String(key);
    return stationMatchKey(meta.stationName) === stationMatchKey(query);
}

function clearLiveBoard() {
    state.departuresQueue = [];
    state.liveBoardMeta = null;
    state.liveBoardStale = false;
    renderQueueToBoard(getEffectiveQueue());
    document.getElementById('lastUpdatedText').textContent = 'Živá data pro tuto stanici zatím nejsou k dispozici.';
}

function restoreCachedLiveBoard(key, mode) {
    try {
        const raw = localStorage.getItem(LIVE_BOARD_CACHE_KEY);
        if (!raw) return false;
        const cached = JSON.parse(raw);
        if (!cached
            || cached.szKey !== String(key)
            || cached.mode !== mode
            || !Number.isFinite(cached.updatedAt)
            || cached.updatedAt > Date.now()
            || Date.now() - cached.updatedAt > LIVE_BOARD_CACHE_MAX_AGE_MS
            || !Array.isArray(cached.departures)) {
            return false;
        }

        state.departuresQueue = cached.departures.filter(item =>
            item && Number.isFinite(item.depTs) && item.depTs >= Date.now() - 15000
        );
        state.liveBoardMeta = {
            szKey: String(key),
            mode,
            stationName: String(cached.stationName || state.stationQuery),
            updatedAt: cached.updatedAt
        };
        state.liveBoardStale = true;
        renderQueueToBoard(getEffectiveQueue());
        markStale(cached.updatedAt);
        setStatusUI('stale', 'Živá data nedostupná • Zastaralá', state.liveBoardMeta.stationName,
            'Zobrazuji uložená data, ověřuji dostupnost živých dat.', true);
        return true;
    } catch {
        return false;
    }
}

function cacheLiveBoard(key, mode, stationName, departures, updatedAt) {
    state.liveBoardMeta = {
        szKey: String(key),
        mode,
        stationName,
        updatedAt
    };
    try {
        localStorage.setItem(LIVE_BOARD_CACHE_KEY, JSON.stringify({
            ...state.liveBoardMeta,
            departures
        }));
    } catch {}
}

function markStale(updatedAt) {
    state.countdown = REFRESH_INTERVAL_SEC;
    document.getElementById('countdownText').textContent = String(state.countdown);
    document.getElementById('lastUpdatedText').textContent =
        `Poslední živá data: ${new Date(updatedAt).toLocaleString('cs-CZ')} (zastaralá)`;
}

// Odpočet se počítá z časové značky (odolné vůči pozastaveným časovačům);
// po chybách se interval exponenciálně prodlužuje (max. 10 min).
function scheduleNextRefresh() {
    const sec = Math.min(REFRESH_INTERVAL_SEC * 2 ** Math.min(state.failStreak, 4), 600);
    state.nextRefreshAt = Date.now() + sec * 1000;
    state.countdown = sec;
    const el = document.getElementById('countdownText');
    if (el) el.textContent = String(sec);
}

async function loadDepartures(isBackground = false) {
    if (state.activeController) {
        state.activeController.abort();
    }
    const ctrl = new AbortController();
    state.activeController = ctrl;
    const signal = ctrl.signal;

    const query = state.stationQuery.trim() || 'Chomutov';

    if (state.source === 'demo') {
        state.liveBoardMeta = null;
        state.liveBoardStale = false;
        state.departuresQueue = buildDemoDepartures();
        renderQueueToBoard(getEffectiveQueue());
        setStatusUI('demo', 'Ukázka • Chomutov', 'Chomutov', 'Zobrazena dynamická ukázka podle chomutovské fotografie.');
        markUpdated();
        return;
    }

    let key = state.szKey;
    const mode = state.boardMode;
    if (!isLiveBoardForStation(key, query, mode)) {
        clearLiveBoard();
    }

    if (!isBackground) {
        setStatusUI('loading', 'Načítám...', query, `Načítám odjezdy pro stanici "${query}"...`);
    }

    try {
        const activeProxy = getActiveProxyUrl();
        if (!activeProxy) {
            throw new Error('Nastavte adresu své CORS proxy v Pokročilém nastavení nebo v DEFAULT_PROXY_URL.');
        }

        // Získá Key z paměti nebo přes proxy (?search=...)
        if (!key) {
            const cached = findRememberedSzStation(query);
            if (cached) {
                key = cached.key;
                state.szKey = key;
            } else {
                const found = await searchSzStationViaProxy(query, signal);
                if (found.length === 0) {
                    throw new Error(`Stanice "${query}" nebyla na Správě železnic nalezena.`);
                }
                const best = pickBestSzMatch(query, found);
                if (best) {
                    rememberSzStation(best.name, best.key);
                    key = best.key;
                    state.szKey = key;
                }
            }
        }

        if (!key) {
            throw new Error(`Pro stanici "${query}" se nepodařilo zjistit kód SŽ (Key).`);
        }

        if (!isLiveBoardForStation(key, query, mode)) {
            if (!restoreCachedLiveBoard(key, mode)) clearLiveBoard();
        }

        const result = await fetchFromSZ(key, signal);
        if (signal.aborted) return;

        rememberSzStation(result.stationName, state.szKey);
        state.stationQuery = result.stationName;
        syncStationSignSize(result.stationName);
        saveSettings();

        const cutoff = Date.now() - 15000;
        const liveList = result.departures.filter(d => d.depTs >= cutoff);
        HisRailwayAnnouncer.evaluateBoardTriggers(liveList, state.boardMode === 'arr', isBackground);
        state.departuresQueue = liveList;
        state.liveBoardStale = false;
        renderQueueToBoard(getEffectiveQueue());

        const diagText = `${result.sourceBadge} • Načteno ${state.departuresQueue.length} nejbližších vlakových odjezdů.`;
        setStatusUI('live', result.sourceBadge, result.stationName, diagText, false);
        cacheLiveBoard(key, mode, result.stationName, liveList, Date.now());
        markUpdated();
    } catch (err) {
        if (err.name === 'AbortError') return;
        state.failStreak++;
        scheduleNextRefresh();
        if (!isLiveBoardForStation(key, query, mode) && key) {
            restoreCachedLiveBoard(key, mode);
        }
        if (isLiveBoardForStation(key, query, mode)) {
            const meta = state.liveBoardMeta;
            state.liveBoardStale = true;
            setStatusUI(
                'stale',
                'Živá data nedostupná • Zastaralá',
                meta.stationName,
                `Zobrazuji poslední známá data z ${new Date(meta.updatedAt).toLocaleString('cs-CZ')}. Chyba zdroje: ${err.message}`,
                true
            );
            markStale(meta.updatedAt);
        } else {
            clearLiveBoard();
            setStatusUI(
                'error',
                'Živá data nedostupná',
                query,
                `Pro stanici „${query}“ nejsou k dispozici uložené živé spoje. Chyba zdroje: ${err.message}`,
                true
            );
        }
    }
}

function markUpdated() {
    state.failStreak = 0;
    scheduleNextRefresh();
    const now = new Date();
    document.getElementById('lastUpdatedText').textContent =
        `Poslední aktualizace: ${now.toLocaleTimeString('cs-CZ')}`;
}

// Každosekundová kontrola skutečně odjetých vlaků (plánovaný čas + zpoždění + 15 s)
function pruneDepartedTrains() {
    if (state.departuresQueue.length === 0) return;
    const cutoff = Date.now() - 15000;
    const beforeLen = state.departuresQueue.length;
    const filtered = state.departuresQueue.filter(item => item.depTs >= cutoff);
    if (filtered.length !== beforeLen) {
        state.departuresQueue = filtered;
        renderQueueToBoard(getEffectiveQueue());
    }
}

// build-info.json vzniká při nasazení na GitHub Pages (Jekyll doplní čas sestavení); lokálně soubor není platný JSON
async function showDeployedAt() {
    const el = document.getElementById('appDeployText') || document.getElementById('appBuildText');
    if (!el) return;
    let iso = '';
    try {
        const res = await fetch('build-info.json', { cache: 'no-store' });
        if (res.ok) iso = (await res.json()).deployedAt;
    } catch {}
    el.textContent = iso ? formatDeployedAt(iso) : 'Verze aplikace: lokální (bez data nasazení)';
}
