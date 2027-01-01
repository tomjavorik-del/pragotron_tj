const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const { appSource: src } = require('./app-source');

function extract(name) {
    const m = new RegExp(`^function ${name}\\b[\\s\\S]*?^\\}`, 'm').exec(src);
    assert.ok(m, `funkce ${name} nenalezena`);
    return m[0];
}

const ctx = vm.createContext({ DOMParser: new JSDOM('').window.DOMParser });
vm.runInContext([
    'stripDiacritics', 'cleanHeaderStationName', 'normalizeStationName', 'stationMatchKey',
    'normalizePlatform', 'normalizeTrainType', 'computeDepartureTimestamp', 'parseSzHtml'
].map(extract).join('\n'), ctx);

const fixture = fs.readFileSync(path.join(__dirname, 'fixtures', 'chomutov-odjezdy.html'), 'utf8');
// Pole z jiného kontextu vm mají jiný prototyp, proto JSON round-trip pro deepStrictEqual.
const parse = (h, mode = 'dep') => JSON.parse(JSON.stringify(ctx.parseSzHtml(h, '1622', mode)));

test('parseSzHtml: název stanice a počet odjezdů', () => {
    const r = parse(fixture);
    assert.strictEqual(r.stationName, 'Chomutov');
    assert.strictEqual(r.sourceBadge, 'Odjezdy • SŽ');
    assert.strictEqual(r.departures.length, 4);
});

test('parseSzHtml: vlak, dopravce, cíl a čas', () => {
    const d = parse(fixture).departures.find(x => x.trainNumber === 'Sp 1451');
    assert.strictEqual(d.type, 'Sp');
    assert.strictEqual(d.trainNumOnly, '1451');
    assert.strictEqual(d.operator, 'RJ ÚK');
    assert.strictEqual(d.dest, 'ÚSTÍ N. L. HL. N.');
    assert.strictEqual(`${d.hour}:${d.minute}`, '03:23');
    assert.strictEqual(d.delayMin, 0);
    assert.strictEqual(d.platform, '');
    assert.strictEqual(d.line, '');
});

test('parseSzHtml: trasa „Přes“ vybere první mezistanici (jiná než výchozí a cílová)', () => {
    const d = parse(fixture).departures.find(x => x.trainNumber === 'Os 6801');
    assert.strictEqual(d.via, 'CHOMUTOV MĚSTO');
    assert.strictEqual(d.viaAll.length, 5);
    assert.ok(!d.viaAll.includes('Děčín hl. n.'));
    assert.ok(d.fullVia.includes('Bílina kyselka'));
});

test('parseSzHtml: aktuální čas se převede na zpoždění', () => {
    const d = parse(fixture).departures.find(x => x.trainNumber === 'Os 6801');
    assert.strictEqual(d.delayMin, 7);
    assert.strictEqual(d.delay, '+7');
    assert.strictEqual(d.isCancelled, false);
});

test('parseSzHtml: zrušený vlak', () => {
    const h = fixture.replace('>03:41<', '>Odřeknut<');
    const d = parse(h).departures.find(x => x.trainNumber === 'Os 6801');
    assert.strictEqual(d.isCancelled, true);
    assert.strictEqual(d.delay, 'ZRUŠ');
});

test('parseSzHtml: stránka bez odjezdů vyhodí chybu', () => {
    assert.throws(() => ctx.parseSzHtml('<html><body><table></table></body></html>', '1622'), /nevrátila žádné odjezdy/);
});

test('classifyStopKinds: výchozí / projíždějící / končící podle výskytu na protější tabuli', () => {
    const m = /^function classifyStopKinds\b[\s\S]*?^\}/m.exec(require('./app-source').appSource);
    assert.ok(m, 'classifyStopKinds nenalezena');
    const classify = new Function(`${m[0]}; return classifyStopKinds;`)();
    const dep = [{ trainNumOnly: '1' }, { trainNumOnly: '2' }];
    classify(dep, [{ trainNumOnly: '2' }], 'dep');
    assert.deepStrictEqual(dep.map(t => t.stopKind), ['start', 'through']);
    const arr = [{ trainNumOnly: '2' }, { trainNumOnly: '3' }];
    classify(arr, [{ trainNumOnly: '2' }], 'arr');
    assert.deepStrictEqual(arr.map(t => t.stopKind), ['through', 'terminating']);
    const unknown = [{ trainNumOnly: '9' }];
    classify(unknown, null, 'dep');
    assert.strictEqual(unknown[0].stopKind, undefined);
});
