// Check that dist/timeline.html embeds the same timeline data as the original timeline-data.js.
// Usage: node scripts/compare-timeline.mjs OLD_timeline-data.js dist/timeline.html
import fs from 'node:fs';
const [oldJs, newHtml] = process.argv.slice(2);
globalThis.window = {};
new Function('window', fs.readFileSync(oldJs, 'utf8'))(globalThis.window);
const before = window.SOUN_TL;
const m = fs.readFileSync(newHtml, 'utf8').match(/<script>window\.SOUN_TL=(.*?);<\/script>/s);
if (!m) { console.error('timeline: inline data script not found'); process.exit(1); }
const after = JSON.parse(m[1]);
const strip = (o) => JSON.stringify({ ...o, img: undefined });
const same = strip(before) === strip(after);
console.log(`timeline data: ${same ? 'identical' : 'DIFFERENT'} (${JSON.stringify(after).length} bytes, img=${after.img})`);
process.exit(same ? 0 : 1);
