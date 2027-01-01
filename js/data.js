'use strict';

/* ============================================================================
   8. DATOVÁ VRSTVA: SPRÁVA ŽELEZNIC A UKÁZKA
   ============================================================================ */
async function fetchWithSignal(url, timeoutMs, signal, asJson = true, fetchOpts = {}) {
    const localCtrl = new AbortController();
    const onAbort = () => localCtrl.abort();
    if (signal) {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        signal.addEventListener('abort', onAbort, { once: true });
    }
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        localCtrl.abort();
    }, timeoutMs);
    try {
        const res = await fetch(url, { ...fetchOpts, signal: localCtrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return asJson ? await res.json() : await res.text();
    } catch (err) {
        if (timedOut) throw new Error(`Časový limit ${Math.ceil(timeoutMs / 1000)} s vypršel.`);
        throw err;
    } finally {
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onAbort);
    }
}

// Stáhne cílovou URL přes aktivní proxy a při selhání přes záložní proxy.
// Přerušení uživatelem (AbortError) se nezkouší znovu.
async function fetchViaProxies(targetUrl, timeoutMs, signal, fetchOpts = {}) {
    const primary = getActiveProxyUrl();
    const bases = [primary, ...FALLBACK_PROXY_URLS.map(sanitizeProxyUrl)].filter((b, i, arr) => b && arr.indexOf(b) === i);
    if (bases.length === 0) throw new Error('Není nastavena CORS proxy.');
    let lastErr;
    for (const base of bases) {
        const sep = base.includes('?') ? '' : '?url=';
        try {
            const html = await fetchWithSignal(`${base}${sep}${encodeURIComponent(targetUrl)}`, timeoutMs, signal, false, fetchOpts);
            // Prázdná tabule (bez spojů) nemá tabulku, proto stačí, že jde o HTML stránku.
            if (!/<(html|body|table|form)\b/i.test(html)) throw new Error('Proxy vrátila neplatnou odpověď.');
            return html;
        } catch (err) {
            if (err && err.name === 'AbortError') throw err;
            lastErr = err;
        }
    }
    throw lastErr;
}

let pendingDictsPromise = null;

function updateDictBadgeUI() {
    const badge = document.getElementById('hisDictBadge');
    const dbg = document.getElementById('linkWorkerDebug');
    if (dbg) dbg.href = getProxyDebugUrl() || '#';
    if (!badge) return;
    const st = HisRailwayAnnouncer.getDictionaryStats();
    if (st.fromWorker) {
        const ver = st.workerVersion ? ` (${st.workerVersion})` : '';
        badge.textContent = st.pairs > 0
            ? `Worker OK${ver}: ${st.stations} stanic • ${st.pairs} párů • ${st.carriers} dopravců`
            : `Worker OK${ver}: ${st.stations} stanic • ${st.carriers} dopravců`;
    } else {
        const errDetail = st.lastError
            || (st.errors && (st.errors.stations || st.errors.carriers))
            || '';
        badge.textContent = errDetail
            ? `Záložní slovník (${st.carriers} dop.): ${errDetail.slice(0, 48)}`
            : `Záložní slovník: ${st.carriers} dopravců`;
    }
}

