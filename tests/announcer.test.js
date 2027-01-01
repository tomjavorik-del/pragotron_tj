const test = require('node:test');
const assert = require('node:assert');
const { appSource, pageWithInlineScript } = require('./app-source');
const { JSDOM, VirtualConsole } = require('jsdom');

// Celá stránka se spustí v jsdom; háček (jen v testu) zpřístupní HisRailwayAnnouncer z privátní IIFE.
const marker = "window.addEventListener('DOMContentLoaded'";
assert.ok(appSource.includes(marker), 'marker DOMContentLoaded nenalezen');
const html = pageWithInlineScript(src => src.replace(marker, `window.__his = HisRailwayAnnouncer;\n${marker}`));

const virtualConsole = new VirtualConsole();
const spoken = [];
const voices = [{ name: 'Test Czech', lang: 'cs-CZ' }, { name: 'Test German', lang: 'de-DE' }];
const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(w) {
        w.fetch = () => Promise.reject(new Error('offline'));
        // Náhrada syntezátoru řeči: zaznamenává, co se předalo prohlížeči k vyslovení
        w.speechSynthesis = {
            speaking: false,
            pending: false,
            getVoices: () => voices,
            speak: (u) => spoken.push(u),
            cancel: () => { spoken.length = 0; },
            addEventListener() {}
        };
        w.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    }
});
const his = dom.window.__his;
test.after(() => dom.window.close());

const train = {
    hour: '03', minute: '23', type: 'Sp', trainNumber: 'Sp 1451', trainNumOnly: '1451',
    operator: '', line: '', dest: 'ÚSTÍ N. L. HL. N.', destRaw: 'Ústí n. L. hl. n.',
    via: '', viaAll: ['Jirkov zastávka', 'Most'], platform: '2', notes: '', delay: '', delayMin: 0
};
const say = (t, phase) => his.buildAnnouncementText(t, phase);

test('hlášení: rozvinuté zkratky, číslo vlaku a čas', () => {
    const s = say(train, 'boarding_ready');
    assert.match(s, /spěšný vlak číslo čtrnáct padesát jedna/);
    assert.match(s, /Ústí nad Labem hlavní nádraží/);
    assert.match(s, /ve tři hodiny dvacet tři minut/);
    assert.match(s, /bude přistaven k nástupišti číslo dva/);
});

test('hlášení: boarding_call zmíní mezistanice před cílem', () => {
    assert.match(say(train, 'boarding_call'), /ve směru Jirkov zastávka, Most a Ústí nad Labem hlavní nádraží/);
});

test('hlášení: příjezd používá „ze směru“', () => {
    const s = say(train, 'arriving');
    assert.match(s, /přijíždí spěšný vlak/);
    assert.match(s, /ze směru Ústí nad Labem/);
});

test('hlášení: zpoždění se vyslovuje slovy', () => {
    assert.match(say({ ...train, delayMin: 12, delay: '+12' }, 'delay_change'), /o dvanáct minut opožděn/);
});

test('hlášení: poznámka o NAD přidá upozornění na úsek', () => {
    const note = 'Náhradní autobusová doprava v úseku Most - Bílina je zavedena.';
    assert.match(say({ ...train, notes: note }, 'boarding_call'),
        /Upozorňujeme cestující, v úseku Most – Bílina je zavedena náhradní autobusová doprava/);
});

test('formatTime / formatPlatform / formatLine', () => {
    assert.strictEqual(his.formatTime('14', '05'), 've čtrnáct hodin pět minut');
    assert.strictEqual(his.formatTime('00', '00'), 'v nula hodin nula minut');
    assert.strictEqual(his.formatPlatform('1', 'od'), 'od nástupiště číslo jedna');
    assert.strictEqual(his.formatPlatform('2A-B', 'k'), 'k nástupišti číslo dva, sektory aa a bé');
    assert.strictEqual(his.formatPlatform('', 'od'), '');
    assert.strictEqual(his.formatLine('S4'), 'linky es čtyři');
    assert.strictEqual(his.formatLine('5'), 'linky pět');
    assert.strictEqual(his.formatLine('12'), 'linky dvanáct');
    assert.strictEqual(his.formatLine('5/12'), 'linky pět a dvanáct');
});

test('formatStationText rozvíjí zkratky stanic', () => {
    assert.strictEqual(his.formatStationText('Praha hl. n.'), 'Praha hlavní nádraží');
    assert.strictEqual(his.formatStationText('Kralupy n. Vlt.'), 'Kralupy nad Vltavou');
});

