const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { appSource: src } = require('./app-source');

// Vytáhne top-level funkci z inline skriptu podle názvu (konec = řádek s `        }`).
function extract(name) {
    const m = new RegExp(`^(?:async )?function ${name}\\b[\\s\\S]*?^\\}`, 'm').exec(src);
    assert.ok(m, `funkce ${name} nenalezena`);
    return m[0];
}

const ctx = vm.createContext({});
vm.runInContext(['escapeHtml', 'stripDiacritics', 'computeDepartureTimestamp', 'formatDeployedAt'].map(extract).join('\n'), ctx);

test('escapeHtml escapuje HTML znaky', () => {
    assert.strictEqual(ctx.escapeHtml('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

test('stripDiacritics odstraní diakritiku (a převede na malá písmena)', () => {
    assert.strictEqual(ctx.stripDiacritics('Ústí nad Labem'), 'usti nad labem');
});

test('computeDepartureTimestamp: odjezd po půlnoci se přepne na další den', () => {
    const ref = new Date(2025, 0, 10, 23, 50);
    const ts = ctx.computeDepartureTimestamp('00', '10', 0, ref);
    assert.strictEqual(new Date(ts).getDate(), 11);
});

test('computeDepartureTimestamp: zpoždění se přičte v minutách', () => {
    const ref = new Date(2025, 0, 10, 12, 0);
    const base = ctx.computeDepartureTimestamp('12', '30', 0, ref);
    assert.strictEqual(ctx.computeDepartureTimestamp('12', '30', 7, ref) - base, 7 * 60000);
});

test('computeDepartureTimestamp: neplatný vstup vrací 0', () => {
    assert.strictEqual(ctx.computeDepartureTimestamp('xx', '10'), 0);
});

test('fetchViaProxies: při selhání hlavní proxy použije záložní', async () => {
    const calls = [];
    const c = vm.createContext({
        FALLBACK_PROXY_URLS: ['https://zaloha.example/raw?url='],
        getActiveProxyUrl: () => 'https://hlavni.example/?url=',
        sanitizeProxyUrl: (v) => String(v || '').trim(),
        fetchWithSignal: async (url) => {
            calls.push(url);
            if (url.startsWith('https://hlavni')) throw new Error('HTTP 502');
            return '<table></table>';
        }
    });
    vm.runInContext(extract('fetchViaProxies'), c);
    const html = await c.fetchViaProxies('https://sz.example/a?b=1', 1000, null);
    assert.strictEqual(html, '<table></table>');
    assert.strictEqual(calls.length, 2);
    assert.ok(calls[1].startsWith('https://zaloha.example/raw?url=https%3A%2F%2Fsz.example'));
});

test('fetchViaProxies: AbortError se nezkouší přes zálohu', async () => {
    let n = 0;
    const c = vm.createContext({
        FALLBACK_PROXY_URLS: ['https://zaloha.example/?url='],
        getActiveProxyUrl: () => 'https://hlavni.example/?url=',
        sanitizeProxyUrl: (v) => v,
        fetchWithSignal: async () => { n++; const e = new Error('x'); e.name = 'AbortError'; throw e; }
    });
    vm.runInContext(extract('fetchViaProxies'), c);
    await assert.rejects(() => c.fetchViaProxies('https://sz.example/', 1000, null), { name: 'AbortError' });
    assert.strictEqual(n, 1);
});

test('sw.js předcachuje všechny skripty a styly z index.html', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const { pageHtml } = require('./app-source');
    const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
    const assets = [...pageHtml.matchAll(/(?:src|href)="((?:js|css|icons)\/[^"]+)"/g)].map(m => m[1]);
    assert.ok(assets.length >= 14);
    for (const a of assets) assert.ok(sw.includes(`'${a}'`), `${a} chybí v SHELL`);
});

test('stationQueryVariants: zkratky se rozepíší a zkusí i varianta bez „hlavní nádraží“', () => {
    const c = vm.createContext({});
    vm.runInContext(extract('stationQueryVariants'), c);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(c.stationQueryVariants('Praha hl. n.'))),
        ['Praha hl. n.', 'Praha hlavní nádraží', 'Praha']);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(c.stationQueryVariants('Ústí n. L. hl. n.'))),
        ['Ústí n. L. hl. n.', 'Ústí nad Labem hlavní nádraží', 'Ústí nad Labem']);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(c.stationQueryVariants('Most'))), ['Most']);
});

test('searchSzStationViaProxy: při prázdném výsledku zkusí rozepsaný název', async () => {
    const asked = [];
    const c = vm.createContext({
        stationQueryVariants: null,
        searchSzStationOnce: async (q) => { asked.push(q); return q === 'Praha hlavní nádraží' ? [{ key: '1' }] : []; }
    });
    vm.runInContext([extract('stationQueryVariants'), extract('searchSzStationViaProxy')].join('\n'), c);
    const r = await c.searchSzStationViaProxy('Praha hl. n.', null);
    assert.strictEqual(r.length, 1);
    assert.deepStrictEqual(asked, ['Praha hl. n.', 'Praha hlavní nádraží']);
});

test('fetchViaProxies: stránka bez tabulky (prázdná tabule) není chyba', async () => {
    const c = vm.createContext({
        FALLBACK_PROXY_URLS: [],
        getActiveProxyUrl: () => 'https://hlavni.example/?url=',
        sanitizeProxyUrl: (v) => v,
        fetchWithSignal: async () => '<html><body><span>Žádné spoje</span></body></html>'
    });
    vm.runInContext(extract('fetchViaProxies'), c);
    assert.ok((await c.fetchViaProxies('https://sz.example/', 1000, null)).includes('Žádné spoje'));
});

test('buildBoardSummary: textový přehled tabule pro čtečky', () => {
    const c = vm.createContext({});
    vm.runInContext(extract('buildBoardSummary'), c);
    const q = [{ type: 'Os', hour: '12', minute: '05', dest: 'Most', delay: '+5', platform: '2' }, null];
    assert.strictEqual(c.buildBoardSummary(q, 'dep'), 'Odjezdy: Os 12:05 do Most, zpoždění +5, nástupiště 2.');
    assert.strictEqual(c.buildBoardSummary([], 'arr'), 'Příjezdy: žádné spoje.');
});

test('formatDeployedAt: datum a čas nasazení česky v místním čase', () => {
    const iso = new Date(2027, 0, 1, 7, 38).toISOString();
    assert.match(ctx.formatDeployedAt(iso), /^Verze aplikace nasazena: 1\.\s1\.\s2027 v 07:38$/);
});

test('formatDeployedAt: neplatná hodnota (např. nevyplněná šablona) neshodí patičku', () => {
    assert.match(ctx.formatDeployedAt('{{ site.time }}'), /není k dispozici/);
    assert.match(ctx.formatDeployedAt(undefined), /není k dispozici/);
});

test('showDeployedAt: aktualizuje patičkový prvek appDeployText', async () => {
    const el = { textContent: 'Nasazeno: --' };
    const c = vm.createContext({
        document: {
            getElementById: (id) => id === 'appDeployText' ? el : null
        },
        fetch: async () => ({
            ok: true,
            json: async () => ({ deployedAt: new Date(2027, 0, 1, 7, 38).toISOString() })
        }),
        formatDeployedAt: ctx.formatDeployedAt
    });
    vm.runInContext(extract('showDeployedAt'), c);
    await c.showDeployedAt();
    assert.match(el.textContent, /^Verze aplikace nasazena:/);
});