// Načtení živých číselníků stanic (stanice.csv) a dopravců (dopravci.csv) z Cloudflare Workeru
// Obchází starou HTTP cache prohlížeče (cache: 'no-store') a při prázdné odpovědi automaticky zkusí &refresh=1
function loadHisDictionariesFromWorker(signal, forceRefresh = false) {
    if (!forceRefresh && pendingDictsPromise) return pendingDictsPromise;

    const run = (async () => {
        if (!forceRefresh) {
            try {
                const cachedRaw = localStorage.getItem(HIS_DICTS_CACHE_KEY);
                if (cachedRaw) {
                    const cached = JSON.parse(cachedRaw);
                    if (cached && cached.data && Array.isArray(cached.data.stations) && cached.data.stations.length >= 100 && (Date.now() - cached.ts) < 24 * 3600 * 1000) {
                        HisRailwayAnnouncer.applyExternalDictionaries(cached.data);
                        updateDictBadgeUI();
                        return cached.data;
                    }
                }
            } catch {}
        }

        const dictUrl = getProxyDictionariesUrl(forceRefresh);
        if (!dictUrl) {
            HisRailwayAnnouncer.setDictionaryError('chybí adresa CORS proxy');
            updateDictBadgeUI();
            return null;
        }

        try {
            let data = await fetchWithSignal(dictUrl, 15000, signal, true, { cache: 'no-store' });
            // Pokud Worker (např. starší Edge cache) vrátil 0 stanic, zkusíme jednou vynutit &refresh=1
            if (!forceRefresh && data && (!Array.isArray(data.stations) || data.stations.length < 100)) {
                const retryUrl = getProxyDictionariesUrl(true);
                if (retryUrl && retryUrl !== dictUrl) {
                    try {
                        data = await fetchWithSignal(retryUrl, 15000, signal, true, { cache: 'no-store' });
                    } catch {}
                }
            }

            if (data && (Array.isArray(data.stations) || data.carriers)) {
                HisRailwayAnnouncer.applyExternalDictionaries(data);
                if (Array.isArray(data.stations) && data.stations.length >= 100) {
                    try {
                        localStorage.setItem(HIS_DICTS_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
                    } catch {}
                } else {
                    const errMsg = (data.errors && (data.errors.stations || data.errors.carriers))
                        || `Worker${data.workerVersion ? ' ' + data.workerVersion : ' (starší verze)'} vrátil ${Array.isArray(data.stations) ? data.stations.length : 0} stanic`;
                    HisRailwayAnnouncer.setDictionaryError(errMsg);
                }
                updateDictBadgeUI();
                return data;
            }
            HisRailwayAnnouncer.setDictionaryError('neplatná JSON odpověď Workeru');
        } catch (err) {
            const reason = err && err.name === 'AbortError'
                ? 'timeout po 15 s'
                : String(err && err.message ? err.message : 'síťová chyba');
            HisRailwayAnnouncer.setDictionaryError(reason);
        }
        updateDictBadgeUI();
        return null;
    })();

    pendingDictsPromise = run;
    run.finally(() => {
        if (pendingDictsPromise === run) pendingDictsPromise = null;
    });
    return run;
}

// Volitelná cache seznamu stanic SŽ (StationList.aspx)
async function loadSzStationList(signal) {
    try {
        const cachedRaw = localStorage.getItem(SZ_LIST_CACHE_KEY);
        if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (cached && Array.isArray(cached.items) && (Date.now() - cached.ts) < 7 * 86400 * 1000) {
                return cached.items;
            }
        }
    } catch {}

    const proxyBase = getActiveProxyUrl();
    if (!proxyBase) return [];

    try {
        const targetUrl = 'https://provoz.spravazeleznic.cz/tabule/Pages/StationList.aspx';
        const html = await fetchViaProxies(targetUrl, 20000, signal);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const links = Array.from(doc.querySelectorAll('a[href*="Key="]'));
        const items = [];
        const seen = new Set();

        for (const a of links) {
            const href = a.getAttribute('href') || '';
            const m = href.match(/[?&]Key=(\d+)/i);
            if (!m) continue;
            const key = m[1];
            const name = cleanHeaderStationName(a.textContent || '');
            if (!name || seen.has(key)) continue;
            seen.add(key);
            items.push({ name, key, matchKey: stationMatchKey(name) });
        }

        if (items.length > 0) {
            try {
                localStorage.setItem(SZ_LIST_CACHE_KEY, JSON.stringify({ ts: Date.now(), items }));
            } catch {}
            items.forEach(it => {
                if (!state.szMemory.some(s => s.key === it.key)) state.szMemory.push(it);
            });
        }
        return items;
    } catch {
        return [];
    }
}

