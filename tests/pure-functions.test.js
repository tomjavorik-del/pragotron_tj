const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));

// Vytáhne top-level funkci z inline skriptu podle názvu (konec = řádek s `        }`).
function extract(name) {
    const m = new RegExp(`^ {8}function ${name}\\b[\\s\\S]*?^ {8}\\}`, 'm').exec(src);
    assert.ok(m, `funkce ${name} nenalezena`);
    return m[0];
}

const ctx = vm.createContext({});
vm.runInContext(['escapeHtml', 'stripDiacritics', 'computeDepartureTimestamp'].map(extract).join('\n'), ctx);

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
