'use strict';

const HisRailwayAnnouncer = (() => {
    /* --- 1. ČESKÁ ŽELEZNIČNÍ GRAMATIKA A SLOVNÍKY (UPRAVENÁ FRAZEOLOGIE HIS) --- */
    const UNITS_M = ['nula', 'jeden', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
    const UNITS_COUNT = ['nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
    const UNITS_F = ['nula', 'jedna', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
    const UNITS_F_ACC = ['nula', 'jednu', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
    const TEENS = ['deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct'];
    const TENS = ['', '', 'dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát', 'devadesát'];
    const HUNDREDS = ['', 'sto', 'dvě stě', 'tři sta', 'čtyři sta', 'pět set', 'šest set', 'sedm set', 'osm set', 'devět set'];

    // Dvojice bez diakritiky omezuje čtení názvu izolovaného znaku ("ú s čárkou").
    const VOWEL_LETTER_SPEECH = { A: 'aa', E: 'ee', I: 'ii', O: 'oo', U: 'uu', Y: 'yy' };
    const LINE_LETTER_SPEECH = {
        S: 'es',
        R: 'er',
        L: 'el',
        ...VOWEL_LETTER_SPEECH,
        T: 'té',
        P: 'pé',
        B: 'bé',
        C: 'cé',
        D: 'dé',
        EX: 'Ex',
        OS: 'Os',
        SP: 'Sp'
    };

    const CARRIER_NAMES = {
        'ČD': 'České dráhy',
        'CD': 'České dráhy',
        'ČESKÉ DRÁHY': 'České dráhy',
        'RJ': 'regyjo džet',
        'RJET': 'regyjo džet',
        'RJET ÚK': 'regyjo džet uu ká',
        'RJET UK': 'regyjo džet uu ká',
        'REGJ': 'regyjo džet',
        'REGIOJET': 'regyjo džet',
        'REGIODŽET': 'regyjo džet',
        'REGIODZET': 'regyjo džet',
        'REGIOJET ÚK': 'regyjo džet uu ká',
        'REGIOJET UK': 'regyjo džet uu ká',
        'REGIODŽET ÚK': 'regyjo džet uu ká',
        'REGIODŽET UK': 'regyjo džet uu ká',
        'REGIODZET ÚK': 'regyjo džet uu ká',
        'REGIODZET UK': 'regyjo džet uu ká',
        'RJÚK': 'regyjo džet uu ká',
        'RJUK': 'regyjo džet uu ká',
        'RJ ÚK': 'regyjo džet uu ká',
        'RJ UK': 'regyjo džet uu ká',
        'ARR': 'Arryva vlaky',
        'ARRV': 'Arryva vlaky',
        'ARRIVA': 'Arryva vlaky',
        'ARRIVA VLAKY': 'Arryva vlaky',
        'LE': 'Leo Express',
        'LEO': 'Leo Express',
        'LEO EXPRESS': 'Leo Express',
        'LET': 'Leo Express Tenders',
        'GWTR': 'GéWé Trejn Régio',
        'GWT': 'GéWé Trejn Régio',
        'GW TRAIN': 'GéWé Trejn Régio',
        'GW TRAIN REGIO': 'GéWé Trejn Régio',
        'DLB': 'Dý Lendrbán',
        'DIE LÄNDERBAHN': 'Dý Lendrbán',
        'DIE LÄNDERBAHN CZ': 'Dý Lendrbán',
        'TL': 'Trilex',
        'TLX': 'Trilex',
        'TRILEX': 'Trilex',
        'VBG': 'Vogtlandbán',
        'ALEX': 'Alex',
        'KŽC': 'Ká Žé Cé Doprava',
        'KZC': 'Ká Žé Cé Doprava',
        'KŽC DOPRAVA': 'Ká Žé Cé Doprava',
        'AŽD': 'aa žet dé Praha',
        'AZD': 'aa žet dé Praha',
        'AŽD PRAHA': 'aa žet dé Praha',
        'MBM': 'eM Bé eM rejl',
        'MBM RAIL': 'eM Bé eM rejl',
        'GEP': 'Gepard Express',
        'GEPARD': 'Gepard Express',
        'GEPARD EXPRESS': 'Gepard Express',
        'JHMD': 'Jindřichohradecké místní dráhy',
        'KPT': 'Ká Pé Té rail',
        'KDS': 'Kladenská dopravní a strojní',
        'RLT': 'Rejltrans',
        'RCM': 'Rejlvej Kepitl',
        'RC': 'Rejlvej Kepitl',
        'PSŽ': 'Prvá Slovenská železničná',
        'PSZ': 'Prvá Slovenská železničná',
        'ČDC': 'České dráhy Kargo',
        'CDC': 'České dráhy Kargo',
        'SŽ': 'Správa železnic',
        'SZ': 'Správa železnic',
        'ÖBB': 'Rakouské spolkové dráhy',
        'OBB': 'Rakouské spolkové dráhy',
        'OBBPV': 'Rakouské spolkové dráhy',
        'ÖBB-PV': 'Rakouské spolkové dráhy',
        'ZSSK': 'Železničná spoločnosť Slovensko',
        'DB': 'Dojče bán',
        'DBR': 'DB Regio',
        'DB REGIO': 'DB Regio',
        'PKP': 'PKP Intercity',
        'PKPIC': 'PKP Intercity',
        'PKP IC': 'PKP Intercity',
        'KD': 'Koleje Dolnošlonské',
        'KS': 'Koleje šlonské',
        'PR': 'Polregio',
        'MÁV': 'Maďarské státní dráhy',
        'MAV': 'Maďarské státní dráhy',
        'MÁV-START': 'Maďarské státní dráhy',
        'MAVSTART': 'Maďarské státní dráhy',
        'GYSEV': 'GYSEV',
        'SBB': 'Švýcarské spolkové dráhy',
        'WB': 'Westbahn',
        'ODEG': 'ODEG',
        'LT': 'LokoTrain',
        'VIAMONT': 'Viamont',
        'DSB': 'Dánské státní dráhy',
        'SJ': 'Švédské státní dráhy',
        'NS': 'Nizozemské dráhy',
        'SNCB': 'Belgické státní dráhy',
        'NMBS': 'Belgické státní dráhy',
        'ES': 'juropijen slípr',
        'EUROPEAN SLEEPER': 'juropijen slípr',
        'SNCF': 'Francouzské státní dráhy',
        'FS': 'Italské státní dráhy',
        'TRENITALIA': 'Trenitalia',
        'HŽ': 'Chorvatské dráhy',
        'HZ': 'Chorvatské dráhy',
        'HŽPP': 'Chorvatské dráhy',
        'HZPP': 'Chorvatské dráhy',
        'SŽ-PP': 'Slovinské železnice',
        'SZ-PP': 'Slovinské železnice',
        'UZ': 'Ukrajinské železnice',
        'PKPPR': 'Polregio'
    };

    function cleanCarrierSpokenName(raw) {
        return String(raw || '')
            .replace(/,\s*(?:a\.?\s*s\.?|s\.?\s*r\.?\s*o\.?|spol\.\s*s\s*r\.?\s*o\.?|o\.?\s*p\.?\s*s\.?|z\.?\s*s\.?|v\.?\s*o\.?\s*s\.?|k\.?\s*s\.?|s\.?\s*p\.?|GmbH|AG|SE|z\.\s*ú\.)\.?/gi, '')
            .replace(/\s+(?:a\.?\s*s\.?|s\.?\s*r\.?\s*o\.?|spol\.\s*s\s*r\.?\s*o\.?|o\.?\s*p\.?\s*s\.?|z\.?\s*s\.?|GmbH|AG|SE|z\.\s*ú\.)\.?$/gi, '')
            .replace(/[,.;]+$/, '')
            .replace(/\bregio\s*jet\b/gi, 'Regiodžet')
            .replace(/\s+/g, ' ')
            .trim();
    }

    // Vrátí mluvený název dopravce; odstraní právní formaly (a.s., s.r.o.), zkusí varianty bez diakritiky
    function resolveSingleCarrier(rawOperator) {
        const raw = String(rawOperator || '').trim();
        if (!raw) return '';
        const cleaned = cleanCarrierSpokenName(raw);
        const candidates = [
            raw.toUpperCase(),
            cleaned.toUpperCase(),
            stripDiacritics(raw).toUpperCase().replace(/[^A-Z0-9 ]+/g, '').trim(),
            stripDiacritics(cleaned).toUpperCase().replace(/[^A-Z0-9]+/g, '')
        ];
        for (const key of candidates) {
            if (key && CARRIER_NAMES[key]) return CARRIER_NAMES[key];
        }
        // Pokud už obsahuje mezery nebo malá písmena (např. neznámý plný název z CIS JŘ), očistíme a vrátíme
        if (cleaned.length >= 6 && (cleaned.includes(' ') || /[a-záčďéěíňóřšťúůýž]/.test(cleaned))) {
            return cleaned;
        }
        // Jinak neznámá krátká zkratka -> raději nevyřknout nesrozumitelný shluk písmen
        return '';
    }

    function resolveCarrierSpokenName(rawOperator) {
        const raw = String(rawOperator || '').trim();
        if (!raw) return '';
        const direct = resolveSingleCarrier(raw);
        const normalizeVowels = (text) => text.replace(
            /(^|[\s,(])([ÁÉÍÓÚÝ])(?=$|[\s,.)])/gi,
            (_, prefix, vowel) => prefix + VOWEL_LETTER_SPEECH[stripDiacritics(vowel).toUpperCase()]
        );
        if (direct) return normalizeVowels(direct);
        if (raw.includes('/')) {
            const parts = raw.split('/').map(p => resolveSingleCarrier(p)).filter(Boolean);
            if (parts.length > 0) return normalizeVowels(Array.from(new Set(parts)).join(' a '));
        }
        return '';
    }

    // Dynamický fond plných názvů stanic a párů zkratka -> plný název z Cloudflare Workeru
    let workerFullStations = [];
    let workerStationPairs = {};
    let workerDictStats = {
        stations: 0,
        pairs: 0,
        carriers: Object.keys(CARRIER_NAMES).length,
        fromWorker: false,
        workerVersion: null,
        errors: {},
        lastError: '',
        updatedAt: null
    };

    function setDictionaryError(msg) {
        workerDictStats = { ...workerDictStats, lastError: String(msg || '') };
    }

    function applyExternalDictionaries(data) {
        if (!data || typeof data !== 'object') return;
        if (Array.isArray(data.stations) && data.stations.length > 0) {
            workerFullStations = data.stations.filter(s => typeof s === 'string' && s.trim().length >= 2);
        }
        if (data.stationPairs && typeof data.stationPairs === 'object') {
            workerStationPairs = { ...workerStationPairs, ...data.stationPairs };
        }
        if (data.carriers && typeof data.carriers === 'object') {
            for (const [code, spoken] of Object.entries(data.carriers)) {
                const k = String(code || '').trim().toUpperCase();
                const v = cleanCarrierSpokenName(spoken);
                if (k && v && !CARRIER_NAMES[k]) {
                    CARRIER_NAMES[k] = resolveSingleCarrier(v) || v;
                }
            }
        }
        workerDictStats = {
            stations: workerFullStations.length,
            pairs: Object.keys(workerStationPairs).length,
            carriers: Object.keys(CARRIER_NAMES).length,
            fromWorker: workerFullStations.length > 0,
            workerVersion: data.workerVersion || null,
            errors: data.errors || {},
            lastError: '',
            updatedAt: data.updatedAt || null
        };
    }

    function numberToCzechWords(n, gender = 'm') {
        const num = parseInt(n, 10);
        if (Number.isNaN(num) || num < 0) return String(n || '');
        if (num === 0) return 'nula';
        const units = gender === 'count' ? UNITS_COUNT
            : gender === 'f' ? UNITS_F
            : gender === 'f_acc' ? UNITS_F_ACC
            : UNITS_M;

        const under1000 = (x, gUnits) => {
            const parts = [];
            const h = Math.floor(x / 100);
            const r = x % 100;
            if (h > 0) parts.push(HUNDREDS[h]);
            if (r >= 10 && r < 20) {
                parts.push(TEENS[r - 10]);
            } else {
                const t = Math.floor(r / 10);
                const u = r % 10;
                if (t > 0) parts.push(TENS[t]);
                if (u > 0) parts.push(gUnits[u]);
            }
            return parts.join(' ');
        };

        if (num < 1000) return under1000(num, units);
        const th = Math.floor(num / 1000);
        const rem = num % 1000;
        let thStr = '';
        if (th === 1) thStr = 'tisíc';
        else if (th >= 2 && th <= 4) thStr = `${UNITS_M[th]} tisíce`;
        else thStr = `${under1000(th, UNITS_M)} tisíc`;

        return rem > 0 ? `${thStr} ${under1000(rem, units)}` : thStr;
    }

    // Autentické skupinové čtení čísel vlaků v HIS:
    // 670 -> šest set sedmdesát | 9443 -> devadesát čtyři čtyřicet tři | 19001 -> devatenáct nula nula jedna
    function formatTrainNumberHis(numRaw) {
        const digits = String(numRaw || '').replace(/\D/g, '');
        if (!digits) return '';
        const len = digits.length;

        if (len <= 3) {
            return numberToCzechWords(digits, 'count');
        }

        const speakTwoDigits = (pair) => {
            if (pair === '00') return 'nula nula';
            if (pair[0] === '0') return `nula ${UNITS_COUNT[parseInt(pair[1], 10)]}`;
            return numberToCzechWords(pair, 'count');
        };

        if (len === 4) {
            const p1 = digits.slice(0, 2);
            const p2 = digits.slice(2, 4);
            return `${speakTwoDigits(p1)} ${speakTwoDigits(p2)}`;
        }

        if (len === 5) {
            const p1 = digits.slice(0, 2);
            const rest = digits.slice(2, 5);
            if (rest[0] === '0') {
                return `${speakTwoDigits(p1)} nula ${speakTwoDigits(rest.slice(1))}`;
            }
            return `${speakTwoDigits(p1)} ${numberToCzechWords(rest, 'count')}`;
        }

        return digits.split('').map(d => UNITS_COUNT[parseInt(d, 10)]).join(' ');
    }

    // Linka IDS: S9 -> linky es devět | R20 -> linky er dvacet | S9a -> linky es devět á | S4/S40 -> linky es čtyři a es čtyřicet
    function formatLineHis(lineRaw) {
        const clean = String(lineRaw || '').replace(/^linka\s+/i, '').trim();
        if (!clean || /^[-–—]+$/.test(clean)) return '';

        const speakOne = (token) => {
            const t = token.trim();
            const m = t.match(/^([A-Za-z]+)\s*(\d+)([A-Za-z])?$/);
            if (m) {
                const prefixUp = m[1].toUpperCase();
                const spokenPrefix = LINE_LETTER_SPEECH[prefixUp] || m[1];
                const numPart = numberToCzechWords(m[2], 'count');
                const tail = m[3] ? ` ${SECTOR_LETTER_SPEECH[m[3].toUpperCase()] || m[3]}` : '';
                return `${spokenPrefix} ${numPart}${tail}`;
            }
            const num = t.match(/^(\d+)([A-Za-z])?$/);
            if (num) {
                const tail = num[2] ? ` ${SECTOR_LETTER_SPEECH[num[2].toUpperCase()] || num[2]}` : '';
                return `${numberToCzechWords(num[1], 'count')}${tail}`;
            }
            return t;
        };

        if (/[\/,]/.test(clean)) {
            const parts = clean.split(/\s*[\/,]\s*/).filter(Boolean).map(speakOne);
            if (parts.length > 0) return `linky ${parts.join(' a ')}`;
        }
        return `linky ${speakOne(clean)}`;
    }

    // Čas ve 4. pádě po předložce v/ve: 01:01 -> "v jednu hodinu jednu minutu"; při :00 "nula minut"
    function formatCzechTimeHis(hourStr, minStr) {
        const h = parseInt(hourStr, 10);
        const m = parseInt(minStr, 10);
        if (Number.isNaN(h) || Number.isNaN(m)) return '';

        const prep = ([2, 3, 4, 12, 13, 14].includes(h) || h >= 20) ? 've' : 'v';
        let hWord;
        if (h === 0) hWord = 'nula hodin';
        else if (h === 1) hWord = 'jednu hodinu';
        else if (h >= 2 && h <= 4) hWord = `${UNITS_F[h]} hodiny`;
        else hWord = `${numberToCzechWords(h, 'count')} hodin`;

        let mWord;
        if (m === 0) mWord = 'nula minut';
        else if (m === 1) mWord = 'jednu minutu';
        else if (m >= 2 && m <= 4) mWord = `${UNITS_F[m]} minuty`;
        else mWord = `${numberToCzechWords(m, 'count')} minut`;

        return `${prep} ${hWord} ${mWord}`;
    }

    // Zpoždění ve 4. pádě (jednu minutu, dvě minuty, patnáct minut)
    function formatDelayHis(delayMin) {
        const d = parseInt(delayMin, 10) || 0;
        if (d <= 0) return '';
        if (d === 1) return 'jednu minutu';
        if (d >= 2 && d <= 4) return `${UNITS_F[d]} minuty`;
        return `${numberToCzechWords(d, 'count')} minut`;
    }

    // Česká výslovnost částí nástupišť a písmenných sektorů
    const PLATFORM_DIRECTION_PART = {
        S: 'severní část',
        J: 'jižní část',
        V: 'východní část',
        Z: 'západní část'
    };

    const PLATFORM_SIDE_PART = {
        L: 'vlevo',
        P: 'vpravo'
    };

    // Speciální pojmenovaná nástupiště v konkrétních stanicích (ověřeno skenem všech 2 689 stanic SŽ)
    const SPECIAL_STATION_PLATFORMS = {
        'tabor': {
            'B': { od: 'od bechyňského nástupiště', k: 'k bechyňskému nástupišti', u: 'u bechyňského nástupiště' },
            'BECH': { od: 'od bechyňského nástupiště', k: 'k bechyňskému nástupišti', u: 'u bechyňského nástupiště' },
            'BECHYNSKE': { od: 'od bechyňského nástupiště', k: 'k bechyňskému nástupišti', u: 'u bechyňského nástupiště' }
        },
        'verovice': {
            'S': { od: 'od štramberského nástupiště', k: 'k štramberskému nástupišti', u: 'u štramberského nástupiště' },
            'STR': { od: 'od štramberského nástupiště', k: 'k štramberskému nástupišti', u: 'u štramberského nástupiště' },
            'STRAMBERSKE': { od: 'od štramberského nástupiště', k: 'k štramberskému nástupišti', u: 'u štramberského nástupiště' }
        },
        'praha smichov': {
            'S': { od: 'od severního nástupiště', k: 'k severnímu nástupišti', u: 'u severního nástupiště' },
            'SN': { od: 'od severního nástupiště', k: 'k severnímu nástupišti', u: 'u severního nástupiště' },
            'SEVERNI': { od: 'od severního nástupiště', k: 'k severnímu nástupišti', u: 'u severního nástupiště' }
        },
        'tremesna ve slezsku': {
            'OSOBLAH': { od: 'od osoblážského nástupiště', k: 'k osoblážskému nástupišti', u: 'u osoblážského nástupiště' },
            'OSOBLAHA': { od: 'od osoblážského nástupiště', k: 'k osoblážskému nástupišti', u: 'u osoblážského nástupiště' }
        },
        'caslav': {
            'MN': { od: 'z místního nádraží', k: 'k místnímu nádraží', u: 'u místního nádraží' }
        },
        'stare mesto u uherskeho hradiste': {
            'H': { od: 'od nástupiště há', k: 'k nástupišti há', u: 'u nástupiště há' }
        }
    };

    const SECTOR_LETTER_SPEECH = {
        ...VOWEL_LETTER_SPEECH,
        B: 'bé', C: 'cé', D: 'dé', F: 'ef',
        G: 'gé', H: 'há', J: 'jé', K: 'ká', L: 'el',
        M: 'em', N: 'en', P: 'pé', Q: 'kvé', R: 'er',
        S: 'es', T: 'té', V: 'vé', W: 'dvojité vé',
        X: 'iks', Z: 'zet'
    };

    // Převod přípony nástupiště (vč. čárky/mezery) na autentickou železniční podobu:
    //  - Světové strany S/J/V/Z  -> ", severní část" / ", jižní část" / ", východní část" / ", západní část"
    //  - Strany L/P              -> " vlevo" / " vpravo"
    //  - Jednopísmenné (1A, 1B)  -> " a" / " bé" (krátké "a", bez slova sektor)
    //  - Písmenné intervaly      -> ", sektory a a bé" | ", sektory dé, é, ef" (vždy množné číslo "sektory")
    function formatPlatformSuffixHis(suffixRaw) {
        const s = String(suffixRaw || '')
            .replace(/[–—]/g, '-')
            .replace(/\s+/g, '')
            .toUpperCase();
        if (!s) return '';

        // Směrové/polohové páry (např. S-J, V-Z, L-P)
        if (s === 'S-J' || s === 'J-S') return ', severní a jižní část';
        if (s === 'V-Z' || s === 'Z-V') return ', východní a západní část';
        if (s === 'L-P' || s === 'P-L') return ' vlevo a vpravo';

        // Interval v abecedě, např. A-B, D-F, A-D -> množné číslo "sektory"
        const rangeMatch = s.match(/^([A-Z])-([A-Z])$/);
        if (rangeMatch) {
            const startCode = rangeMatch[1].charCodeAt(0);
            const endCode = rangeMatch[2].charCodeAt(0);
            if (startCode < endCode && (endCode - startCode) <= 12) {
                const letters = [];
                for (let code = startCode; code <= endCode; code++) {
                    const ch = String.fromCharCode(code);
                    letters.push(SECTOR_LETTER_SPEECH[ch] || ch);
                }
                if (letters.length === 2) {
                    return `, sektory ${letters[0]} a ${letters[1]}`;
                }
                return `, sektory ${letters.join(', ')}`;
            }
        }

        // Dvě sousední písmena bez pomlčky (např. 1AB, 2BC) -> ", sektory a a bé"
        if (/^[A-Z]{2}$/.test(s) && s.charCodeAt(0) < s.charCodeAt(1) && (s.charCodeAt(1) - s.charCodeAt(0)) <= 6) {
            const letters = [];
            for (let code = s.charCodeAt(0); code <= s.charCodeAt(1); code++) {
                const ch = String.fromCharCode(code);
                letters.push(SECTOR_LETTER_SPEECH[ch] || ch);
            }
            return letters.length === 2
                ? `, sektory ${letters[0]} a ${letters[1]}`
                : `, sektory ${letters.join(', ')}`;
        }

        // Jednopísmenné označení: světová strana -> část, L/P -> vlevo/vpravo, ostatní (1A, 1B) -> písmeno přímo za číslem
        if (/^[A-Z]$/.test(s)) {
            if (PLATFORM_DIRECTION_PART[s]) {
                return `, ${PLATFORM_DIRECTION_PART[s]}`;
            }
            if (PLATFORM_SIDE_PART[s]) {
                return ` ${PLATFORM_SIDE_PART[s]}`;
            }
            return ` ${SECTOR_LETTER_SPEECH[s] || s}`;
        }

        // Výčet více sektorů oddělený čárkou nebo plus (např. A,B nebo D,E,F) -> množné číslo "sektory"
        if (/^[A-Z](?:[,+][A-Z])+$/.test(s)) {
            const parts = s.split(/[,+]/).map(ch => SECTOR_LETTER_SPEECH[ch] || ch);
            if (parts.length === 2) return `, sektory ${parts[0]} a ${parts[1]}`;
            return `, sektory ${parts.join(', ')}`;
        }

        return ` ${s}`;
    }

    // Nástupiště vždy s číslovkou v 1. pádě (1 -> "jedna") + podpora BUS/NAD a pojmenovaných nástupišť
    function formatPlatformHis(platformRaw, prepositionMode = 'od', stationNameRaw = '') {
        const raw = String(platformRaw || '')
            .replace(/[–—]/g, '-')
            .replace(/\s+/g, ' ')
            .trim()
            .toUpperCase();
        if (!raw) return '';

        // Náhradní autobusová doprava místo čísla nástupiště
        if (/^(?:BUS|NAD|AUT|AUTOBUS)$/.test(raw)) {
            if (prepositionMode === 'k') return 'k zastávce náhradní autobusové dopravy';
            if (prepositionMode === 'u') return 'u zastávky náhradní autobusové dopravy';
            return 'ze zastávky náhradní autobusové dopravy';
        }

        // Speciální pojmenovaná nástupiště konkrétní stanice (např. Tábor B -> bechyňské nástupiště, Veřovice -> štramberské)
        const stKey = normalizeStationLookupKey(stationNameRaw || state.stationQuery || '');
        const platKey = stripDiacritics(raw).replace(/[^a-z0-9]/g, '').toUpperCase();
        if (stKey && SPECIAL_STATION_PLATFORMS[stKey] && SPECIAL_STATION_PLATFORMS[stKey][platKey]) {
            const entry = SPECIAL_STATION_PLATFORMS[stKey][platKey];
            return entry[prepositionMode] || entry.od;
        }

        const prepPhrase = prepositionMode === 'k' ? 'k nástupišti číslo'
            : prepositionMode === 'u' ? 'u nástupiště číslo'
            : 'od nástupiště číslo';
        const prepNoNum = prepositionMode === 'k' ? 'k nástupišti'
            : prepositionMode === 'u' ? 'u nástupiště'
            : 'od nástupiště';

        // Světová strana před číslem nástupiště (např. Suchdol nad Odrou "J 4" / "J4")
        const leadDirMatch = raw.match(/^([SJVZ])\s*(\d{1,2})$/);
        if (leadDirMatch) {
            const dirPart = PLATFORM_DIRECTION_PART[leadDirMatch[1]];
            const numWord = numberToCzechWords(parseInt(leadDirMatch[2], 10), 'count');
            return `${prepPhrase} ${numWord}, ${dirPart}`;
        }

        const match = raw.match(/^(\d{1,2})\s*([A-Z]{1,2}(?:\s*[-,+]\s*[A-Z])*)?$/);
        if (!match) {
            const numLead = raw.match(/^(\d{1,2})\b(.*)$/);
            if (numLead) {
                const numWord = numberToCzechWords(parseInt(numLead[1], 10), 'count');
                const rest = numLead[2].trim();
                return rest ? `${prepPhrase} ${numWord}${formatPlatformSuffixHis(rest)}` : `${prepPhrase} ${numWord}`;
            }
            // Čistě písmenné nástupiště bez čísla (např. "B", "S") -> bez slova "číslo"
            if (/^[A-Z]$/.test(raw)) {
                return `${prepNoNum} ${SECTOR_LETTER_SPEECH[raw] || raw}`;
            }
            // Slovní pojmenování nástupiště (např. "BECHYŇSKÉ", "ŠTRAMBERSKÉ", "SEVERNÍ")
            const lowerWord = raw.toLocaleLowerCase('cs-CZ');
            if (/[éí]$/.test(lowerWord) && lowerWord.length >= 4) {
                const stem = lowerWord.slice(0, -1);
                const isSoft = lowerWord.endsWith('í');
                if (prepositionMode === 'k') return `k ${stem}${isSoft ? 'ímu' : 'ému'} nástupišti`;
                if (prepositionMode === 'u') return `u ${stem}${isSoft ? 'ího' : 'ého'} nástupiště`;
                return `od ${stem}${isSoft ? 'ího' : 'ého'} nástupiště`;
            }
            return `${prepNoNum} ${toNaturalCase(raw)}`;
        }

        const num = parseInt(match[1], 10);
        const sectorCode = match[2] || '';
        const base = `${prepPhrase} ${numberToCzechWords(num, 'count')}`;

        if (!sectorCode) return base;
        return `${base}${formatPlatformSuffixHis(sectorCode)}`;
    }

    const CS_WORD_CHAR = 'A-Za-z0-9ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýžŁłŚśŹźŻżĆćŃńÓóĘęĄąÄäÖöÜüßÉéŰűŐőÚúÍíØøÆæÅåÔôĽľĹĺŔŕĐđÀàÈèÊêËëÎîÏïÙùÛûÇçŒœÌìÒò';

    // Unicode-bezpečná náhrada celých tokenů (opravuje chybu JS ASCII \b u Č, Ř, Š, Ž, Á, É, Í, Ě, Ł...)
    function replaceCsToken(str, bodyPattern, replacement) {
        const re = new RegExp(`(^|[^${CS_WORD_CHAR}])(${bodyPattern})(?=[^${CS_WORD_CHAR}]|$)`, 'gi');
        return str.replace(re, (_, prefix) => `${prefix}${replacement}`);
    }

    // Bezpečná náhrada pro začátek/konec slovní fráze s diakritikou
    function replaceCsCaseWord(str, bodyPattern, replacement) {
        const re = new RegExp(`(^|[^${CS_WORD_CHAR}])(${bodyPattern})(?=[^${CS_WORD_CHAR}]|$)`, 'gi');
        return str.replace(re, (_, prefix) => `${prefix}${replacement}`);
    }

    function normalizeStationLookupKey(raw) {
        return stripDiacritics(String(raw || ''))
            .replace(/\.([a-z0-9])/g, '. $1')
            .replace(/[.,\-\/()]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function toNaturalCase(raw) {
        const lowerPreps = new Set([
            'u', 'v', 've', 'na', 'nad', 'pod', 'před', 'za', 'z', 'ze', 's', 'se', 'k', 'ke', 'a',
            'an', 'der', 'am', 'im', 'bei', 'ob', 'in', 'zu',
            'de', 'du', 'des', 'la', 'le', 'les', 'sur', 'en',
            'di', 'da', 'del', 'della',
            'aan', 'den', 'van', 'w'
        ]);
        const keepUpper = new Set(['SBB', 'CFF', 'FFS', 'TGV', 'ICE', 'DB', 'ÖBB', 'NS', 'DSB', 'SJ']);
        const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
        if (!cleaned) return '';

        return cleaned.split(' ').map((word, wIdx) => {
            return word.split('-').map((part, pIdx) => {
                if (!part) return '';
                const up = part.toUpperCase();
                if (keepUpper.has(up)) return up;
                if (/^[IVX]{1,4}$/.test(part) && (wIdx > 0 || pIdx > 0)) return part;
                const low = part.toLocaleLowerCase('cs-CZ');
                if (wIdx > 0 && pIdx === 0 && lowerPreps.has(low)) return low;
                return low.charAt(0).toLocaleUpperCase('cs-CZ') + low.slice(1);
            }).join('-');
        }).join(' ');
    }

    // Rozšířený slovník častých i nejednoznačných zkratek stanic SŽ
    const EXACT_STATION_EXPANSIONS = {
        'trebechovice p o': 'Třebechovice pod Orebem',
        'st mesto u uh h': 'Staré Město u Uherského Hradiště',
        'st mesto u uh hr': 'Staré Město u Uherského Hradiště',
        'st mesto u uh hrad': 'Staré Město u Uherského Hradiště',
        'st mesto u uh hradiste': 'Staré Město u Uherského Hradiště',
        'stare mesto u uh h': 'Staré Město u Uherského Hradiště',
        'stare mesto u uh hradiste': 'Staré Město u Uherského Hradiště',
        'uh hradiste': 'Uherské Hradiště',
        'uh brod': 'Uherský Brod',
        'uh ostroh': 'Uherský Ostroh',
        'veseli n l': 'Veselí nad Lužnicí',
        'veseli n luz': 'Veselí nad Lužnicí',
        'veseli n luznici': 'Veselí nad Lužnicí',
        'veseli n m': 'Veselí nad Moravou',
        'veseli n mor': 'Veselí nad Moravou',
        'usti n l': 'Ústí nad Labem',
        'usti n l hl n': 'Ústí nad Labem hlavní nádraží',
        'usti n l zap': 'Ústí nad Labem západ',
        'usti n l zapad': 'Ústí nad Labem západ',
        'usti n l str': 'Ústí nad Labem-Střekov',
        'usti n l strekov': 'Ústí nad Labem-Střekov',
        'usti n o': 'Ústí nad Orlicí',
        'usti n orl': 'Ústí nad Orlicí',
        'usti n orlici': 'Ústí nad Orlicí',
        'usti n orl m': 'Ústí nad Orlicí město',
        'tyniste n o': 'Týniště nad Orlicí',
        'tyniste n orl': 'Týniště nad Orlicí',
        'kostelec n o': 'Kostelec nad Orlicí',
        'kostelec n orl': 'Kostelec nad Orlicí',
        'kostelec n l': 'Kostelec nad Labem',
        'klasterec n o': 'Klášterec nad Ohří',
        'klasterec n ohri': 'Klášterec nad Ohří',
        'ostrov n o': 'Ostrov nad Ohří',
        'ostrov n ohri': 'Ostrov nad Ohří',
        'frydlant n o': 'Frýdlant nad Ostravicí',
        'frydlant n ostr': 'Frýdlant nad Ostravicí',
        'namest n o': 'Náměšť nad Oslavou',
        'namest n osl': 'Náměšť nad Oslavou',
        'nove mesto n m': 'Nové Město na Moravě',
        'n mesto n m': 'Nové Město na Moravě',
        'nove mesto n met': 'Nové Město nad Metují',
        'n mesto n met': 'Nové Město nad Metují',
        'nove mesto n metuji': 'Nové Město nad Metují',
        'jablonec n n': 'Jablonec nad Nisou',
        'jabl n n': 'Jablonec nad Nisou',
        'jablonec n nisou': 'Jablonec nad Nisou',
        'hradek n n': 'Hrádek nad Nisou',
        'zdar n s': 'Žďár nad Sázavou',
        'zdar n saz': 'Žďár nad Sázavou',
        'svetla n s': 'Světlá nad Sázavou',
        'svetla n saz': 'Světlá nad Sázavou',
        'svetla n sazavou': 'Světlá nad Sázavou',
        'ledec n s': 'Ledeč nad Sázavou',
        'tynec n s': 'Týnec nad Sázavou',
        'tynec n l': 'Týnec nad Labem',
        'recany n l': 'Řečany nad Labem',
        'chlumec n c': 'Chlumec nad Cidlinou',
        'chlumec n cidl': 'Chlumec nad Cidlinou',
        'rychnov n kn': 'Rychnov nad Kněžnou',
        'roznov p r': 'Rožnov pod Radhoštěm',
        'roznov p radh': 'Rožnov pod Radhoštěm',
        'frenstat p r': 'Frenštát pod Radhoštěm',
        'frenstat p radh': 'Frenštát pod Radhoštěm',
        'rozmit p trems': 'Rožmitál pod Třemšínem',
        'rozmital p trems': 'Rožmitál pod Třemšínem',
        'bela p bezd': 'Bělá pod Bezdězem',
        'lipnik n bec': 'Lipník nad Bečvou',
        'lipnik n becvou': 'Lipník nad Bečvou',
        'skalice n svit': 'Skalice nad Svitavou',
        'skalice n svitavou': 'Skalice nad Svitavou',
        'kouty n des': 'Kouty nad Desnou',
        'hrusovany n jevis': 'Hrušovany nad Jevišovkou',
        'benesov n plouc': 'Benešov nad Ploučnicí',
        'plana n luz': 'Planá nad Lužnicí',
        'plana n luznici': 'Planá nad Lužnicí',
        'plana u m l': 'Planá u Mariánských Lázní',
        'plana u mar laz': 'Planá u Mariánských Lázní',
        'blatno u jes': 'Blatno u Jesenice',
        'luzna u rak': 'Lužná u Rakovníka',
        'benesov u pr': 'Benešov u Prahy',
        'roztoky u pr': 'Roztoky u Prahy',
        'mosty u jabl': 'Mosty u Jablunkova',
        'mosty u jablunk': 'Mosty u Jablunkova',
        'kamenny ujezd u c budejovic': 'Kamenný Újezd u Českých Budějovic',
        'hranice n m': 'Hranice na Moravě',
        'hranice na mor': 'Hranice na Moravě',
        'hranice na morave': 'Hranice na Moravě',
        'hranice na morave mesto': 'Hranice na Moravě město',
        'vyskov n m': 'Vyškov na Moravě',
        'vyskov na mor': 'Vyškov na Moravě',
        'vyskov na morave': 'Vyškov na Moravě',
        'zabreh n m': 'Zábřeh na Moravě',
        'zabreh na mor': 'Zábřeh na Moravě',
        'zabreh na morave': 'Zábřeh na Moravě',
        'dvur kral n l': 'Dvůr Králové nad Labem',
        'dvur kralove n l': 'Dvůr Králové nad Labem',
        'pardubice rosice n l': 'Pardubice-Rosice nad Labem',
        'lysa n l': 'Lysá nad Labem',
        'lysa n lab': 'Lysá nad Labem',
        'lysa n labem': 'Lysá nad Labem',
        'roudnice n l': 'Roudnice nad Labem',
        'roudnice n lab': 'Roudnice nad Labem',
        'roudnice n labem': 'Roudnice nad Labem',
        'brandys n l': 'Brandýs nad Labem',
        'brandys n labem': 'Brandýs nad Labem',
        'brandys n l st boleslav': 'Brandýs nad Labem-Stará Boleslav',
        'brandys n labem st boleslav': 'Brandýs nad Labem-Stará Boleslav',
        'kralupy n v': 'Kralupy nad Vltavou',
        'kralupy n vlt': 'Kralupy nad Vltavou',
        'hluboka n vlt': 'Hluboká nad Vltavou',
        'tyn n vlt': 'Týn nad Vltavou',
        'plzen jiz predm': 'Plzeň-Jižní Předměstí',
        'plzen doubr': 'Plzeň-Doubravka',
        'brno kral pole': 'Brno-Královo Pole',
        'brno ziden': 'Brno-Židenice',
        'brno chrl': 'Brno-Chrlice',
        'brno hor hersp': 'Brno-Horní Heršpice',
        'ostrava svin': 'Ostrava-Svinov',
        'ostrava kunc': 'Ostrava-Kunčice',
        'kladno roz': 'Kladno-Rozdělov',
        'kladno rozd': 'Kladno-Rozdělov',
        'kladno ostr': 'Kladno-Ostrovec',
        'praha smich': 'Praha-Smíchov',
        'praha vysoc': 'Praha-Vysočany',
        'praha vrsov': 'Praha-Vršovice',
        'praha holes': 'Praha-Holešovice',
        'praha holes zast': 'Praha-Holešovice zastávka',
        'praha host': 'Praha-Hostivař',
        'praha bech': 'Praha-Běchovice',
        'praha jinon': 'Praha-Jinonice',
        'praha zlic': 'Praha-Zličín',
        'praha cak': 'Praha-Čakovice',
        'praha hor poc': 'Praha-Horní Počernice',
        'praha dol mech': 'Praha-Dolní Měcholupy',
        'praha hor mech': 'Praha-Horní Měcholupy',
        'praha klan': 'Praha-Klánovice',
        'praha uhr': 'Praha-Uhříněves',
        'praha radot': 'Praha-Radotín',
        'praha zahr mesto': 'Praha-Zahradní Město',
        'praha masaryk n': 'Praha Masarykovo nádraží',
        'praha masarykovo n': 'Praha Masarykovo nádraží',
        'praha hl nadr': 'Praha hlavní nádraží',
        'kadan prun': 'Kadaň-Prunéřov',
        'kadan predm': 'Kadaň předměstí',
        'kral dvur': 'Králův Dvůr',
        'havl brod': 'Havlíčkův Brod',
        'h brod': 'Havlíčkův Brod',
        'jindr hradec': 'Jindřichův Hradec',
        'j hradec': 'Jindřichův Hradec',
        'hr kralove': 'Hradec Králové',
        'hr kralove hl n': 'Hradec Králové hlavní nádraží',
        'ml boleslav': 'Mladá Boleslav',
        'ml boleslav hl n': 'Mladá Boleslav hlavní nádraží',
        'ml boleslav m': 'Mladá Boleslav město',
        'st boleslav': 'Stará Boleslav',
        'st paka': 'Stará Paka',
        'n paka': 'Nová Paka',
        'n jicin': 'Nový Jičín',
        'n bydzov': 'Nový Bydžov',
        'n bor': 'Nový Bor',
        'val mezirici': 'Valašské Meziříčí',
        'valas mezirici': 'Valašské Meziříčí',
        'val klobouky': 'Valašské Klobouky',
        'vel mezirici': 'Velké Meziříčí',
        'v mezirici': 'Velké Meziříčí',
        'marian lazne': 'Mariánské Lázně',
        'mar lazne': 'Mariánské Lázně',
        'frant lazne': 'Františkovy Lázně',
        'karl vary': 'Karlovy Vary',
        'k vary': 'Karlovy Vary',
        'k vary dol n': 'Karlovy Vary dolní nádraží',
        'karl vary dol n': 'Karlovy Vary dolní nádraží',
        'c budejovice': 'České Budějovice',
        'c trebova': 'Česká Třebová',
        'c lipa': 'Česká Lípa',
        'c lipa hl n': 'Česká Lípa hlavní nádraží',
        'c lipa str': 'Česká Lípa střed',
        'c brod': 'Český Brod',
        'c krumlov': 'Český Krumlov',
        'c tesin': 'Český Těšín',
        'c velenice': 'České Velenice',
        'mor trebova': 'Moravská Třebová',
        'mor budejovice': 'Moravské Budějovice',
        'mor krumlov': 'Moravský Krumlov',
        'mor pisek': 'Moravský Písek',
        'mor beroun': 'Moravský Beroun',
        'vys myto': 'Vysoké Mýto',
        'vys myto m': 'Vysoké Mýto město',
        'vys myto mesto': 'Vysoké Mýto město',
        'zel brod': 'Železný Brod',
        'zel ruda': 'Železná Ruda',
        'zel ruda alzb': 'Železná Ruda-Alžbětín',
        'zel ruda alzbetin': 'Železná Ruda-Alžbětín',
        'zel ruda centrum': 'Železná Ruda centrum',
        'vys brod': 'Vyšší Brod',
        'hor dvoriste': 'Horní Dvořiště',
        'hor lidec': 'Horní Lideč',
        'hor cerekev': 'Horní Cerekev',
        'dol lipka': 'Dolní Lipka',
        'dol poustevna': 'Dolní Poustevna',
        'dol dvoriste': 'Dolní Dvořiště',
        'breclav predn': 'Břeclav přednádraží',
        'prostejov mist n': 'Prostějov místní nádraží',
        'mikulasovice dol n': 'Mikulášovice dolní nádraží',
        'litomerice hor n': 'Litoměřice horní nádraží',
        'litomerice dol n': 'Litoměřice dolní nádraží',
        'wr neustadt': 'Wiener Neustadt',
        'wr neustadt hbf': 'Wiener Neustadt Hauptbahnhof',
        'wr neudorf': 'Wiener Neudorf',
        'kyjev pas': 'Kyjev-Pasažyrskyj',
        'kyiv pas': 'Kyjev-Pasažyrskyj'
    };

    // Známé přípony stanic, které oddělíme, aby se základní město mohlo snadno najít ve slovníku / CIS JŘ
    const KNOWN_SUFFIX_RULES = [
        { re: /\s+ji[žz]\.\s*zast\.?$/i, exp: 'jižní zastávka' },
        { re: /\s+sev\.\s*zast\.?$/i, exp: 'severní zastávka' },
        { re: /\s+sev\.\s*n[áa]st\.?$/i, exp: 'severní nástupiště' },
        { re: /\s+ji[žz]\.\s*n[áa]st\.?$/i, exp: 'jižní nástupiště' },
        { re: /\s+n[áa]st\.?$/i, exp: 'nástupiště' },
        { re: /\s+hl\.\s*n[áa]dr\.?$/i, exp: 'hlavní nádraží' },
        { re: /\s+hl\.\s*n\.?$/i, exp: 'hlavní nádraží' },
        { re: /\s+dol\.\s*n[áa]dr\.?$/i, exp: 'dolní nádraží' },
        { re: /\s+dol\.\s*n\.?$/i, exp: 'dolní nádraží' },
        { re: /\s+hor\.\s*n[áa]dr\.?$/i, exp: 'horní nádraží' },
        { re: /\s+hor\.\s*n\.?$/i, exp: 'horní nádraží' },
        { re: /\s+m[íi]st\.\s*n[áa]dr\.?$/i, exp: 'místní nádraží' },
        { re: /\s+m[íi]st\.\s*n\.?$/i, exp: 'místní nádraží' },
        { re: /\s+masaryk(?:ovo)?\.\s*n\.?$/i, exp: 'Masarykovo nádraží' },
        { re: /\s+p[řr]edn\.?$/i, exp: 'přednádraží' },
        { re: /\s+p[řr]edm\.?$/i, exp: 'předměstí' },
        { re: /\s+zast\.?$/i, exp: 'zastávka' },
        { re: /\s+st[řr]\.$/i, exp: 'střed' },
        { re: /\s+v[ýy]ch\.$/i, exp: 'východ' },
        { re: /\s+z[áa]p\.$/i, exp: 'západ' },
        { re: /\s+sev\.$/i, exp: 'sever' },
        { re: /\s+ji[žz]\.$/i, exp: 'jižní' },
        { re: /\s+m\.$/i, exp: 'město' },
        { re: /\s+l[áa]z\.$/i, exp: 'lázně' },
        { re: /\s+centrum$/i, exp: 'centrum' },
        { re: /\s+m[ěe]sto$/i, exp: 'město' }
    ];

    // Vyhledá plný název zkrácené stanice v CIS JŘ (Cloudflare Worker) i v seznamu stanic SŽ
    function resolveAbbrevFromSzMemory(raw) {
        if (!raw) return '';
        const lookupKey = normalizeStationLookupKey(raw);
        if (workerStationPairs[lookupKey]) {
            return workerStationPairs[lookupKey];
        }

        const pool = [];
        if (workerFullStations.length > 0) {
            for (const name of workerFullStations) pool.push(name);
        }
        if (Array.isArray(state.szMemory) && state.szMemory.length > 0) {
            for (const st of state.szMemory) {
                if (st && st.name) pool.push(st.name);
            }
        }
        if (pool.length < 15) return '';

        const spaced = String(raw)
            .replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1')
            .replace(/\s+/g, ' ')
            .trim();
        const tokens = spaced.split(/[\s\-,\/()]+/).filter(Boolean);
        if (tokens.length === 0) return '';

        const parsedTokens = tokens.map(t => ({
            isAbbrev: t.endsWith('.'),
            norm: stripDiacritics(t.replace(/\.+$/, ''))
        })).filter(t => t.norm.length > 0);
        if (parsedTokens.length === 0) return '';
        // Krátký jednoslovný fragment (např. "Pas.", "St.", "Dol.") nikdy nepárovat proti celým obcím v CIS JŘ (jinak "Pas." -> "Paskov")
        if (parsedTokens.length === 1 && parsedTokens[0].isAbbrev && parsedTokens[0].norm.length < 4) {
            return '';
        }

        const dotFreeCandidates = [];
        const anyCandidates = [];
        const seen = new Set();

        for (const candName of pool) {
            if (!candName || seen.has(candName)) continue;
            seen.add(candName);

            const candTokens = candName
                .replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1')
                .split(/[\s\-,\/()]+/)
                .map(t => stripDiacritics(t.replace(/\.+$/, '')))
                .filter(Boolean);

            if (candTokens.length !== parsedTokens.length) continue;

            let allMatch = true;
            for (let i = 0; i < parsedTokens.length; i++) {
                const pt = parsedTokens[i];
                const ct = candTokens[i];
                if (pt.isAbbrev) {
                    if (!ct.startsWith(pt.norm)) { allMatch = false; break; }
                } else {
                    if (ct !== pt.norm && !(pt.norm.length >= 4 && ct.startsWith(pt.norm))) {
                        allMatch = false;
                        break;
                    }
                }
            }
            if (allMatch) {
                if (!candName.includes('.')) dotFreeCandidates.push(candName);
                else anyCandidates.push(candName);
            }
        }

        if (dotFreeCandidates.length === 1) return dotFreeCandidates[0];
        if (dotFreeCandidates.length > 1) {
            // Upřednostnit typické železniční shody (hlavní nádraží, nad, staré, nové, české)
            const score = (name) => {
                const low = stripDiacritics(name);
                let s = 0;
                if (low.includes(' hlavni nadrazi')) s += 4;
                if (low.includes(' nad ')) s += 3;
                if (low.includes(' pod ')) s += 2;
                if (low.includes(' cesk')) s += 2;
                if (low.includes('predmesti') || low.includes('zastavka')) s += 1;
                return s;
            };
            dotFreeCandidates.sort((a, b) => score(b) - score(a) || a.length - b.length);
            return dotFreeCandidates[0];
        }
        return anyCandidates[0] || '';
    }

    // Základní převod jednoho názvu (po rozdělení úseků a odlepení známých přípon)
    function expandSingleCzechStation(raw, allowSplitHyphen = true) {
        let cs = String(raw || '').replace(/\s+/g, ' ').trim();
        if (!cs) return '';

        // 0) Odstranění technických kódů v závorkách např. (CZ), (D), (DB)
        cs = cs.replace(/\s*\((?:CZ|D|DB|A|AT|ÖBB|OBB|CH|SBB|PL|PKP|SK|ZSSK|H|HU|MÁV|MAV|DK|DSB|SE|SJ|NL|NS|B|BE|SNCB|HR|HŽ|HZ|SLO|SI|I|IT|FS|F|FR|SNCF|UA|UZ)\)\s*/gi, ' ').replace(/\s+/g, ' ').trim();

        // 1) Doplnění chybějících mezer za tečkami ("ST.MĚSTO U UH.H." -> "ST. MĚSTO U UH. H.")
        cs = cs.replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1').replace(/\s+/g, ' ').trim();

        // 2) Přesný slovník (nejednoznačné i běžné zkratky)
        const lookupKey = normalizeStationLookupKey(cs);
        if (EXACT_STATION_EXPANSIONS[lookupKey]) {
            return EXACT_STATION_EXPANSIONS[lookupKey];
        }
        if (workerStationPairs[lookupKey]) {
            return workerStationPairs[lookupKey];
        }

        // 3) Odlepení známé přípony (např. "Č. Budějovice již. zast." -> "Č. Budějovice" + "jižní zastávka")
        for (const sfx of KNOWN_SUFFIX_RULES) {
            const m = cs.match(sfx.re);
            if (m && m.index > 1) {
                const base = cs.slice(0, m.index).trim();
                const expandedBase = expandSingleCzechStation(base, true);
                return `${expandedBase} ${sfx.exp}`.replace(/\s+/g, ' ').trim();
            }
        }

        // 4) Dohledání plného oficiálního názvu v CIS JŘ / SŽ seznamu (jen na celém názvu, nikdy na odtržené půlce za pomlčkou)
        if (allowSplitHyphen && cs.includes('.')) {
            const fromList = resolveAbbrevFromSzMemory(cs);
            if (fromList && !fromList.includes('.')) {
                return fromList;
            }
            if (fromList) {
                cs = fromList.replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1').trim();
            }
        }

        // 5) Složené názvy s pomlčkou bez mezer ("Brandýs n. Labem-St. Boleslav", "Ústí n. L.-Střekov")
        if (allowSplitHyphen && cs.includes('-') && cs.includes('.')) {
            const hyphenParts = cs.split(/\s*-\s*/).map(p => p.trim()).filter(Boolean);
            if (hyphenParts.length >= 2) {
                return hyphenParts.map(p => expandSingleCzechStation(p, false)).join('-');
            }
        }

        // 6) Unicode-bezpečná pravidlová expanze (žádné ASCII \b chyby, žádné zdvojení přípon!)
        const rules = [
            ['HL\\.\\s*N[ÁA]DR\\.?', 'hlavní nádraží'],
            ['HL\\.\\s*N\\.?', 'hlavní nádraží'],
            ['MASARYK(?:OVO)?\\.\\s*N[ÁA]DR\\.?', 'Masarykovo nádraží'],
            ['MASARYK(?:OVO)?\\.\\s*N\\.?', 'Masarykovo nádraží'],
            ['DOL\\.\\s*N[ÁA]DR\\.?', 'dolní nádraží'],
            ['DOL\\.\\s*N\\.?', 'dolní nádraží'],
            ['HOR\\.\\s*N[ÁA]DR\\.?', 'horní nádraží'],
            ['HOR\\.\\s*N\\.?', 'horní nádraží'],
            ['M[ÍI]ST\\.\\s*N[ÁA]DR\\.?', 'místní nádraží'],
            ['M[ÍI]ST\\.\\s*N\\.?', 'místní nádraží'],
            ['U\\s+UH\\.\\s*HRAD\\.?', 'u Uherského Hradiště'],
            ['U\\s+UH\\.\\s*HR\\.?', 'u Uherského Hradiště'],
            ['U\\s+UH\\.\\s*H\\.?', 'u Uherského Hradiště'],
            ['UH\\.\\s*HRAD\\.?', 'Uherské Hradiště'],
            ['UH\\.\\s*HRADI[ŠS]T[ĚE]', 'Uherské Hradiště'],
            ['UH\\.\\s*BROD', 'Uherský Brod'],
            ['UH\\.\\s*OSTROH', 'Uherský Ostroh'],
            ['ZAHR\\.\\s*M[ĚE]STO', 'Zahradní Město'],
            ['VALA[ŠS]\\.', 'Valašské'],
            ['VAL\\.', 'Valašské'],
            ['VEL\\.', 'Velké'],
            ['MARI[ÁA]N\\.', 'Mariánské'],
            ['MAR\\.', 'Mariánské'],
            ['FRANT\\.', 'Františkovy'],
            ['KARL\\.\\s*VARY', 'Karlovy Vary'],
            ['K\\.\\s*VARY', 'Karlovy Vary'],
            ['ML\\.\\s*BOLESLAV', 'Mladá Boleslav'],
            ['HR\\.\\s*KR[ÁA]LOV[ÉE]', 'Hradec Králové'],
            ['DV[ŮU]R\\s+KR[ÁA]L\\.', 'Dvůr Králové'],
            ['HAVL\\.\\s*BROD', 'Havlíčkův Brod'],
            ['H\\.\\s*BROD', 'Havlíčkův Brod'],
            ['JIND[ŘR]\\.\\s*HRADEC', 'Jindřichův Hradec'],
            ['J\\.\\s*HRADEC', 'Jindřichův Hradec'],
            ['ST\\.\\s*M[ĚE]STO', 'Staré Město'],
            ['ST\\.\\s*BOLESLAV', 'Stará Boleslav'],
            ['ST\\.\\s*PAKA', 'Stará Paka'],
            ['N\\.\\s*M[ĚE]STO', 'Nové Město'],
            ['N\\.\\s*PAKA', 'Nová Paka'],
            ['VYS\\.\\s*M[ÝY]TO', 'Vysoké Mýto'],
            ['VYS\\.\\s*BROD', 'Vyšší Brod'],
            ['[ŽZ]EL\\.\\s*BROD', 'Železný Brod'],
            ['[ŽZ]EL\\.\\s*RUDA', 'Železná Ruda'],
            ['[ČC]\\.\\s*BUD[ĚE]JOVICE', 'České Budějovice'],
            ['[ČC]\\.\\s*BUD[ĚE]JOVIC', 'Českých Budějovic'],
            ['[ČC]\\.\\s*T[ŘR]EBOV[ÁA]', 'Česká Třebová'],
            ['[ČC]\\.\\s*L[ÍI]PA', 'Česká Lípa'],
            ['[ČC]\\.\\s*BROD', 'Český Brod'],
            ['[ČC]\\.\\s*KRUMLOV', 'Český Krumlov'],
            ['[ČC]\\.\\s*T[ĚE][ŠS][ÍI]N', 'Český Těšín'],
            ['[ČC]\\.\\s*VELENICE', 'České Velenice'],
            ['DOL\\.\\s*DVO[ŘR]I[ŠS]T[ĚE]', 'Dolní Dvořiště'],
            ['HOR\\.\\s*DVO[ŘR]I[ŠS]T[ĚE]', 'Horní Dvořiště'],
            ['DOL\\.', 'dolní'],
            ['HOR\\.', 'horní'],
            // Říční a geografické predložky – nejprve explicitní tvary, pak jednopísmenné
            ['NA\\s+MOR\\.?', 'na Moravě'],
            ['N\\.\\s*MOR\\.?', 'na Moravě'],
            ['N\\.\\s*M\\.', 'na Moravě'],
            ['VE\\s+SL\\.?', 've Slezsku'],
            ['V\\s+[ČC]\\.', 'v Čechách'],
            ['N\\.\\s*LAB\\.?', 'nad Labem'],
            ['N\\.\\s*L\\.?', 'nad Labem'],
            ['N\\.\\s*LU[ŽZ]\\.?', 'nad Lužnicí'],
            ['N\\.\\s*VLT\\.?', 'nad Vltavou'],
            ['N\\.\\s*V\\.', 'nad Vltavou'],
            ['N\\.\\s*OH[ŘR][ÍI]', 'nad Ohří'],
            ['N\\.\\s*ORL\\.?', 'nad Orlicí'],
            ['N\\.\\s*CIDL\\.?', 'nad Cidlinou'],
            ['N\\.\\s*BE[ČC]\\.?', 'nad Bečvou'],
            ['N\\.\\s*DES\\.?', 'nad Desnou'],
            ['N\\.\\s*NISOU', 'nad Nisou'],
            ['N\\.\\s*N\\.', 'nad Nisou'],
            ['N\\.\\s*S[ÁA]Z\\.?', 'nad Sázavou'],
            ['N\\.\\s*S\\.', 'nad Sázavou'],
            ['N\\.\\s*MET\\.?', 'nad Metují'],
            ['N\\.\\s*JIZ\\.?', 'nad Jizerou'],
            ['N\\.\\s*OSL\\.?', 'nad Oslavou'],
            ['N\\.\\s*OSTR\\.?', 'nad Ostravicí'],
            ['N\\.\\s*PLOU[ČC]\\.?', 'nad Ploučnicí'],
            ['N\\.\\s*JEVI[ŠS]\\.?', 'nad Jevišovkou'],
            ['N\\.\\s*SVIT\\.?', 'nad Svitavou'],
            ['N\\.\\s*KN\\.?', 'nad Kněžnou'],
            ['P\\.\\s*RADH\\.?', 'pod Radhoštěm'],
            ['P\\.\\s*R\\.', 'pod Radhoštěm'],
            ['P\\.\\s*O\\.', 'pod Orlicí'],
            ['P\\.\\s*BEZD\\.?', 'pod Bezdězem'],
            ['P\\.\\s*T[ŘR]EM[ŠS]\\.?', 'pod Třemšínem'],
            ['P\\.\\s*BRDY', 'pod Brdy'],
            ['U\\s+PR\\.?', 'u Prahy'],
            ['U\\s+BR\\.?', 'u Brna'],
            ['U\\s+MAR\\.\\s*L[ÁA]Z\\.?', 'u Mariánských Lázní'],
            ['U\\s+JES\\.?', 'u Jesenice'],
            ['U\\s+RAK\\.?', 'u Rakovníka'],
            ['U\\s+JABLUNK\\.?', 'u Jablunkova'],
            // Přídavná jména s povinnou tečkou (nikdy nenaruší "Moravě")
            ['MOR\\.', 'Moravské'],
            ['P[ŘR]EDN\\.', 'přednádraží'],
            ['P[ŘR]EDM\\.', 'předměstí'],
            ['ZAST\\.', 'zastávka'],
            ['ST[ŘR]\\.', 'střed'],
            ['V[ÝY]CH\\.', 'východ'],
            ['Z[ÁA]P\\.', 'západ'],
            ['SEV\\.', 'sever'],
            ['JI[ŽZ]\\.', 'jižní'],
            ['L[ÁA]Z\\.', 'lázně'],
            ['N[ÁA]DR\\.', 'nádraží'],
            ['M\\.', 'město'],
            ['PAS\\.', 'Pasažyrskyj']
        ];

        for (const [pat, repl] of rules) {
            cs = replaceCsToken(cs, pat, repl);
        }

        // Dořešit osamocené "n." před celým názvem řeky ("Ostrov n. Ohří" -> "Ostrov nad Ohří", "Světlá n. Sázavou" -> "Světlá nad Sázavou")
        cs = replaceCsToken(cs, 'n\\.(?=\\s+(?:Labem|Vltavou|Ohří|Orlicí|Cidlinou|Bečvou|Desnou|Nisou|Sázavou|Metují|Jizerou|Oslavou|Ostravicí|Lužnicí|Svitavou|Dyjí|Opavou|Olší|Ploučnicí|Jevišovkou|Kněžnou|Mží|Berounkou|Bílinou|Úhlavou|Radbuzou|Otavou|Svratkou|Jihlavou|Moravici))', 'nad');
        cs = replaceCsToken(cs, 'p\\.(?=\\s+(?:Radhoštěm|Orlicí|Bezdězem|Třemšínem|Brdy|Krkonoši|Jeseníky|Troskami|Ještědem|Blaníkem|Boubínem))', 'pod');

        cs = cs.replace(/\s+/g, ' ').trim();
        let out = toNaturalCase(cs);

        // Uvést obecné přívlastky zpět na malá písmena (Unicode-bezpečně!)
        const lowerPhrases = [
            ['Hlavní Nádraží', 'hlavní nádraží'],
            ['Masarykovo Nádraží', 'Masarykovo nádraží'],
            ['Dolní Nádraží', 'dolní nádraží'],
            ['Horní Nádraží', 'horní nádraží'],
            ['Místní Nádraží', 'místní nádraží'],
            ['Přednádraží', 'přednádraží'],
            ['Předměstí', 'předměstí'],
            ['Město', 'město'],
            ['Centrum', 'centrum'],
            ['Střed', 'střed'],
            ['Východ', 'východ'],
            ['Západ', 'západ'],
            ['Sever', 'sever'],
            ['Zastávka', 'zastávka'],
            ['Lázně', 'lázně'],
            ['Zahradní město', 'Zahradní Město'],
            ['Nové město', 'Nové Město'],
            ['Staré město', 'Staré Město']
        ];
        for (const [pat, repl] of lowerPhrases) {
            out = replaceCsCaseWord(out, pat, repl);
        }
        // Zachovat velké písmeno ve "Jižní Předměstí" a "Mariánské Lázně" / "Františkovy Lázně"
        out = out.replace(/Mariánské lázně/gi, 'Mariánské Lázně')
                 .replace(/Františkovy lázně/gi, 'Františkovy Lázně')
                 .replace(/Jižní předměstí/gi, 'Jižní Předměstí')
                 .replace(/\s*-\s*město$/i, '-město');

        // Vratná oprava na začátku věty u jednoslovných jmen apod.
        return out.replace(/^\s+|\s+$/g, '');
    }

    // Rozbalí jednotlivou stanici i celý úsek ("Praha hl. n. – Ústí n. L. hl. n.")
    function expandCzechStationName(raw) {
        const str = String(raw || '').replace(/\s+/g, ' ').trim();
        if (!str) return '';
        if (/\s*[—–]\s*|\s+-\s+/.test(str)) {
            return str
                .split(/\s*[—–]\s*|\s+-\s+/)
                .map(p => expandSingleCzechStation(p, true))
                .filter(Boolean)
                .join(' – ');
        }
        return expandSingleCzechStation(str, true);
    }

    const FOREIGN_TAG_STRIP_RE = /\s*\((?:CZ|D|DB|A|AT|ÖBB|OBB|CH|SBB|PL|PKP|SK|ZSSK|H|HU|MÁV|MAV|DK|DSB|SE|SJ|NL|NS|B|BE|SNCB|HR|HŽ|HZ|SLO|SI|I|IT|FS|F|FR|SNCF|UA|UZ)\)\s*/gi;

    const DE_COMMON_ABBREVS = [
        ['GDR', ''],
        ['HBF\\.?', 'Hauptbahnhof'],
        ['HB\\.?', 'Hauptbahnhof'],
        ['BHF\\.?|BF\\.?', 'Bahnhof'],
        ['ST\\.', 'Sankt'],
        ['a\\.?\\s*M\\.?', 'am Main'],
        ['a\\.?\\s*d\\.?', 'an der'],
        ['i\\.?\\s*V\\.?', 'im Vogtland'],
        ['i\\.?\\s*B\\.?', 'im Breisgau']
    ];

    // Úsporná deklarativní tabulka pro 14 evropských zemí (DE, AT, CH, PL, SK, HU, DK, SE, NL, BE, HR, SI, IT, FR)
    const FOREIGN_PROFILES = [
        {
            id: 'DK', lang: 'da-DK', fallbackLang: 'de-DE',
            tag: /\((?:DK|DSB)\)/i,
            uniqueChars: /[øæ]/i,
            markers: /\b(?:københavn|kobenhavn|kbh\.?|aarhus|odense|kolding|padborg|fredericia|ringsted|roskilde|aalborg|esbjerg|helsingor|helsingør)(?=$|[^a-z0-9])/i,
            abbrevs: [
                ['K[øo]b\\.?\\s*H\\.?', 'København Hovedbanegård'],
                ['Kbh\\.?\\s*H\\.?', 'København Hovedbanegård'],
                ['K[øo]benhavn\\s+H\\.?', 'København Hovedbanegård'],
                ['Aarhus\\s+H\\.?', 'Aarhus Hovedbanegård'],
                ['H\\.?$', 'Hovedbanegård']
            ]
        },
        {
            id: 'SE', lang: 'sv-SE', fallbackLang: 'de-DE',
            tag: /\((?:SE|SJ)\)/i,
            markers: /\b(?:stockholm|malmo|malmö|goteborg|göteborg|lund|uppsala|helsingborg|linkoping|norrkoping|trelleborg|hassleholm|vasteras|alvesta)\b/i,
            abbrevs: [
                ['C\\.?$', 'Central']
            ]
        },
        {
            id: 'HU', lang: 'hu-HU',
            tag: /\((?:H|HU|M[ÁA]V)\)/i,
            uniqueChars: /[őű]/i,
            markers: /\b(?:pu\.|p\.?\s*u\.|palyaudvar|budapest|gyor|szob|vac|nagymaros|kelenfold|keleti|nyugati|deli|hegyeshalom|debrecen|miskolc|szeged)(?=$|[^a-z0-9])/i,
            abbrevs: [
                ['NYUGATI\\s*(?:PU\\.?)?', 'Nyugati pályaudvar'],
                ['N\\.\\s*PU\\.?', 'Nyugati pályaudvar'],
                ['NY\\.?', 'Nyugati pályaudvar'],
                ['KELETI\\s*(?:PU\\.?)?', 'Keleti pályaudvar'],
                ['D[ÉE]LI\\s*(?:PU\\.?)?', 'Déli pályaudvar'],
                ['(?:P\\.?\\s*U\\.?|PU\\.?)', 'pályaudvar'],
                ['SZT\\.?', 'Szent']
            ],
            post: (s) => s.replace(/Pályaudvar/g, 'pályaudvar')
        },
        {
            id: 'PL', lang: 'pl-PL',
            tag: /\((?:PL|PKP)\)/i,
            uniqueChars: /[ąęłńśźż]/i,
            markers: /\b(?:warszawa|krakow|wroclaw|katowice|gdynia|gdansk|przemysl|chalupki|zebrzydowice|miedzylesie|szklarska|terespol|poznan|szczecin|lublin|lodz|bydgoszcz|opole|gliwice|czestochowa|zakopane|rybnik|kudowa|wodzis[łl]aw)\b/i,
            abbrevs: [
                ['Wodzis[łl]aw\\s+[SŚ]l\\.?', 'Wodzisław Śląski'],
                ['Gdynia\\s+G[łl]\\.?', 'Gdynia Główna'],
                ['G[łl]\\.?', 'Główny'],
                ['Centr\\.?', 'Centralna'],
                ['Wsch\\.?', 'Wschodnia'],
                ['Zach\\.?', 'Zachodnia'],
                ['P[łl]d\\.?', 'Południe'],
                ['P[łl]n\\.?', 'Północ'],
                ['Zdr\\.?', 'Zdrój'],
                ['Osob\\.?', 'Osobowy']
            ]
        },
        {
            id: 'SK', lang: 'sk-SK',
            tag: /\((?:SK|ZSSK)\)/i,
            uniqueChars: /[ôľĺŕ]/i,
            markers: /\b(?:hl\.\s*st\.?|bratislava|kosice|zilina|puchov|poprad|trencin|trnava|banska\s+(?:bystrica|stiavnica)|zvolen|humenne|presov|kuty|cadca|sturovo|nove\s+zamky|nove\s+mesto\s+n\.?\s*vahom|vrutky|ruzomberok|liptovsky|spisska|kysak|skalica|nitra|komarno|galanta|piestany|n\.?\s*(?:vahom|hronom|hornadom))(?=$|[^a-z0-9])/i,
            abbrevs: [
                ['hl\\.\\s*(?:st|n)\\.?', 'hlavná stanica'],
                ['n\\.\\s*V[áa]h(?:om)?\\.?', 'nad Váhom'],
                ['n\\.\\s*Hron(?:om)?\\.?', 'nad Hronom'],
                ['n\\.\\s*Horn[áa]d(?:om)?\\.?', 'nad Hornádom'],
                ['predm\\.?', 'predmestie'],
                ['zast\\.?', 'zastávka']
            ],
            post: (s) => s.replace(/Hlavná Stanica/gi, 'hlavná stanica')
        },
        {
            id: 'HR', lang: 'hr-HR', fallbackLang: 'cs-CZ',
            tag: /\((?:HR|H[ŽZ])\)/i,
            uniqueChars: /[đ]/i,
            markers: /\b(?:zagreb|split|rijeka|ogulin|osijek|karlovac|zadar|pula|vinkovci|slavonski\s+brod|koprivnica|gl\.\s*kol\.?|kolodvor)(?=$|[^a-z0-9])/i,
            abbrevs: [
                ['Gl\\.\\s*kol\\.?', 'Glavni kolodvor'],
                ['Gl\\.\\s*k\\.?', 'Glavni kolodvor']
            ],
            post: (s) => s.replace(/Glavni Kolodvor/gi, 'Glavni kolodvor')
        },
        {
            id: 'SI', lang: 'sl-SI', fallbackLang: 'cs-CZ',
            tag: /\((?:SLO|SI)\)/i,
            markers: /\b(?:ljubljana|maribor|koper|celje|zidani\s+most|dobova|postojna|divaca|pragersko|ptuj|kranj)\b/i,
            abbrevs: []
        },
        {
            id: 'IT', lang: 'it-IT',
            tag: /\((?:I|IT|FS)\)/i,
            markers: /\b(?:trieste|venezia|milano|udine|bolzano|verona|brennero|torino|roma|bologna|firenze|padova|genova|napoli|tarvisio|c\.le|p\.n\.|p\.g\.|s\.\s*lucia)(?=$|[^a-z0-9])/i,
            abbrevs: [
                ['C\\.\\s*le\\.?', 'Centrale'],
                ['Centr\\.?', 'Centrale'],
                ['S\\.(?=\\s+(?:Lucia|Maria|Margherita|Chiara|Caterina|Giulia))', 'Santa'],
                ['S\\.', 'San'],
                ['P\\.\\s*N\\.?', 'Porta Nuova'],
                ['P\\.\\s*G\\.?', 'Porta Garibaldi']
            ]
        },
        {
            id: 'NL', lang: 'nl-NL',
            tag: /\((?:NL|NS)\)/i,
            markers: /\b(?:amsterdam|rotterdam|utrecht|deventer|amersfoort|roosendaal|den\s+haag|eindhoven|arnhem|hengelo|zwolle|schiphol|centraal)\b/i,
            abbrevs: [
                ['C\\.?\\s*S\\.?', 'Centraal'],
                ['Centr\\.?', 'Centraal']
            ]
        },
        {
            id: 'BE', lang: 'nl-BE', fallbackLang: 'nl-NL',
            tag: /\((?:B|BE|SNCB)\)/i,
            markers: /\b(?:brussel|bruxelles|antwerpen|gent|brugge|liege|namur|charleroi|leuven|oostende|mechelen)\b/i,
            langFor: (ascii) => /\b(?:bruxelles|liege|namur|charleroi|midi|nord)\b/i.test(ascii) ? 'fr-BE' : 'nl-BE',
            fallbackFor: (ascii) => /\b(?:bruxelles|liege|namur|charleroi|midi|nord)\b/i.test(ascii) ? 'fr-FR' : 'nl-NL',
            abbrevs: [
                ['Centr\\.?', 'Centraal'],
                ['St\\.', 'Sint']
            ]
        },
        {
            id: 'FR', lang: 'fr-FR',
            tag: /\((?:F|FR|SNCF)\)/i,
            uniqueChars: /[çœ]/i,
            markers: /\b(?:paris|strasbourg|mulhouse|lyon|marseille|metz|nancy|lille|bordeaux|toulouse|nice|nantes|colmar|gare\s+de)\b/i,
            abbrevs: [
                ['St\\.', 'Saint'],
                ['Ste\\.', 'Sainte']
            ]
        },
        {
            id: 'CH', lang: 'de-CH', fallbackLang: 'de-DE',
            tag: /\((?:CH|SBB)\)/i,
            markers: /\b(?:zurich|zuerich|basel|bern|genf|geneve|luzern|lausanne|chur|winterthur|interlaken|st\.?\s*gallen|sbb)\b|\bhb\b/i,
            abbrevs: DE_COMMON_ABBREVS
        },
        {
            id: 'AT', lang: 'de-AT', fallbackLang: 'de-DE',
            tag: /\((?:A|AT|ÖBB|OBB)\)/i,
            markers: /\b(?:wien|wr\.?\s*neu(?:stadt|dorf)|wiener\s+neustadt|graz|linz|salzburg|villach|innsbruck|st\.?\s*polten|bruck\s+(?:a\.?\s*d\.?|an\s+der)\s+mur|klagenfurt|feldkirch|bregenz|amstetten|semmering|modling|wels|steyr|kufstein|leoben|gmund|marchegg|hohenau|retz|summerau|laa\s+an\s+der\s+thaya|waidhofen\s+an\s+der\s+thaya)\b/i,
            abbrevs: [
                ['FRANZ\\.?\\s*J\\.?\\s*BF\\.?', 'Franz-Josefs-Bahnhof'],
                ['WR\\.', 'Wiener'],
                ...DE_COMMON_ABBREVS
            ]
        },
        {
            id: 'DE', lang: 'de-DE',
            tag: /\((?:D|DB)\)/i,
            uniqueChars: /ß/i,
            fallbackChars: /[äöü]/i,
            markers: /\b(?:hbf\.?|bhf\.?|bf\.|i\.?\s*[vb]\.|a\.?\s*[md]\.|berlin|dresden|munchen|muenchen|hamburg|leipzig|nurnberg|nuernberg|passau|frankfurt|stuttgart|koln|koeln|dusseldorf|hannover|bremen|bad\s+[a-z]+|zittau|gorlitz|goerlitz|schwandorf|regensburg|marktredwitz|hof|kiel|flensburg|grunewald|altona|ostbahnhof|westbahnhof|sudkreuz|chemnitz|erfurt|halle|magdeburg|rostock|warnemunde|furth\s+im\s+wald|johanngeorgenstadt|bayerisch\s+eisenstein)(?=$|[^a-z0-9])|(?:dorf|hausen|heim|bach|bruck|kirchen|munde|buttel|reuth|walde|stetten)\b/i,
            abbrevs: DE_COMMON_ABBREVS
        }
    ];

    // Rozpozná zahraniční stanici ve 4 krocích: 1. značka v závorce -> 2. unikátní znaky -> 3. markery/přípony -> 4. sdílené přehlásky (äöü)
    const CZECH_EXONYM_RE = /^(?:berlín|budapešť|vídeň|drážďany|kodaň|varšava|paříž|mnichov|norimberk|řezno|lipsko|curych|basilej|benátky|řím|milán|záhřeb|lublaň|štýrský\s+hradec|linec|salcburk|krakov|vratislav|štětín|poznaň|katovice)(?:\s+(?:hl\.|hlavní|zast\.).*)?$/i;

    function resolveForeignStation(part) {
        const raw = String(part || '').trim();
        if (!raw || CZECH_EXONYM_RE.test(raw)) return null;
        const ascii = stripDiacritics(raw);

        const prof = FOREIGN_PROFILES.find(p => p.tag.test(raw))
            || FOREIGN_PROFILES.find(p => p.uniqueChars && p.uniqueChars.test(raw))
            || FOREIGN_PROFILES.find(p => p.markers.test(ascii))
            || FOREIGN_PROFILES.find(p => p.fallbackChars && p.fallbackChars.test(raw))
            || (/[å]/i.test(raw) ? FOREIGN_PROFILES.find(p => p.id === 'DK') : null);

        if (!prof) return null;

        let text = raw
            .replace(FOREIGN_TAG_STRIP_RE, ' ')
            .replace(new RegExp(`\\.([${CS_WORD_CHAR}])`, 'g'), '. $1');

        for (const [pat, repl] of prof.abbrevs) {
            text = replaceCsToken(text, pat, repl);
        }

        text = toNaturalCase(text.replace(/\((tief|oben|hoch)\)/gi, '$1').replace(/\s+/g, ' ').trim());
        if (prof.post) text = prof.post(text);

        const lang = prof.langFor ? prof.langFor(ascii) : prof.lang;
        const fallbackLang = prof.fallbackFor ? prof.fallbackFor(ascii) : (prof.fallbackLang || null);

        return { id: prof.id, text, lang, fallbackLang };
    }

    function formatStationSegments(rawStation, useForeign = true, finalIntonation = 'rising') {
        const parts = String(rawStation || '').split(/\s*\/\s*/).map(p => p.trim()).filter(Boolean);
        const chunks = [];

        parts.forEach((part, idx) => {
            const isLast = idx === parts.length - 1;
            const intonation = isLast ? finalIntonation : 'flat';

            const segProsody = (isLast && finalIntonation === 'rising') ? 'dest_rising' : 'direction';
            const foreign = resolveForeignStation(part);
            if (foreign) {
                chunks.push({
                    text: foreign.text,
                    lang: useForeign ? foreign.lang : 'cs-CZ',
                    fallbackLang: useForeign ? foreign.fallbackLang : null,
                    prosody: segProsody,
                    intonation,
                    pauseAfterMs: isLast ? 65 : 40
                });
                if (!isLast) chunks.push({ text: 'a', lang: 'cs-CZ', prosody: 'direction', intonation: 'flat', pauseAfterMs: 30 });
                return;
            }

            chunks.push({
                text: expandCzechStationName(part),
                lang: 'cs-CZ',
                prosody: segProsody,
                intonation,
                pauseAfterMs: isLast ? 65 : 40
            });
            if (!isLast) chunks.push({ text: 'a', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 30 });
        });

        return chunks;
    }

    // Detekce náhradní autobusové dopravy (nástupiště BUS/NAD nebo trasa "NÁHRADNÍ DOPRAVA — ALTERNATE TRANSPORT")
    const NAD_VIA_NOISE_RE = /^(?:náhradní\s+(?:autobusová\s+)?doprava|alternate\s+transport|replacement\s+bus|rail\s+replacement\s+bus|bus\s+replacement|nad)$/i;

    function isReplacementBusTrain(train) {
        if (!train) return false;
        const plat = String(train.platform || '').trim().toUpperCase();
        if (/^(?:BUS|NAD|AUT|AUTOBUS)$/.test(plat)) return true;
        const viaText = [
            train.fullVia || '',
            train.via || '',
            ...(Array.isArray(train.viaAll) ? train.viaAll : [])
        ].join(' ');
        return /náhradní\s+(?:autobusová\s+)?doprava|alternate\s+transport|replacement\s+bus/i.test(viaText);
    }

    function formatCategorySegments(train) {
        const up = String(train.type || 'Os').toUpperCase();
        const op = String(train.operator || '').toUpperCase();
        const rawNum = String(train.trainNumber || '');

        if (up === 'OS' || up === 'S') return [{ text: 'osobní vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'SP') return [{ text: 'spěšný vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'R')  return [{ text: 'rychlík', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'EX' || up === 'RX') return [{ text: 'expres', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'RE') return [{ text: 'regionální expres', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'RB') return [{ text: 'regionální vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'TLX') return [{ text: 'Trilex expres', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        if (up === 'BUS' || up === 'NAD' || up === 'AUT') return [{ text: 'náhradní autobusový spoj', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];

        // Všechny mezinárodní kategorie v cs-CZ fonetickém přepisu -> nulová latence přepínání hlasů
        const czechPhoneticMap = {
            IC: 'vlak inter sity',
            EC: 'vlak Eurosity',
            SC: 'vlak super sity',
            EN: 'vlak Euronajt',
            NJ: 'vlak Najtdžet',
            LE: 'vlak Leo Expres',
            TL: 'vlak Trilex'
        };
        if (up === 'RJ' || up === 'RJET') {
            // Zachovat význam malého "rj" (railjet) a velkého "RJ" (RegioJet).
            const rawCategory = rawNum.match(/^([A-Za-z]+)(?=\s|\d|$)/)?.[1];
            const isRailjet = rawCategory
                ? rawCategory === 'rj'
                : /\b(?:ČD|CD|ÖBB|OBB|DB)\b/.test(op) && !/REGIO|RJET/.test(op);
            return [{ text: isRailjet ? 'vlak Rejldžet' : 'vlak regyjo džet', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        }
        if (czechPhoneticMap[up]) {
            return [{ text: czechPhoneticMap[up], lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
        }
        return [{ text: 'vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
    }

    /* --- 2. SESTAVENÍ FRÁZÍ SYSTÉMU HIS S KONSOLIDOVANÝM FRÁZOVÁNÍM A PAUZAMI --- */
    // Sjednocená prozodická časová tabulka (přirozený rytmus nádražního rozhlasu bez zadrhávání)
    const HIS_PAUSES = {
        word: 15,         // plynulé napojení v rámci jedné fráze
        langSwitch: 10,   // minimální pauza při přepnutí jazyka u zahraničních stanic
        ident: 55,        // krátká návaznost v identifikaci vlaku (číslo – linka – dopravce)
        identToDir: 75,   // svižný přechod z identifikace vlaku na směr jízdy
        callout: 120,     // pauza po oslovení ("Vážení cestující,")
        alert: 165,       // pauza po výstražném oslovení ("Prosím pozor!")
        sentence: 195     // pauza mezi samostatnými větami (zpoždění, výluka, bezpečnost)
    };

    // Sloučí fragmenty do přirozených prozodických frází a sjednotí mezery i interpunkci
    function coalesceSpeechChunks(rawChunks) {
        const merged = [];
        for (const raw of rawChunks) {
            if (raw && raw.phraseBreak) {
                if (merged.length > 0) {
                    merged[merged.length - 1]._forceBreak = true;
                    merged[merged.length - 1].pauseAfterMs = Math.max(
                        merged[merged.length - 1].pauseAfterMs || 0,
                        raw.pauseAfterMs || HIS_PAUSES.identToDir
                    );
                }
                continue;
            }

            const text = String(raw.text || '').replace(/\s+/g, ' ').trim();
            if (!text) continue;
            const lang = raw.lang || 'cs-CZ';
            const fallbackLang = raw.fallbackLang || null;
            const last = merged[merged.length - 1];

            const prevEndsSentence = last && /[.!?]$/.test(last.text);
            const sameLang = last && last.lang === lang && (last.fallbackLang || null) === fallbackLang;

            if (sameLang && !prevEndsSentence && !last._forceBreak) {
                const isPunct = /^[,.;:!?]+$/.test(text);
                if (isPunct) {
                    if (!/[,.;:!?]$/.test(last.text)) last.text += text;
                } else {
                    last.text = `${last.text} ${text}`;
                    if (raw.prosody) last.prosody = raw.prosody;
                    last.intonation = raw.intonation || last.intonation;
                }
                if (raw.forceBreak) last._forceBreak = true;
                last.pauseAfterMs = raw.pauseAfterMs ?? last.pauseAfterMs;
            } else {
                if (/^[,.;:!?]+$/.test(text) && last) {
                    if (!/[,.;:!?]$/.test(last.text)) last.text += text;
                    continue;
                }
                merged.push({
                    text,
                    lang,
                    fallbackLang,
                    prosody: raw.prosody || 'body',
                    intonation: raw.intonation || 'flat',
                    pauseAfterMs: raw.pauseAfterMs ?? HIS_PAUSES.word,
                    _forceBreak: Boolean(raw.forceBreak)
                });
            }
        }

        return merged.map((c, idx) => {
            const isLast = idx === merged.length - 1;
            const endsSentence = /[.!?]$/.test(c.text);
            const cleanText = c.text
                .replace(/\s+([,.;:!?])/g, '$1')
                .replace(/([,;:])(?=[^\s])/g, '$1 ')
                .replace(/,{2,}/g, ',')
                .replace(/\s{2,}/g, ' ')
                .trim();
            let pause = c.pauseAfterMs;
            if (isLast) pause = 0;
            else if (endsSentence) pause = Math.max(pause, HIS_PAUSES.sentence);
            else if (c._forceBreak) pause = Math.max(pause, HIS_PAUSES.identToDir);
            else pause = Math.min(pause, HIS_PAUSES.langSwitch);

            return {
                text: cleanText,
                lang: c.lang,
                fallbackLang: c.fallbackLang,
                prosody: c.prosody,
                intonation: c.intonation,
                pauseAfterMs: pause
            };
        });
    }

    function buildHisAnnouncement(train, phase = 'boarding_call', opts = {}) {
        const useForeign = opts.foreignNative !== false;
        const isArr = Boolean(opts.isArrival);
        const isDelayIncrease = Boolean(opts.isDelayIncrease);
        // Druh zastavení: 'start' (výchozí), 'through' (projíždějící, dále pokračuje), 'terminating' (končící)
        const stopKind = opts.stopKind || train.stopKind || 'start';
        const chunks = [];
        const pushCs = (text, intonation = 'flat', pauseAfterMs = HIS_PAUSES.word, prosody = 'body', forceBreak = false) => {
            if (!text) return;
            chunks.push({ text, lang: 'cs-CZ', intonation, pauseAfterMs, prosody, forceBreak });
        };
        const pushBreak = (pauseAfterMs = HIS_PAUSES.sentence) => {
            chunks.push({ phraseBreak: true, pauseAfterMs });
        };

        const destSource = train.destRaw || train.dest;
        const isNadBus = isReplacementBusTrain(train);
        const effectivePlatform = train.platform || (isNadBus ? 'BUS' : '');
        const typeUp = String(train.type || 'Os').toUpperCase();
        const isBusCategory = typeUp === 'BUS' || typeUp === 'NAD' || typeUp === 'AUT';

        // Číslo vlaku se vždy doplňuje číslem linky; u spojů NAD předřadí "Náhradní spoj za [druh vlaku]"
        const addTrainIdent = ({ includeLine = true, includeCarrier = false, capitalizeStart = false, flowIntoDirection = false } = {}) => {
            if (isNadBus && !isBusCategory) {
                pushCs(capitalizeStart ? 'Náhradní spoj za' : 'náhradní spoj za', 'flat', 0, 'ident', false);
            }
            chunks.push(...formatCategorySegments(train));
            const numOnly = train.trainNumOnly || String(train.trainNumber || '').replace(/^[A-Za-z]+\s*/, '').trim();
            const lineSpoken = (includeLine && train.line) ? formatLineHis(train.line) : '';
            const rawCarrierSpoken = includeCarrier ? resolveCarrierSpokenName(train.operator) : '';
            const catTextLow = chunks.map(c => c.text || '').join(' ').toLowerCase();
            const carrierSpoken = (rawCarrierSpoken && catTextLow.includes(rawCarrierSpoken.toLowerCase())) ? '' : rawCarrierSpoken;

            const hasNum = Boolean(numOnly && /^\d+$/.test(numOnly));
            if (hasNum) {
                const isLast = !lineSpoken && !carrierSpoken;
                const breaksAfter = isLast && !flowIntoDirection;
                pushCs(
                    `číslo ${formatTrainNumberHis(numOnly)},`,
                    'flat',
                    breaksAfter ? HIS_PAUSES.identToDir : HIS_PAUSES.ident,
                    'ident',
                    breaksAfter
                );
            }
            if (lineSpoken) {
                const isLast = !carrierSpoken;
                const breaksAfter = isLast && !flowIntoDirection;
                pushCs(
                    `${lineSpoken},`,
                    'flat',
                    breaksAfter ? HIS_PAUSES.identToDir : HIS_PAUSES.ident,
                    'ident',
                    breaksAfter
                );
            }
            if (carrierSpoken) {
                // Zvednutá (neukončená) intonace – věta pokračuje směrem jízdy bez klesavého zakončení
                pushCs(`dopravce ${carrierSpoken},`, 'rising', HIS_PAUSES.word, 'ident_rising', false);
            }
        };

        // "ve směru [mezistanice] a [cílová stanice]" (odfiltruje texty typu "NÁHRADNÍ DOPRAVA" / "ALTERNATE TRANSPORT")
        const addDirectionWithVia = () => {
            let stops = [];
            if (Array.isArray(train.viaAll) && train.viaAll.length > 0) {
                stops = train.viaAll.filter(st => !NAD_VIA_NOISE_RE.test(String(st || '').trim())).slice(0, 3);
            } else if (train.via && !NAD_VIA_NOISE_RE.test(String(train.via).trim())) {
                stops = [train.via];
            }
            pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
            if (stops.length > 0) {
                stops.forEach((st, idx) => {
                    chunks.push(...formatStationSegments(st, useForeign, 'flat'));
                    if (idx < stops.length - 1) pushCs(',', 'flat', HIS_PAUSES.word, 'direction');
                });
                pushCs('a', 'flat', HIS_PAUSES.word, 'direction');
            }
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
        };

        // Extrahuje úsek/stanici z poznámky bez useknutí u zkratek ("Praha hl. n.", "Kralupy n. Vlt.") a bez zdvojení sloves
        const trimAtSentenceBoundary = (str) => {
            // Usekne až na tečce za celým slovem následované velkým písmenem začátku nové věty (nikoli u "hl. n." / "n. Vlt.")
            const m = str.match(/^(.*?)\s*\.\s+(?=(?:Vlak|Náhradní|Z\s+důvodu|Cestující|Provoz|Doprava|Od\s+|Do\s+|Upozorňujeme))/);
            return (m ? m[1] : str).replace(/\s*[;,]+$/, '').trim();
        };
        const extractNoteSection = (noteText) => {
            const raw = String(noteText || '');
            const startMatch = raw.match(/v\s+úseku\s+/i);
            if (!startMatch) return '';
            let tail = raw.slice(startMatch.index + startMatch[0].length);
            const stopMatch = tail.match(/\s+(?:je\s+zaveden[aoy]?|zaveden[aoy]?|je\s+odřeknut[aoy]?|odřeknut[aoy]?|nejede|bude\s+nahrazen[aoy]?|nahrazen[aoy]?|platí|do\s+odvolání|z\s+důvodu)(?=[^A-Za-z0-9ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž]|$)|\s*[;•]/i);
            if (stopMatch) tail = tail.slice(0, stopMatch.index);
            return trimAtSentenceBoundary(tail);
        };
        const extractDirectCarDest = (noteText) => {
            const raw = String(noteText || '');
            const startMatch = raw.match(/přímé\s+vozy\s+do\s+stanice\s+/i);
            if (!startMatch) return '';
            let tail = raw.slice(startMatch.index + startMatch[0].length);
            const stopMatch = tail.match(/\s*[;•]|\s+(?:od\s+\d|v\s+úseku|jen\s+v|nejede)/i);
            if (stopMatch) tail = tail.slice(0, stopMatch.index);
            return trimAtSentenceBoundary(tail);
        };

        const addNoteIfRelevant = () => {
            const note = String(train.notes || '').trim();
            if (!note) return;
            if (/náhradní\s+(autobusová\s+)?doprava|\bNAD\b/i.test(note)) {
                const sec = extractNoteSection(note);
                if (!sec && isNadBus) return;
                pushBreak(HIS_PAUSES.sentence);
                pushCs(
                    sec ? `Upozorňujeme cestující, v úseku ${expandCzechStationName(sec)} je zavedena náhradní autobusová doprava.`
                        : 'Upozorňujeme cestující, na části trasy je zavedena náhradní autobusová doprava.',
                    'falling', HIS_PAUSES.sentence, 'closing', true
                );
            } else {
                const directDest = extractDirectCarDest(note);
                if (directDest) {
                    pushBreak(HIS_PAUSES.sentence);
                    pushCs('Vlak veze přímé vozy do stanice', 'flat', HIS_PAUSES.word, 'closing');
                    chunks.push(...formatStationSegments(directDest, useForeign, 'falling'));
                    pushCs('.', 'falling', HIS_PAUSES.sentence, 'closing', true);
                }
            }
        };

        const schedTime = formatCzechTimeHis(train.hour, train.minute);

        const vehicleWord = isNadBus ? 'Spoj' : 'Vlak';

        // 1) Přistavení soupravy / otevření nástupu
        if (phase === 'boarding_ready') {
            pushCs('Vážení cestující, prosíme pozor,', 'rising', HIS_PAUSES.callout, 'callout', true);
            addTrainIdent({ includeLine: true, includeCarrier: true });
            pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný odjezd ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
            }
            if (effectivePlatform) {
                pushCs(`bude přistaven ${formatPlatformHis(effectivePlatform, 'k')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
            } else {
                pushCs('bude přistaven k nástupu.', 'falling', HIS_PAUSES.sentence, 'platform', true);
            }
            addNoteIfRelevant();
            return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
        }

        // 1b) Předběžné ohlášení projíždějícího vlaku (nemá přistavení, jen přijede)
        if (phase === 'through_pre') {
            pushCs('Vážení cestující, prosíme pozor,', 'rising', HIS_PAUSES.callout, 'callout', true);
            addTrainIdent({ includeLine: true, includeCarrier: true });
            pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný příjezd ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
            }
            if (effectivePlatform) {
                pushCs(`přijede ${formatPlatformHis(effectivePlatform, 'k')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
            } else {
                pushCs('přijede do stanice.', 'falling', HIS_PAUSES.sentence, 'platform', true);
            }
            addNoteIfRelevant();
            return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
        }

        // 2) Hlavní výzva k nástupu
        if (phase === 'boarding_call') {
            pushCs('Vážení cestující,', 'rising', HIS_PAUSES.callout, 'callout', true);
            addTrainIdent({ includeLine: true, includeCarrier: true });
            addDirectionWithVia();
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný odjezd ${schedTime}${effectivePlatform ? ',' : '.'}`, effectivePlatform ? 'rising' : 'falling', effectivePlatform ? HIS_PAUSES.word : HIS_PAUSES.sentence, 'time', !effectivePlatform);
            }
            if (effectivePlatform) {
                pushCs(`odjede ${formatPlatformHis(effectivePlatform, 'od')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
            }
            if (train.delayMin > 0) {
                pushCs(`${vehicleWord} bude na svém odjezdu asi o ${formatDelayHis(train.delayMin)} opožděn.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
            }
            addNoteIfRelevant();
            return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
        }

        // 3) Ukončení nástupu před odjezdem (včetně linky, je-li k dispozici)
        if (phase === 'boarding_close') {
            pushCs('Prosím pozor!', 'rising', HIS_PAUSES.alert, 'alert', true);
            addTrainIdent({ includeLine: true, includeCarrier: false, capitalizeStart: true });
            pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný odjezd ${schedTime}${effectivePlatform ? ',' : '.'}`, effectivePlatform ? 'rising' : 'falling', effectivePlatform ? HIS_PAUSES.word : HIS_PAUSES.sentence, 'time', !effectivePlatform);
            }
            if (effectivePlatform) {
                pushCs(`odjede ${formatPlatformHis(effectivePlatform, 'od')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
            }
            pushCs(`Prosím, ukončete nástup, ${isNadBus ? 'spoj' : 'vlak'} je připraven k odjezdu.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
            return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
        }

        // 4) Příjezd vlaku a bezpečnostní výzva
        if (phase === 'arriving') {
            pushCs('Prosím pozor!', 'rising', HIS_PAUSES.alert, 'alert', true);
            if (effectivePlatform) {
                const platK = formatPlatformHis(effectivePlatform, 'k');
                pushCs(`${platK.charAt(0).toUpperCase()}${platK.slice(1)}${platK.includes(',') ? ',' : ''} přijíždí`, 'flat', HIS_PAUSES.word, 'platform');
            } else {
                pushCs('Do stanice přijíždí', 'flat', HIS_PAUSES.word, 'platform');
            }
            // Jako u hlavního hlášení odjezdu: identifikace plynule přejde do směru jízdy jednou větou, bez předčasného zakončení intonace
            addTrainIdent({ includeLine: true, includeCarrier: false, flowIntoDirection: true });
            pushCs('ze směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný příjezd ${schedTime}.`, 'falling', HIS_PAUSES.sentence, 'time', true);
            }
            if (train.delayMin > 0) {
                pushCs(`${vehicleWord} je na svém příjezdu asi o ${formatDelayHis(train.delayMin)} opožděn.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
            }
            if (stopKind === 'terminating') {
                pushCs(`${vehicleWord} zde jízdu končí, prosíme, vystupte!`, 'falling', HIS_PAUSES.sentence, 'closing', true);
            } else if (stopKind === 'through') {
                pushCs(`${vehicleWord} dále pokračuje.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
            }
            pushCs('Žádáme cestující, aby dbali své osobní bezpečnosti.', 'falling', HIS_PAUSES.sentence, 'closing', true);
            return { jingle: 'warning', chunks: coalesceSpeechChunks(chunks) };
        }

        // 5) Zpoždění a jeho nárůst
        if (phase === 'delay_change') {
            pushCs('Prosím pozor,', 'rising', HIS_PAUSES.alert, 'alert', true);
            addTrainIdent({ includeLine: true, includeCarrier: false });
            pushCs(isArr ? 'ze směru' : 've směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný ${isArr ? 'příjezd' : 'odjezd'} ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
            }
            const delayText = formatDelayHis(Math.max(5, train.delayMin || 10));
            if (isDelayIncrease) {
                pushCs(`zvýšil zpoždění asi na ${delayText}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                pushCs('Omluvte prosím zpoždění vlaku.', 'falling', HIS_PAUSES.sentence, 'closing', true);
            } else {
                pushCs(`bude na svém ${isArr ? 'příjezdu' : 'odjezdu'} asi o ${delayText} opožděn.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                pushCs('Ohlášená doba zpoždění se může změnit.', 'falling', HIS_PAUSES.sentence, 'closing', true);
            }
            return { jingle: 'emergency', chunks: coalesceSpeechChunks(chunks) };
        }

        // 6) Změna nástupiště
        if (phase === 'platform_change') {
            pushCs('Pozor, hlásím změnu nástupiště, opakuji, hlásím změnu nástupiště!', 'rising', HIS_PAUSES.alert, 'alert', true);
            addTrainIdent({ includeLine: true, includeCarrier: false, capitalizeStart: true });
            pushCs(isArr ? 'ze směru' : 've směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný ${isArr ? 'příjezd' : 'odjezd'} ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
            }
            pushCs(
                isArr
                    ? `přijede mimořádně ${formatPlatformHis(train.platform, 'k')}.`
                    : `odjede mimořádně ${formatPlatformHis(train.platform, 'od')}.`,
                'falling', HIS_PAUSES.sentence, 'platform', true
            );
            return { jingle: 'warning', chunks: coalesceSpeechChunks(chunks) };
        }

        // 7) Odřeknutí vlaku
        if (phase === 'cancelled') {
            pushCs('Prosím pozor!', 'rising', HIS_PAUSES.alert, 'alert', true);
            addTrainIdent({ includeLine: true, includeCarrier: false, capitalizeStart: true });
            pushCs(isArr ? 'ze směru' : 've směru', 'flat', HIS_PAUSES.word, 'direction');
            chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
            pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
            if (schedTime) {
                pushCs(`pravidelný ${isArr ? 'příjezd' : 'odjezd'} ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
            }
            const note = String(train.notes || '').trim();
            const sec = extractNoteSection(note);
            if (sec) {
                pushCs(`v úseku ${expandCzechStationName(sec)} nejede.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
            } else {
                pushCs('nejede.', 'falling', HIS_PAUSES.sentence, 'platform', true);
            }
            addNoteIfRelevant();
            return { jingle: 'emergency', chunks: coalesceSpeechChunks(chunks) };
        }

        return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
    }

    /* --- 3. AKUSTICKÝ ŘETĚZEC NÁDRAŽNÍHO ROZHLASU (WEB AUDIO API) --- */
    const HisAudioBus = (() => {
        let ctx = null;
        let paInput = null;
        let dryGain = null;
        let wetGain = null;
        let lineNoiseNode = null;
        let lineNoiseGain = null;
        let paEffectEnabled = true;

        function buildHallImpulse(audioCtx, durationSec = 1.05, decay = 2.95) {
            const len = Math.floor(audioCtx.sampleRate * durationSec);
            const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
            const earlyTap1 = Math.floor(audioCtx.sampleRate * 0.018);
            const earlyTap2 = Math.floor(audioCtx.sampleRate * 0.037);
            for (let ch = 0; ch < 2; ch++) {
                const data = buf.getChannelData(ch);
                let prev = 0;
                for (let i = 0; i < len; i++) {
                    const env = Math.pow(1 - i / len, decay);
                    const white = Math.random() * 2 - 1;
                    prev = prev * 0.68 + white * 0.32;
                    data[i] = prev * env * 0.48;
                }
                if (earlyTap1 < len) data[earlyTap1] += ch === 0 ? 0.24 : 0.19;
                if (earlyTap2 < len) data[earlyTap2] += ch === 0 ? 0.14 : 0.18;
            }
            return buf;
        }

        function ensureBus() {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            if (!ctx) {
                ctx = new AudioCtx();

                paInput = ctx.createGain();
                const hp = ctx.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.value = 300;
                hp.Q.value = 0.8;

                const peak = ctx.createBiquadFilter();
                peak.type = 'peaking';
                peak.frequency.value = 1850;
                peak.Q.value = 1.1;
                peak.gain.value = 4.5;

                const lp = ctx.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = 3400;
                lp.Q.value = 0.8;

                const comp = ctx.createDynamicsCompressor();
                comp.threshold.value = -18;
                comp.ratio.value = 6;
                comp.attack.value = 0.004;
                comp.release.value = 0.12;

                const convolver = ctx.createConvolver();
                convolver.buffer = buildHallImpulse(ctx);

                dryGain = ctx.createGain();
                wetGain = ctx.createGain();
                applyPaMode();

                paInput.connect(hp);
                hp.connect(peak);
                peak.connect(lp);
                lp.connect(comp);
                comp.connect(dryGain);
                comp.connect(convolver);
                convolver.connect(wetGain);
                dryGain.connect(ctx.destination);
                wetGain.connect(ctx.destination);
            }
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            return ctx;
        }

        function applyPaMode() {
            if (!dryGain || !wetGain) return;
            dryGain.gain.value = paEffectEnabled ? 0.78 : 0.95;
            wetGain.gain.value = paEffectEnabled ? 0.36 : 0.0;
        }

        function setPaEffect(enabled) {
            paEffectEnabled = Boolean(enabled);
            applyPaMode();
        }

        function triggerRelayClick(isOpen = true) {
            if (!paEffectEnabled) return;
            const c = ensureBus();
            if (!c || c.state !== 'running') return;
            const now = c.currentTime;
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isOpen ? 190 : 140, now);
            osc.frequency.exponentialRampToValueAtTime(55, now + 0.018);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
            osc.connect(gain);
            gain.connect(paInput);
            osc.start(now);
            osc.stop(now + 0.022);
        }

        function startLineBed() {
            if (!paEffectEnabled) return;
            const c = ensureBus();
            if (!c || c.state !== 'running') return;
            stopLineBed();
            triggerRelayClick(true);

            const len = c.sampleRate * 2;
            const buf = c.createBuffer(1, len, c.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

            lineNoiseNode = c.createBufferSource();
            lineNoiseNode.buffer = buf;
            lineNoiseNode.loop = true;

            lineNoiseGain = c.createGain();
            lineNoiseGain.gain.setValueAtTime(0.0001, c.currentTime);
            lineNoiseGain.gain.linearRampToValueAtTime(0.0075, c.currentTime + 0.08);

            lineNoiseNode.connect(lineNoiseGain);
            lineNoiseGain.connect(paInput);
            lineNoiseNode.start();
        }

        function stopLineBed() {
            if (lineNoiseNode && ctx) {
                try {
                    lineNoiseGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
                    lineNoiseNode.stop(ctx.currentTime + 0.07);
                } catch {}
                lineNoiseNode = null;
                lineNoiseGain = null;
                triggerRelayClick(false);
            }
        }

        let activeJingleOscs = [];
        let activeJingleTimer = null;
        let activeJingleResolve = null;

        function stopJingle() {
            if (activeJingleTimer) {
                clearTimeout(activeJingleTimer);
                activeJingleTimer = null;
            }
            activeJingleOscs.forEach(osc => {
                try { osc.stop(); } catch {}
            });
            activeJingleOscs = [];
            if (activeJingleResolve) {
                const res = activeJingleResolve;
                activeJingleResolve = null;
                res();
            }
        }

        function playJingle(kind = 'standard') {
            stopJingle();
            const c = ensureBus();
            if (!c) return Promise.resolve();
            if (c.state === 'suspended') c.resume().catch(() => {});

            const melodies = {
                standard:  [{ f: 392.00, t: 0.00, d: 0.42 }, { f: 493.88, t: 0.24, d: 0.42 }, { f: 587.33, t: 0.48, d: 0.44 }, { f: 783.99, t: 0.72, d: 0.85 }],
                warning:   [{ f: 659.25, t: 0.00, d: 0.26 }, { f: 523.25, t: 0.22, d: 0.26 }, { f: 659.25, t: 0.44, d: 0.55 }],
                emergency: [{ f: 523.25, t: 0.00, d: 0.30 }, { f: 659.25, t: 0.20, d: 0.30 }, { f: 783.99, t: 0.40, d: 0.34 }, { f: 659.25, t: 0.68, d: 0.30 }, { f: 783.99, t: 0.88, d: 0.65 }]
            };
            const notes = melodies[kind] || melodies.standard;
            const now = c.currentTime + 0.03;

            let totalDur = 0;
            const oscs = [];
            notes.forEach(n => {
                totalDur = Math.max(totalDur, n.t + n.d);
                [1, 2.008].forEach((mult, idx) => {
                    const osc = c.createOscillator();
                    const g = c.createGain();
                    osc.type = idx === 0 ? 'sine' : 'triangle';
                    osc.frequency.setValueAtTime(n.f * mult, now + n.t);
                    const amp = idx === 0 ? 0.30 : 0.075;
                    g.gain.setValueAtTime(0.001, now + n.t);
                    g.gain.linearRampToValueAtTime(amp, now + n.t + 0.014);
                    g.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.d);
                    osc.connect(g);
                    g.connect(paInput);
                    osc.start(now + n.t);
                    osc.stop(now + n.t + n.d + 0.04);
                    oscs.push(osc);
                });
            });
            activeJingleOscs = oscs;

            return new Promise(resolve => {
                activeJingleResolve = resolve;
                activeJingleTimer = setTimeout(() => {
                    activeJingleTimer = null;
                    activeJingleOscs = [];
                    activeJingleResolve = null;
                    resolve();
                }, Math.round(totalDur * 1000) + 120);
            });
        }

                        async function unlockBus() {
            const c = ensureBus();
            if (!c) return false;
            if (c.state === 'suspended') {
                try { await c.resume(); } catch {}
            }
            return c.state === 'running';
        }

        function isRunning() {
            return Boolean(ctx && ctx.state === 'running');
        }

        return { setPaEffect, playJingle, stopJingle, startLineBed, stopLineBed, unlockBus, isRunning };
    })();

    /* --- 4. VÝBĚR MUŽSKÉHO HLASU A STRIKTNĚ SÉRIOVÁ FIFO FRONTA HLÁŠENÍ --- */
    let cachedVoices = [];
    const queue = [];
    let isSpeaking = false;
    let seqToken = 0;
    let activeRunnerId = 0;
    let currentUtterances = []; // Zabraňuje předčasnému GC v Chrome/Edge
    let abortCurrentChunk = null;

    function refreshVoices() {
        if (!('speechSynthesis' in window)) return [];
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) cachedVoices = list;
        return cachedVoices;
    }

    function selectVoice(lang = 'cs-CZ', fallbackLang = null) {
        const voices = refreshVoices();
        if (!voices.length) return { voice: null, isMale: false };

        const findMatching = (code) => {
            if (!code) return [];
            const norm = String(code).toLowerCase().replace('_', '-');
            const prefix = norm.split('-')[0];
            const exact = voices.filter(v => String(v.lang || '').toLowerCase().replace('_', '-') === norm);
            if (exact.length) return exact;
            return voices.filter(v => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(prefix));
        };

        let matching = findMatching(lang);
        if (!matching.length && fallbackLang) matching = findMatching(fallbackLang);
        if (!matching.length) return { voice: null, isMale: false };

        const prefix = String(lang || 'cs').slice(0, 2).toLowerCase();
        if (prefix === 'cs') {
            // Priorita pro český mužský barytonový projev (styl Václava Knopa)
            const maleNatural = matching.find(v => /antonin|jakub|pavel|jan\b|vaclav|václav|knopp|vít|vit|ondrej|ondřej|petr|michal|martin|tomas|tomáš|marek|lukas|lukáš|male|muž/i.test(v.name) && /natural|online|neural/i.test(v.name));
            if (maleNatural) return { voice: maleNatural, isMale: true };
            const maleAny = matching.find(v => /antonin|jakub|pavel|jan\b|vaclav|václav|knopp|vít|vit|ondrej|ondřej|petr|michal|martin|tomas|tomáš|marek|lukas|lukáš|male|muž/i.test(v.name));
            if (maleAny) return { voice: maleAny, isMale: true };
            const natural = matching.find(v => /natural|online|neural|google/i.test(v.name));
            return { voice: natural || matching[0], isMale: false };
        }

        const foreignMale = matching.find(v => /conrad|killian|florian|jonas|ryan|george|daniel|tamas|marek|lukas|male/i.test(v.name));
        const foreignNatural = matching.find(v => /natural|online|neural|google/i.test(v.name));
        return { voice: foreignMale || foreignNatural || matching[0], isMale: Boolean(foreignMale) };
    }

    // Počká, až syntezátor prohlížeče skutečně dořekne předchozí zvuk
    function waitForSpeechIdle(token, maxWaitMs = 6000) {
        if (!('speechSynthesis' in window)) return Promise.resolve();
        return new Promise((resolve) => {
            const start = Date.now();
            const check = () => {
                if (token !== seqToken) { resolve(); return; }
                if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
                    resolve();
                    return;
                }
                if (Date.now() - start >= maxWaitMs) {
                    try { window.speechSynthesis.cancel(); } catch {}
                    resolve();
                    return;
                }
                setTimeout(check, 60);
            };
            check();
        });
    }

    const isForeignChunk = (chunk) => String(chunk.lang || 'cs-CZ').toLowerCase().split('-')[0] !== 'cs';

    function pickVoiceForChunk(chunk) {
        let picked = selectVoice(chunk.lang || 'cs-CZ', chunk.fallbackLang);
        if (!picked.voice && chunk.lang !== 'cs-CZ') {
            picked = selectVoice('cs-CZ');
        }
        return picked;
    }

    // Cizojazyčný úsek, který by četl stejný hlas jako okolní češtinu (chybí cizí hlas), se spojí se sousedy do jedné věty,
    // takže intonace plynule navazuje a mezi úseky nevzniká mezera
    function mergeSameVoiceChunks(chunks) {
        const out = [];
        let prevVoice = null;
        for (const chunk of chunks) {
            const voice = pickVoiceForChunk(chunk).voice;
            const foreign = isForeignChunk(chunk);
            const prev = out[out.length - 1];
            if (prev && voice === prevVoice && (prev._foreign || foreign) && (prev.pauseAfterMs || 0) <= HIS_PAUSES.langSwitch) {
                const punct = /^[,.;:!?]+$/.test(chunk.text);
                prev.text = punct ? prev.text + chunk.text : `${prev.text} ${chunk.text}`;
                prev.prosody = chunk.prosody;
                prev.intonation = chunk.intonation;
                prev.pauseAfterMs = chunk.pauseAfterMs;
                prev._foreign = true;
            } else {
                out.push({ ...chunk, _foreign: foreign });
            }
            prevVoice = voice;
        }
        return out;
    }

    // Pauzy do této délky kolem cizojazyčného textu se nevkládají ručně; navazující úseky se předají syntezátoru najednou
    const PIPELINE_MAX_PAUSE_MS = 120;

    // Úseky sousedící s cizojazyčným textem tvoří jeden „běh“: nečeká se na dořeknutí každého zvlášť, takže nevznikají zbytečné mezery
    function groupChunksIntoRuns(chunks) {
        const runs = [];
        chunks.forEach((chunk, i) => {
            const prev = chunks[i - 1];
            const joinsPrev = prev
                && (isForeignChunk(prev) || isForeignChunk(chunk))
                && (prev.pauseAfterMs || 0) <= PIPELINE_MAX_PAUSE_MS;
            if (joinsPrev) runs[runs.length - 1].push(chunk);
            else runs.push([chunk]);
        });
        return runs;
    }

    function buildUtterance(chunk) {
        const picked = pickVoiceForChunk(chunk);
        const utt = new SpeechSynthesisUtterance(chunk.text);
        utt.lang = picked.voice ? picked.voice.lang : 'cs-CZ';
        if (picked.voice) utt.voice = picked.voice;

        // Prozodická kalibrace pro srozumitelnost v nádražní hale:
        // oslovení svižné a zřetelné, čísla a nástupiště o chloupek pečlivější, závěr klidný a jistý
        const basePitch = picked.isMale ? 0.82 : 0.88;
        const role = chunk.prosody || 'body';
        if (role === 'alert') {
            utt.pitch = Math.min(1.10, basePitch + 0.05);
            utt.rate = 1.00;
        } else if (role === 'callout') {
            utt.pitch = Math.min(1.08, basePitch + 0.03);
            utt.rate = 1.04;
        } else if (role === 'ident') {
            // Zřetelné a klidné čtení čísla vlaku, linky a dopravce
            utt.pitch = Math.min(1.06, basePitch + 0.01);
            utt.rate = 0.99;
        } else if (role === 'ident_rising') {
            // Mírně zvednutá neukončená intonace za dopravcem (věta pokračuje)
            utt.pitch = Math.min(1.10, basePitch + 0.04);
            utt.rate = 1.00;
        } else if (role === 'dest_rising') {
            // Mírně zvednutá neukončená intonace (zejm. u samostatně čtené cizojazyčné cílové stanice před čárkou)
            utt.pitch = Math.min(1.10, basePitch + 0.04);
            utt.rate = 1.01;
        } else if (role === 'time' || role === 'platform') {
            utt.pitch = chunk.intonation === 'falling' ? Math.max(0.82, basePitch - 0.03) : basePitch;
            utt.rate = 0.99;
        } else if (role === 'closing') {
            utt.pitch = Math.max(0.82, basePitch - 0.03);
            utt.rate = 1.02;
        } else {
            utt.pitch = chunk.intonation === 'rising' ? Math.min(1.06, basePitch + 0.02) : basePitch;
            utt.rate = 1.04;
        }
        return utt;
    }

    // Vysloví jeden běh úseků; syntezátoru se předají všechny najednou a čeká se na dořeknutí posledního
    function speakRun(chunks, token) {
        return new Promise((resolve) => {
            if (token !== seqToken || !('speechSynthesis' in window)) {
                resolve();
                return;
            }

            const utts = chunks.map(buildUtterance);
            currentUtterances = utts;
            const lastChunk = chunks[chunks.length - 1];

            let settled = false;
            let pauseTimer = null;
            let watchdogTimer = null;
            let pollTimer = null;
            let hasStarted = false;
            let remaining = utts.length;

            const cleanup = () => {
                if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
                if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
                if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
                if (currentUtterances === utts) currentUtterances = [];
                if (abortCurrentChunk === forceAbort) abortCurrentChunk = null;
            };

            const finish = (aborted = false) => {
                if (settled) return;
                settled = true;
                cleanup();
                if (aborted || token !== seqToken) {
                    resolve();
                } else {
                    const waitMs = typeof lastChunk.pauseAfterMs === 'number' ? lastChunk.pauseAfterMs : 40;
                    if (waitMs > 0) pauseTimer = setTimeout(resolve, waitMs);
                    else resolve();
                }
            };

            const forceAbort = () => finish(true);
            abortCurrentChunk = forceAbort;

            utts.forEach((utt) => {
                let done = false;
                const onDone = () => {
                    if (done) return;
                    done = true;
                    remaining--;
                    if (remaining <= 0) finish(false);
                };
                utt.onstart = () => { hasStarted = true; };
                utt.onend = onDone;
                utt.onerror = onDone;
            });

            // Bezpečný watchdog: nikdy neukončí mluvící frázi předčasně, zasáhne jen při zaseknutí prohlížeče
            const hardLimitMs = chunks.reduce((sum, c) => sum + Math.max(12000, c.text.length * 320), 0);
            watchdogTimer = setTimeout(() => {
                if (!settled) {
                    try { window.speechSynthesis.cancel(); } catch {}
                    finish(false);
                }
            }, hardLimitMs);

            // Pojistka pro případy, kdy prohlížeč dořekne text, ale nevystřelí onend
            let silentTicks = 0;
            pollTimer = setInterval(() => {
                if (settled || token !== seqToken) {
                    finish(true);
                    return;
                }
                if (hasStarted && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
                    silentTicks++;
                    if (silentTicks >= 2) finish(false);
                } else {
                    silentTicks = 0;
                }
            }, 120);

            try {
                utts.forEach((utt) => window.speechSynthesis.speak(utt));
            } catch {
                finish(false);
            }
        });
    }

    async function processQueue() {
        if (isSpeaking || queue.length === 0) return;
        const myRunner = ++activeRunnerId;
        isSpeaking = true;

        try {
            while (queue.length > 0 && myRunner === activeRunnerId) {
                const job = queue.shift();
                const token = seqToken;

                if (!job.isManual && !state.soundEnabled) {
                    continue;
                }

                // Jistota, že předchozí syntéza zcela dozněla před spuštěním dalšího gongu
                await waitForSpeechIdle(token);
                if (token !== seqToken || myRunner !== activeRunnerId) break;

                const built = buildHisAnnouncement(job.train, job.phase, {
                    foreignNative: state.hisForeignNative,
                    isArrival: Boolean(job.isArrival),
                    isDelayIncrease: Boolean(job.extraOpts && job.extraOpts.isDelayIncrease),
                    stopKind: job.extraOpts && job.extraOpts.stopKind
                });

                const shouldGong = job.isManual || state.gongEnabled;
                if (shouldGong) {
                    await HisAudioBus.playJingle(built.jingle);
                }
                if (token !== seqToken || myRunner !== activeRunnerId) break;

                const shouldSpeak = (job.isManual || state.voiceEnabled) && built.chunks.length > 0;
                if (shouldSpeak && ('speechSynthesis' in window)) {
                    HisAudioBus.startLineBed();
                    for (const run of groupChunksIntoRuns(mergeSameVoiceChunks(built.chunks))) {
                        if (token !== seqToken || myRunner !== activeRunnerId) break;
                        await speakRun(run, token);
                    }
                    await waitForSpeechIdle(token);
                    HisAudioBus.stopLineBed();
                }

                if (token !== seqToken || myRunner !== activeRunnerId) break;
                // Jasná odmlka mezi dvěma po sobě jdoucími hlášeními
                await new Promise(r => setTimeout(r, 550));
            }
        } finally {
            if (activeRunnerId === myRunner) {
                isSpeaking = false;
                // Pokud mezitím do fronty přibyla další položka, navážeme plynule
                if (queue.length > 0) {
                    setTimeout(processQueue, 60);
                }
            }
        }
    }

    function enqueueAnnouncement(train, phase = 'boarding_call', isArrival = false, isManual = false, extraOpts = {}) {
        if (!train) return;
        if (!isManual && !state.soundEnabled) return;

        if (isManual) {
            // Ruční kliknutí přeruší aktuální hlášení a po krátké pauze pro speechSynthesis.cancel() spustí nové
            stopAll();
            queue.push({ train, phase, isArrival, isManual, extraOpts });
            setTimeout(processQueue, 80);
            return;
        }

        // Automatická hlášení se nikdy nepřekřikují ani neduplikují ve frontě
        const id = trainIdentity(train);
        const alreadyQueued = queue.some(j => !j.isManual && trainIdentity(j.train) === id && j.phase === phase);
        if (alreadyQueued) return;

        queue.push({ train, phase, isArrival, isManual, extraOpts });
        processQueue();
    }

    function stopAll() {
        seqToken++;
        activeRunnerId++;
        queue.length = 0;
        HisAudioBus.stopJingle();
        if (abortCurrentChunk) {
            abortCurrentChunk();
        }
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch {}
        }
        currentUtterances = [];
        HisAudioBus.stopLineBed();
        isSpeaking = false;
    }

    /* --- 5. STAVOVÝ AUTOMAT FÁZÍ A DETEKCE MIMOŘÁDNOSTÍ --- */
    const announcedKeys = new Set();
    const prevSnapshot = new Map();

    function trainIdentity(t) {
        return `${t.type || ''}_${t.trainNumOnly || t.trainNumber || t.dest}_${t.hour}:${t.minute}`;
    }

    function resetSession() {
        stopAll();
        announcedKeys.clear();
        prevSnapshot.clear();
    }

    function evaluateBoardTriggers(departures, isArrival, isBackground = true) {
        if (!state.hisAutoPhases || (!state.gongEnabled && !state.voiceEnabled)) return;
        const now = Date.now();
        const fullMode = state.hisDensity === 'full';

        // Průběžný úklid paměti odjetých vlaků pro nepřetržitý 24/7 Kiosk provoz
        if (prevSnapshot.size > 40 || announcedKeys.size > 120) {
            const activeIds = new Set(departures.map(trainIdentity));
            for (const id of Array.from(prevSnapshot.keys())) {
                if (!activeIds.has(id)) prevSnapshot.delete(id);
            }
            for (const key of Array.from(announcedKeys)) {
                const sepIdx = key.lastIndexOf('|');
                const id = sepIdx > 0 ? key.slice(0, sepIdx) : key;
                if (!activeIds.has(id)) announcedKeys.delete(key);
            }
        }

        for (const t of departures.slice(0, 6)) {
            const id = trainIdentity(t);
            const prev = prevSnapshot.get(id);
            const minsLeft = (t.depTs - now) / 60000;

            // 1) Mimořádnosti oproti minulému snímku
            if (prev && isBackground) {
                if (!prev.isCancelled && t.isCancelled && !announcedKeys.has(`${id}|cancelled`)) {
                    announcedKeys.add(`${id}|cancelled`);
                    enqueueAnnouncement(t, 'cancelled', isArrival, false);
                }
                if (prev.platform && t.platform && prev.platform !== t.platform && !announcedKeys.has(`${id}|plat_${t.platform}`)) {
                    announcedKeys.add(`${id}|plat_${t.platform}`);
                    enqueueAnnouncement(t, 'platform_change', isArrival, false);
                }
                const delayJump = (t.delayMin || 0) - (prev.delayMin || 0);
                if ((t.delayMin >= 5 && prev.delayMin < 5) || delayJump >= 5) {
                    const dk = `${id}|delay_${Math.floor(t.delayMin / 5) * 5}`;
                    if (!announcedKeys.has(dk)) {
                        announcedKeys.add(dk);
                        enqueueAnnouncement(t, 'delay_change', isArrival, false, { isDelayIncrease: prev.delayMin >= 5 });
                    }
                }
            }
            prevSnapshot.set(id, {
                platform: t.platform,
                delayMin: t.delayMin || 0,
                isCancelled: Boolean(t.isCancelled)
            });

            if (t.isCancelled) continue;

            // 2) Časové fáze odjezdu / příjezdu
            if (isArrival) {
                if (minsLeft <= 2.0 && minsLeft >= 0.3 && !announcedKeys.has(`${id}|arriving`)) {
                    announcedKeys.add(`${id}|arriving`);
                    enqueueAnnouncement(t, 'arriving', true, false);
                }
            } else {
                if (fullMode && minsLeft <= 12.0 && minsLeft >= 8.0 && t.platform && !announcedKeys.has(`${id}|ready`)) {
                    announcedKeys.add(`${id}|ready`);
                    enqueueAnnouncement(t, t.stopKind === 'through' ? 'through_pre' : 'boarding_ready', false, false);
                } else if (minsLeft <= 5.0 && minsLeft >= 3.0 && !announcedKeys.has(`${id}|call`)) {
                    announcedKeys.add(`${id}|call`);
                    enqueueAnnouncement(t, 'boarding_call', false, false);
                } else if (minsLeft <= 1.5 && minsLeft >= 0.3 && !announcedKeys.has(`${id}|close`)) {
                    announcedKeys.add(`${id}|close`);
                    enqueueAnnouncement(t, 'boarding_close', false, false);
                }
            }
        }
    }

    // Safari/iOS/Android povolí řeč až po gestu uživatele; tichá fráze odemkne syntezátor pro pozdější automatická hlášení
    let speechPrimed = false;
    function primeSpeech() {
        if (speechPrimed || !('speechSynthesis' in window)) return;
        speechPrimed = true;
        try {
            const u = new SpeechSynthesisUtterance(' ');
            u.volume = 0;
            window.speechSynthesis.speak(u);
            refreshVoices();
        } catch {}
    }

    // Musí být volána synchronně z handleru gesta, proto se řeč odemyká před jakýmkoli await
    function unlockAudio() {
        primeSpeech();
        return HisAudioBus.unlockBus();
    }

    function getVoiceLabel() {
        const { voice, isMale } = selectVoice('cs-CZ');
        if (!voice) return 'Hlas: výchozí systémový';
        const shortName = voice.name.replace(/Microsoft\s+/i, '').replace(/\s*-\s*Czech.*$/i, '').trim();
        return `Hlas: ${shortName}${isMale ? ' • mužský baryton' : ' • výchozí hlas'}`;
    }

    function syncPaEffect() {
        HisAudioBus.setPaEffect(state.hisPaEffect);
    }

    if ('speechSynthesis' in window) {
        refreshVoices();
        window.speechSynthesis.addEventListener?.('voiceschanged', () => {
            refreshVoices();
            const badge = document.getElementById('hisVoiceBadge');
            if (badge) badge.textContent = getVoiceLabel();
        });
    }

    return {
        enqueueAnnouncement,
        evaluateBoardTriggers,
        stopAll,
        resetSession,
        getVoiceLabel,
        syncPaEffect,
        applyExternalDictionaries,
        setDictionaryError,
        getDictionaryStats: () => ({ ...workerDictStats }),
        expandStationText: expandCzechStationName,
        resolveCarrier: resolveCarrierSpokenName,
        formatLine: formatLineHis,
        formatPlatform: formatPlatformHis,
        formatTime: formatCzechTimeHis,
        formatStationText: (raw) => formatStationSegments(raw, state.hisForeignNative, 'flat').map(c => c.text).join(' '),
        formatStationMeta: (raw) => {
            const segs = formatStationSegments(raw, state.hisForeignNative, 'flat');
            return {
                text: segs.map(c => c.text).join(' '),
                langs: Array.from(new Set(segs.map(c => c.lang)))
            };
        },
        buildAnnouncementChunks: (train, phase = 'boarding_call', isArrival = false) => buildHisAnnouncement(train, phase, { foreignNative: state.hisForeignNative, isArrival }).chunks,
        buildAnnouncementText: (train, phase = 'boarding_call') => buildHisAnnouncement(train, phase, { foreignNative: state.hisForeignNative, isArrival: state.boardMode === 'arr' }).chunks.map(c => c.text).join(' | '),
        unlockAudio,
        isAudioRunning: HisAudioBus.isRunning,
        playJingle: HisAudioBus.playJingle
    };
})();

function announceTrain(item, isManual = false) {
    if (!item) return;
    const isArr = state.boardMode === 'arr';
    HisRailwayAnnouncer.enqueueAnnouncement(item, isArr ? 'arriving' : 'boarding_call', isArr, isManual);
}