test('dopravce RJ ÚK se vyslovuje jako Regiojet uu ká', () => {
    assert.strictEqual(his.resolveCarrier('RJ ÚK'), 'regyjo džet uu ká');
    assert.strictEqual(his.resolveCarrier('RJ UK'), 'regyjo džet uu ká');
    assert.strictEqual(his.resolveCarrier('RJ'), 'regyjo džet');
});

test('zkratka Třebechovice p.O. se rozepíše na Třebechovice pod Orebem', () => {
    assert.strictEqual(his.expandStationText('Třebechovice p.O'), 'Třebechovice pod Orebem');
    assert.strictEqual(his.expandStationText('Třebechovice p. O.'), 'Třebechovice pod Orebem');
});

test('příjezd: identifikace plynule přechází do směru jako u hlavního hlášení odjezdu', () => {
    const t = { ...train, line: 'S1', operator: 'České dráhy', destRaw: 'Dresden Hbf', dest: 'DRESDEN HBF', viaAll: [] };
    const beforeForeign = (phase, isArr) => {
        const chunks = his.buildAnnouncementChunks(t, phase, isArr);
        return chunks[chunks.findIndex(c => c.lang === 'de-DE') - 1];
    };
    const dep = beforeForeign('boarding_call', false);
    const arr = beforeForeign('arriving', true);
    assert.match(dep.text, /číslo .*ve směru$/);
    assert.match(arr.text, /číslo .*ze směru$/);
    assert.strictEqual(arr.prosody, dep.prosody);
    assert.strictEqual(arr.intonation, dep.intonation);
    assert.strictEqual(arr.pauseAfterMs, dep.pauseAfterMs);
});

test('cizojazyčná stanice: úseky kolem ní se předají syntezátoru najednou (bez mezer)', async () => {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const foreign = { ...train, line: '', operator: '', destRaw: 'Dresden Hbf', dest: 'DRESDEN HBF', viaAll: [] };
    spoken.length = 0;
    his.enqueueAnnouncement(foreign, 'boarding_call', false, true);

    const batches = [];
    for (let i = 0; i < 8; i++) {
        await sleep(160);
        if (!spoken.length) break;
        const batch = spoken.splice(0).filter(u => u.onend);
        batches.push(batch);
        batch.forEach(u => u.onend());
    }
    his.stopAll();

    const run = batches.find(b => b.length > 1);
    assert.ok(run, 'cizojazyčný úsek se nepředal spolu se sousedy');
    assert.deepStrictEqual(run.map(u => u.voice && u.voice.lang), ['cs-CZ', 'de-DE', 'cs-CZ']);
});

test('cizojazyčná stanice bez cizího hlasu se čte plynule jedním hlasem v jedné větě', async () => {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const saved = voices.splice(1, 1);
    try {
        const foreign = { ...train, line: '', operator: '', destRaw: 'Dresden Hbf', dest: 'DRESDEN HBF', viaAll: [] };
        spoken.length = 0;
        his.enqueueAnnouncement(foreign, 'boarding_call', false, true);
        const texts = [];
        for (let i = 0; i < 6; i++) {
            await sleep(160);
            if (!spoken.length) break;
            const batch = spoken.splice(0).filter(u => u.onend);
            texts.push(...batch.map(u => u.text));
            batch.forEach(u => u.onend());
        }
        his.stopAll();
        assert.ok(texts.some(t => /ve směru Dresden Hauptbahnhof, pravidelný odjezd/.test(t)), texts.join(' | '));
    } finally {
        voices.splice(1, 0, ...saved);
    }
});

test('hlášení: projíždějící a končící vlak se od výchozího liší', () => {
    const through = say({ ...train, stopKind: 'through' }, 'through_pre');
    assert.match(through, /přijede k nástupišti číslo dva/);
    assert.doesNotMatch(through, /přistaven/);
    const arrThrough = his.buildAnnouncementText({ ...train, stopKind: 'through' }, 'arriving');
    assert.match(arrThrough, /dále pokračuje/);
    const arrTerm = his.buildAnnouncementText({ ...train, stopKind: 'terminating' }, 'arriving');
    assert.match(arrTerm, /zde jízdu končí, prosíme, vystupte/);
    assert.doesNotMatch(say(train, 'arriving'), /dále pokračuje|jízdu končí/);
});
