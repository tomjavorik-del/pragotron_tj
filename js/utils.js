'use strict';

/* ============================================================================
   3. FORMÁTOVÁNÍ TEXTU, NORMALIZACE A POMOCNÉ FUNKCE
   ============================================================================ */
function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function stripDiacritics(str) {
    return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}

function cleanHeaderStationName(raw) {
    return String(raw || '')
        .replace(/\(\s*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeStationName(raw) {
    if (!raw) return '';
    let s = String(raw)
        .replace(/\(\s*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    s = s.replace(/hlavn[íi]\s+n[áa]dra[žz][íi]/gi, ' HL. N.');
    s = s.replace(/hl\.\s*n\.?/gi, ' HL. N.');
    s = s.replace(/Masarykovo\s+n[áa]dra[žz][íi]/gi, 'MASARYK. N.');
    s = s.replace(/(?:nad|n\.)\s*Lab(?:em|\.)/gi, ' N. L. ');
    s = s.replace(/(?:nad|n\.)\s*L\./gi, ' N. L. ');
    s = s.replace(/(?:nad|n\.)\s*Vlt(?:avou|\.)/gi, ' N. VLT. ');
    s = s.replace(/(?:nad|n\.)\s*Oh[řr][íi]/gi, ' N. OHŘÍ ');
    s = s.replace(/v\s+[ČC]ech[áa]ch/gi, 'V Č.');
    s = s.replace(/\b([NP])\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/gi, '$1. $2');
    s = s.replace(/\s+/g, ' ').trim().toUpperCase();
    return s;
}

function stationMatchKey(name) {
    return stripDiacritics(normalizeStationName(name))
        .replace(/[^a-z0-9]/g, '');
}

function normalizePlatform(raw) {
    if (raw === null || raw === undefined) return '';
    const s = String(raw)
        .replace(/[–—]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
    // Odmítnout prázdné hodnoty, samotné pomlčky/lomítka ("–", "/") nebo omylem zachycený název trasy
    if (!s || /^[-\/0\s]+$/.test(s) || /^n\/a$/i.test(s)) return '';
    if (s.length > 24 || /\s-\s/.test(s)) return '';

    const cleanPart = (p) => p.replace(/\s*-\s*/g, '-').replace(/\s+/g, '').toUpperCase();
    const isEmptyPart = (p) => !p || /^[-0]+$/.test(p);

    // Formát SŽ: "nástupiště / kolej" (např. "1/2", "1A-B / 2", "4 / 7S", "– / 1", "– / MN", "/")
    const slashIdx = s.indexOf('/');
    if (slashIdx >= 0) {
        const left = cleanPart(s.slice(0, slashIdx));
        const right = cleanPart(s.slice(slashIdx + 1));
        if (isEmptyPart(left)) {
            // Stanice bez číslovaného nástupiště ("– / 1" -> prázdné), výjimka pro speciální část nádraží ("– / MN" v Čáslavi)
            if (right === 'MN') return 'MN';
            return '';
        }
        if (/^\d{1,2}$/.test(left)) {
            const rightSector = right.match(/^\d{1,2}([A-Z](?:-[A-Z])?)$/);
            if (rightSector) return `${left}${rightSector[1]}`;
        }
        return left;
    }
    const cleaned = cleanPart(s);
    return isEmptyPart(cleaned) ? '' : cleaned;
}

function normalizeTrainType(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const up = s.toUpperCase();
    if (up === 'OS') return 'Os';
    if (up === 'SP') return 'Sp';
    if (up === 'EX') return 'Ex';
    if (up === 'RJET') return 'RJ';
    if (['R', 'IC', 'EC', 'SC', 'RJ', 'EN', 'NJ', 'LE', 'TL', 'S'].includes(up)) return up;
    if (/^R\d/.test(up)) return 'R';
    if (/^OS\d/.test(up)) return 'Os';
    if (/^SP\d/.test(up)) return 'Sp';
    if (/^S\d/.test(up)) return 'Os';
    return s.slice(0, 3);
}

function formatFlapHtml(value, drumType) {
    const val = String(value || '');
    if (!val) return '';

    if (drumType === 'type') {
        if (val === 'Os') return '<span class="sf-inline">O<span class="text-lower">s</span></span>';
        if (val === 'Sp') return '<span class="sf-inline">S<span class="text-lower">p</span></span>';
        if (val === 'Ex') return '<span class="sf-inline">E<span class="text-lower">x</span></span>';
        return escapeHtml(val);
    }

    if (drumType === 'dest' || drumType === 'via') {
        const escaped = escapeHtml(val);
        if (/\s+HL\.\s*N\.$/i.test(escaped)) {
            return `<span class="sf-inline">${escaped.replace(/\s+(HL\.\s*N\.)$/i, '<span class="text-sub">$1</span>')}</span>`;
        }
        return escaped;
    }

    return escapeHtml(val);
}

function getFlapTone(value, drumType) {
    if (drumType === 'type') {
        if (RED_TYPES.has(value)) return 'tone-red';
        if (BLUE_TYPES.has(value)) return 'tone-blue';
    }
    if (drumType === 'delay' && value) {
        return 'tone-delay';
    }
    return '';
}

function extractSzKeyFromInput(raw) {
    if (!raw) return '';
    const t = String(raw).trim();
    if (/^\d{1,6}$/.test(t)) return t;
    const m = t.match(/[?&]Key=(\d+)/i) || t.match(/\bKey\s*=\s*(\d+)/i);
    return m ? m[1] : '';
}

function sanitizeProxyUrl(raw) {
    let v = String(raw || '').trim();
    const md = v.match(/^\[(https?:\/\/[^\]]+)\]\((https?:\/\/[^)]+)\)$/i);
    if (md) v = md[1];
    return v.trim();
}

function getActiveProxyUrl() {
    const userVal = sanitizeProxyUrl(state.customProxy);
    return userVal || sanitizeProxyUrl(DEFAULT_PROXY_URL);
}

// Sestaví vyhledávací URL proxy bez parametru ?url= (připojí ?search=...)
function getProxySearchUrl(query) {
    const proxyBase = getActiveProxyUrl();
    if (!proxyBase) return '';
    const cleanBase = proxyBase.replace(/\/?\?url=.*$/i, '').replace(/\/+$/, '');
    return `${cleanBase}/?search=${encodeURIComponent(query.trim())}`;
}

// Sestaví URL pro živé číselníky CIS JŘ (stanice + dopravci) z Cloudflare Workeru
function getProxyDictionariesUrl(refresh = false) {
    const proxyBase = getActiveProxyUrl();
    if (!proxyBase) return '';
    const cleanBase = proxyBase.replace(/\/?\?url=.*$/i, '').replace(/\/+$/, '');
    return `${cleanBase}/?dictionaries=1${refresh ? '&refresh=1' : ''}`;
}

function getProxyDebugUrl() {
    const proxyBase = getActiveProxyUrl();
    if (!proxyBase) return '';
    const cleanBase = proxyBase.replace(/\/?\?url=.*$/i, '').replace(/\/+$/, '');
    return `${cleanBase}/?debug=1`;
}

// Výpočet skutečného timestampu odjezdu se správným přechodem přes půlnoc
function computeDepartureTimestamp(hourStr, minStr, delayMin = 0, refDate = new Date()) {
    const h = parseInt(hourStr, 10);
    const m = parseInt(minStr, 10);
    if (Number.isNaN(h) || Number.isNaN(m)) return 0;

    const d = new Date(refDate.getTime());
    d.setHours(h, m, 0, 0);

    const diffMs = d.getTime() - refDate.getTime();
    if (diffMs < -6 * 3600 * 1000) {
        d.setDate(d.getDate() + 1);
    } else if (diffMs > 18 * 3600 * 1000) {
        d.setDate(d.getDate() - 1);
    }
    return d.getTime() + (delayMin || 0) * 60000;
}

// Text s datem a časem nasazení pro patičku (čas podle místního času prohlížeče)
function formatDeployedAt(iso) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return 'Verze aplikace: datum nasazení není k dispozici';
    const date = d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });
    const time = d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
    return `Verze aplikace nasazena: ${date} v ${time}`;
}
