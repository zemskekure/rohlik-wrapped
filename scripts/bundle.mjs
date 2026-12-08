// Inlines stats.js + data.js into one self-contained HTML file: dist/rohlik-wrapped.html
// With --template, leaves a placeholder instead of data: dist/template.html (for claude.ai artifacts).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const template = process.argv.includes('--template');
let html = r('../wrapped/index.html');
const inline = (code) => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`;
html = html.replace('<script src="stats.js"></script>', () => inline(r('../wrapped/stats.js')));
html = html.replace('<script src="data.js"></script>', () => template
  ? '<script>\nwindow.WRAPPED_DATA = /*__ORDERS_JSON__*/null;\n</script>'
  : inline(r('../wrapped/data.js')));
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
const out = template ? '../dist/template.html' : '../dist/rohlik-wrapped.html';
writeFileSync(new URL(out, import.meta.url), html);
console.log('✔ ' + out.replace('../', ''));
