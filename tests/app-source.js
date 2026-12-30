const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pageHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// Skripty v pořadí, v jakém je načítá index.html (sdílejí globální scope).
const scriptTags = [...pageHtml.matchAll(/^[ \t]*<script src="(js\/[^"]+)"><\/script>[ \t]*\n?/gm)];
const appSource = scriptTags
    .map(m => fs.readFileSync(path.join(root, m[1]), 'utf8'))
    .join('\n');

// HTML, ve kterém jsou externí skripty nahrazené jedním inline skriptem (pro jsdom).
function pageWithInlineScript(transform = (s) => s) {
    let first = true;
    return pageHtml.replace(/^[ \t]*<script src="js\/[^"]+"><\/script>[ \t]*\n?/gm, () => {
        if (!first) return '';
        first = false;
        return `<script>${transform(appSource)}</script>\n`;
    });
}

module.exports = { appSource, pageHtml, pageWithInlineScript };
