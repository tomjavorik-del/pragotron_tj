const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const appSource = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
const pageHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

module.exports = { appSource, pageHtml };
