// Date-proof run (CN-268, Dec 6, 2026): runs every Team HQ test with the clock set to the last day of this month,
// the last day of next month and Dec 31 (each at 11:30 PM; a date that repeats runs once), and fails if any test fails at either. Not part of every change's checks
// (it runs each test up to three more times); run it after changing a test or anything that reads today's date:
//   npm i --no-save --no-package-lock playwright-core@1.63.0 axe-core@4.10.3 && node tools/date-proof.mjs
// Each test imports tools/test-clock.mjs, which reads TEST_NOW.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const d = new Date(), y = d.getFullYear(), pad = n => String(n).padStart(2, '0');
const end = k => { const e = new Date(y, d.getMonth() + 1 + k, 0); return `${e.getFullYear()}-${pad(e.getMonth() + 1)}-${pad(e.getDate())}T23:30:00`; };
const times = [end(0), end(1), `${y}-12-31T23:30:00`];
const only = process.argv.slice(2);
const tests = readdirSync(new URL('.', import.meta.url)).filter(f => /\.test\.mjs$/.test(f) && (!only.length || only.some(o => f.includes(o)))).sort();
let bad = 0;
for (const when of [...new Set(times)]) for (const t of tests) {
  const r = spawnSync(process.execPath, ['tools/' + t], { env: Object.assign({}, process.env, { TEST_NOW: when }), encoding: 'utf8', timeout: 300e3 });
  const ok = r.status === 0; if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'FAIL ') + t + ' at ' + when);
  if (!ok) console.log(String((r.stdout || '') + (r.stderr || '')).split('\n').slice(-15).join('\n'));
}
console.log(bad ? bad + ' test run' + (bad > 1 ? 's' : '') + ' failed.' : 'Every test passed at every date.');
process.exit(bad ? 1 : 0);