// --- A) SPRÁVA ŽELEZNIC (přes DEFAULT_PROXY_URL nebo uživatelskou proxy) ---
// Varianty dotazu pro vyhledání na SŽ: zkratky (hl. n., n. L., n. Vlt.) rozepsané i bez přípony.
function stationQueryVariants(query) {
    const q = String(query || '').replace(/\s+/g, ' ').trim();
    const expanded = q
        .replace(/\bn\.\s*L\.?(?=\s|$)/gi, 'nad Labem')
        .replace(/\bn\.\s*Vlt\.?(?=\s|$)/gi, 'nad Vltavou')
        .replace(/\bhl\.\s*n\.?(?=\s|$)/gi, 'hlavní nádraží')
        .replace(/\s+/g, ' ').trim();
    const bare = expanded.replace(/\s*hlavní nádraží$/i, '').trim();
    return [q, expanded, bare].filter((v, i, arr) => v && arr.indexOf(v) === i);
}

async function searchSzStationViaProxy(query, signal) {
    let results = [];
    for (const variant of stationQueryVariants(query)) {
        results = await searchSzStationOnce(variant, signal);
        if (results.length > 0) break;
    }
    return results;
}

async function searchSzStationOnce(query, signal) {
    const searchUrl = getProxySearchUrl(query);
    if (!searchUrl) {
        throw new Error('Není nastavena CORS proxy pro vyhledávání na Správě železnic.');
    }
    const data = await fetchWithSignal(searchUrl, 12000, signal, true, { cache: 'no-store' });
    if (data && data.error) {
        throw new Error(data.error);
    }
    const rawResults = (data && Array.isArray(data.results)) ? data.results : [];
    return rawResults
        .filter(r => r && r.key && r.name)
        .map(r => {
            const clean = cleanHeaderStationName(r.name);
            return {
                key: String(r.key).trim(),
                name: clean,
                matchKey: stationMatchKey(clean)
            };
        });
}

function pickBestSzMatch(query, results) {
    if (!Array.isArray(results) || results.length === 0) return null;
    const qKey = stationMatchKey(query);
    const qNorm = stripDiacritics(query).trim();
    return results.find(r => r.matchKey === qKey || stripDiacritics(r.name) === qNorm)
        || results.find(r => stripDiacritics(r.name) === `${qNorm} hlavni nadrazi`)
        || results.find(r => stripDiacritics(r.name).startsWith(qNorm))
        || results[0];
}

async function fetchFromSZ(szKey, signal) {
    const proxyBase = getActiveProxyUrl();
    if (!proxyBase) {
        throw new Error('Není nastavena CORS proxy pro Správu železnic.');
    }
    const mode = state.boardMode;
    const boardUrl = (m) => `https://provoz.spravazeleznic.cz/tabule/Pages/StationTable.aspx?Key=${encodeURIComponent(szKey)}${m === 'arr' ? '&Arr=1' : ''}`;
    const otherMode = mode === 'arr' ? 'dep' : 'arr';
    // Protější tabuli stahujeme souběžně; když selže, druh zastavení zůstane neurčen (výchozí hlášení)
    const otherPromise = fetchViaProxies(boardUrl(otherMode), 15000, signal, { cache: 'no-store' })
        .then(h => parseSzHtml(h, szKey, otherMode).departures)
        .catch(() => null);
    const html = await fetchViaProxies(boardUrl(mode), 15000, signal, { cache: 'no-store' });
    const result = parseSzHtml(html, szKey, mode);
    classifyStopKinds(result.departures, await otherPromise, mode);
    return result;
}

// Vlak je ve zdroji SŽ pod svým číslem jen na odjezdu (výchozí), jen na příjezdu (končící), nebo na obou tabulích (projíždějící).
function classifyStopKinds(list, otherList, mode) {
    if (!Array.isArray(otherList)) return list;
    const keyOf = (t) => String(t.trainNumOnly || t.trainNumber || '').trim();
    const otherKeys = new Set(otherList.map(keyOf).filter(Boolean));
    for (const t of list) {
        const k = keyOf(t);
        if (!k) continue;
        if (otherKeys.has(k)) t.stopKind = 'through';
        else t.stopKind = mode === 'arr' ? 'terminating' : 'start';
    }
    return list;
}

function parseSzHtml(html, szKey, mode = 'dep') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const titleEl = doc.querySelector('[id$="_LStationName"], #lblStationName, .station-name, title');
    let stationName = cleanHeaderStationName(titleEl ? titleEl.textContent : `Stanice SŽ #${szKey}`);
    stationName = stationName
        .replace(/\s*\((?:odjezdy|příjezdy)\)\s*/gi, '')
        .replace(/\s*[-–|]\s*(TABULE|Správa železnic).*$/i, '')
        .replace(/^(?:Odjezdy|Příjezdy)\s*[-–:]\s*/i, '')
        .trim() || `Stanice SŽ #${szKey}`;

    // Dynamické zjištění indexů sloupců z hlavičky (funguje pro Odjezdy i Příjezdy)
    let headerCells = Array.from(doc.querySelectorAll('table thead th'));
    if (headerCells.length === 0) {
        headerCells = Array.from(doc.querySelectorAll('tr[id*="HeadersRow"] td, tr.dxgvHeader td, table tr:first-child th'));
    }
    const headerTexts = headerCells.map(th => stripDiacritics(th.textContent.replace(/\s+/g, ' ').trim()));

    const findCol = (pred, fallback) => {
        const idx = headerTexts.findIndex(pred);
        return idx >= 0 ? idx : fallback;
    };

    const colTime = findCol(t => t === 'pravidelny' || t === 'cas', 0);
    const colPred = findCol(t => t === 'aktualni', 1);
    const colTrain = findCol(t => t === 'vlak', 3);
    const colLine = findCol(t => t === 'linka', 4);
    const colDest = findCol(t => !t.includes('/') && (t === 'cil' || t.includes('vychozi') || t.includes('odkud') || t.includes('ze smeru') || t === 'z'), 6);
    const hasHeaders = headerTexts.length > 0;
    let colVia = findCol((t, idx) => idx !== colDest && idx !== colLine && idx !== colTrain && !t.includes('/') && (t === 'pres' || t.includes('pres')), -1);
    if (colVia < 0) {
        colVia = findCol((t, idx) => idx !== colDest && idx !== colLine && idx !== colTrain && !t.includes('/') && (t === 'smer' || t.includes('smer jizdy')), hasHeaders ? -1 : 7);
    }
    const colPlat = findCol(t => t.includes('nastupiste') || t.includes('kolej'), -1);

    let allRows = Array.from(doc.querySelectorAll('tr[id*="DXDataRow"]'));
    if (allRows.length === 0) {
        allRows = Array.from(doc.querySelectorAll('table tr'));
    }

    const departures = [];
    const now = new Date();
    const originMatchKey = stationMatchKey(stationName);

    for (const tr of allRows) {
        // Informační řádek (výluka, přímé vozy) patří k předchozímu vlaku
        if (tr.classList.contains('tableTextRow')) {
            const noteText = tr.querySelector('td')?.textContent.replace(/\s+/g, ' ').trim() || '';
            if (noteText && departures.length > 0) {
                const prev = departures[departures.length - 1];
                prev.notes = prev.notes ? `${prev.notes} • ${noteText}` : noteText;
            }
            continue;
        }

        const cells = Array.from(tr.querySelectorAll('td'));
        if (cells.length < 6) continue;

        const timeCell = cells[colTime] || cells[0];
        const timeText = timeCell ? timeCell.textContent.replace(/\s+/g, ' ').trim() : '';
        const timeMatch = timeText.match(/^(\d{1,2}):(\d{2})$/);
        if (!timeMatch) continue;

        const hour = timeMatch[1].padStart(2, '0');
        const minute = timeMatch[2].padStart(2, '0');

        // Aktuální čas nebo zpoždění (odolné vůči "10:15", "cca 10:15", "+12 min", "Odřeknut")
        let delayMin = 0;
        let delayLabel = '';
        let predictText = cells[colPred] ? cells[colPred].textContent.replace(/\s+/g, ' ').trim() : '';
        if (!predictText) {
            const altPred = tr.querySelector('td[id$="_1"] div, td[id$="_2"] .Red');
            predictText = altPred ? altPred.textContent.replace(/\s+/g, ' ').trim() : '';
        }
        if (predictText) {
            if (/od[řr]ek|zru[šs]|cancel/i.test(predictText)) {
                delayLabel = 'ZRUŠ';
            } else {
                const predTime = predictText.match(/(\d{1,2}):(\d{2})/);
                const predPlus = predictText.match(/\+\s*(\d{1,3})/);
                const predMin = predictText.match(/(\d{1,3})\s*min/i);
                if (predTime) {
                    const schedMin = parseInt(hour, 10) * 60 + parseInt(minute, 10);
                    const actMin = parseInt(predTime[1], 10) * 60 + parseInt(predTime[2], 10);
                    let diff = actMin - schedMin;
                    if (diff < -720) diff += 1440;
                    if (diff > 0 && diff < 360) delayMin = diff;
                } else if (predPlus) {
                    delayMin = parseInt(predPlus[1], 10) || 0;
                } else if (predMin) {
                    delayMin = parseInt(predMin[1], 10) || 0;
                }
            }
        }
        if (!delayLabel && delayMin > 0) delayLabel = `+${delayMin}`;

        // Vlak + dopravce
        const trainCell = cells[colTrain];
        const trainDivs = trainCell ? Array.from(trainCell.querySelectorAll('div')) : [];
        const trainNumber = (trainDivs[0] ? trainDivs[0].textContent : (trainCell ? trainCell.textContent : ''))
            .replace(/\s+/g, ' ').trim();
        const operator = trainDivs[1] ? trainDivs[1].textContent.replace(/\s+/g, ' ').trim() : '';
        const typeMatch = trainNumber.match(/^(Os|Sp|Rx|RE|RB|RJET|R|Ex|IC|EC|SC|rj|RJ|EN|nj|NJ|LE|TLX|TL|BUS|NAD|Aut|S)(?=\s|$|\d)/i);
        const type = typeMatch ? normalizeTrainType(typeMatch[1]) : 'Os';

        // Linka
        const lineRaw = cells[colLine] ? cells[colLine].textContent.replace(/\s+/g, ' ').trim() : '';
        const line = (lineRaw && !/^[-–—]+$/.test(lineRaw)) ? lineRaw : '';

        // Cíl (u odjezdů) / Výchozí stanice (u příjezdů) – s pojistkou přes tccell_7 / tccell_6
        let destRaw = cells[colDest] ? cells[colDest].textContent.replace(/\s+/g, ' ').trim() : '';
        if (!destRaw) {
            const fallbackDestCell = tr.querySelector('td[id$="_7"], td[id$="_6"]');
            destRaw = fallbackDestCell ? fallbackDestCell.textContent.replace(/\s+/g, ' ').trim() : '';
        }
        const dest = normalizeStationName(destRaw);
        if (!dest) continue;

        // Přes (celá trasa + výběr 1 mezistanice na tabuli; u příjezdů bez sloupce Přes zůstane prázdné)
        let viaRaw = (colVia >= 0 && cells[colVia]) ? cells[colVia].textContent.replace(/\s+/g, ' ').trim() : '';
        if (!viaRaw) {
            const dirEl = tr.querySelector('.DirectionCell');
            viaRaw = dirEl ? dirEl.textContent.replace(/\s+/g, ' ').trim() : '';
        }
        // Pojistka: nikdy nepropustit kód linky (např. S4, S45, R20) nebo číslo vlaku do sloupce Přes
        if (viaRaw && (viaRaw === line || viaRaw === trainNumber || /^[A-Z]{1,2}\d{1,3}$/i.test(viaRaw))) {
            viaRaw = '';
        }
        let via = '';
        let viaAll = [];
        if (viaRaw) {
            const destMatch = stationMatchKey(dest);
            const stops = viaRaw.split(/\s*[—–]\s*/).map(s => s.trim()).filter(Boolean);
            viaAll = stops.filter(st => stationMatchKey(st) !== destMatch && stationMatchKey(st) !== originMatchKey);
            const picked = viaAll[0] || '';
            via = normalizeStationName(picked);
        }

        // Nástupiště (malé zastávky bez sloupce Nástupiště nesmí číst poslední buňku s trasou)
        const platCell = colPlat >= 0 ? cells[colPlat] : (!hasHeaders ? cells[cells.length - 1] : null);
        const platRaw = platCell ? platCell.textContent.replace(/\s+/g, ' ').trim() : '';
        const platform = normalizePlatform(platRaw);

        const numMatch = (trainNumber || '').match(/(\d{1,6})/);
        const viaAllRaw = viaRaw
            ? viaRaw.split(/\s*[—–]\s*|\s+-\s+|\s*,\s*/).map(s => s.trim()).filter(st => st && stationMatchKey(st) !== stationMatchKey(dest) && stationMatchKey(st) !== originMatchKey)
            : [];
        departures.push({
            dest,
            destRaw,
            via,
            viaAll: viaAllRaw.length > 0 ? viaAllRaw : viaAll,
            fullVia: viaRaw,
            type,
            trainNumber: trainNumber || type,
            trainNumOnly: numMatch ? numMatch[1] : '',
            operator,
            line,
            notes: '',
            hour,
            minute,
            delay: delayLabel,
            delayMin,
            isCancelled: delayLabel === 'ZRUŠ',
            platform,
            depTs: computeDepartureTimestamp(hour, minute, delayMin, now)
        });
    }

    if (departures.length === 0) {
        const label = mode === 'arr' ? 'příjezdy' : 'odjezdy';
        throw new Error(`Stanice SŽ #${szKey} nevrátila žádné ${label}.`);
    }

    return {
        provider: 'sz',
        sourceBadge: mode === 'arr' ? 'Příjezdy • SŽ' : 'Odjezdy • SŽ',
        stationName,
        departures: departures.sort((a, b) => a.depTs - b.depTs)
    };
}

// --- B) DYNAMICKÁ UKÁZKA CHOMUTOV (podle fotografie) ---
function buildDemoDepartures() {
    const now = new Date();
    const baseTemplates = [
        { offset: 2,  dest: 'LUŽNÁ U RAKOVNÍKA', via: 'ŽATEC',          type: 'Os', delayMin: 0, platform: '4' },
        { offset: 4,  dest: 'VEJPRTY',           via: '',               type: 'Os', delayMin: 0, platform: '1' },
        { offset: 9,  dest: 'MOST',              via: '',               type: 'R',  delayMin: 0, platform: ''  },
        { offset: 14, dest: 'KADAŇ PŘEDMĚSTÍ',   via: 'KADAŇ',          type: 'Os', delayMin: 0, platform: '3' },
        { offset: 19, dest: 'DĚČÍN HL. N.',      via: 'ÚSTÍ N. L. HL. N.', type: 'Os', delayMin: 5, platform: '2' },
        { offset: 28, dest: 'KADAŇ PŘEDMĚSTÍ',   via: 'KADAŇ',          type: 'Os', delayMin: 0, platform: '3' },
        { offset: 35, dest: 'PLZEŇ HL. N.',      via: 'ŽATEC',          type: 'R',  delayMin: 0, platform: '1' },
        { offset: 44, dest: 'JIRKOV',            via: '',               type: 'Os', delayMin: 0, platform: '4' },
        { offset: 52, dest: 'CHEB',              via: 'KARLOVY VARY',   type: 'R',  delayMin: 0, platform: '2' },
        { offset: 64, dest: 'DĚČÍN HL. N.',      via: 'ÚSTÍ N. L. HL. N.', type: 'Os', delayMin: 0, platform: '2' }
    ];

    return baseTemplates.map(t => {
        const d = new Date(now.getTime() + t.offset * 60000);
        const hour = String(d.getHours()).padStart(2, '0');
        const minute = String(d.getMinutes()).padStart(2, '0');
        const numVal = String(6800 + t.offset * 3);
        return {
            dest: t.dest,
            via: t.via,
            viaAll: t.via ? [t.via] : [],
            fullVia: t.via ? `${t.via} — ${t.dest}` : '',
            type: t.type,
            trainNumber: `${t.type} ${numVal}`,
            trainNumOnly: numVal,
            operator: 'ČD',
            line: t.type === 'R' ? 'R15' : 'U1',
            notes: t.delayMin > 0 ? 'Zpoždění z důvodu křižování vlaků.' : '',
            hour,
            minute,
            delay: t.delayMin > 0 ? `+${t.delayMin}` : '',
            delayMin: t.delayMin,
            isCancelled: false,
            platform: t.platform,
            depTs: d.getTime() + t.delayMin * 60000
        };
    });
}
