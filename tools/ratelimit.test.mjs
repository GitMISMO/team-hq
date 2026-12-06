// GitHub's hourly limit (CN-117, Nov 29, 2026). Run on every change by .github/workflows/checks.yml:
//
//   npm i --no-save playwright-core@1.63.0 && node tools/ratelimit.test.mjs
//
// Every app shares the save relay's one GitHub account and its 5,000 calls an hour. This opens the newest saved
// version as a Test Copy (?try=<version>) in headless Chrome with a pretend sign-in and a pretend save relay holding
// made-up records, and a pretend clock, so nothing real is read or changed. It checks:
//   - the read timings: busy files every 2 minutes (3 when idle), the rest every 15;
//   - a hidden tab reads nothing, and showing it again makes one catch-up read;
//   - a save that gets a forced 429 RATE_LIMITED is kept (on the page and in this browser), not taken back,
//     with a quiet line saying it will save shortly;
//   - nothing is asked of the relay during the 5-minute pause;
//   - once the pause ends, the kept save goes out by itself and reads start again;
//   - no page errors.
// Exit code 1 if anything fails.
import { clockOn } from './test-clock.mjs';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = await import('playwright-core');

const versions = fs.readdirSync(path.join(ROOT, 'releases')).filter(f => /^upgrades-[0-9a-z]+\.js$/.test(f)).map(f => f.slice(9, -3)).sort();
const VER = process.env.HQ_VERSION || versions[versions.length - 1];

const SESSION = `window.ResourcesSession={current:()=>({email:'tester@example.org',name:'Kelly Bradshaw'}),
  token:()=>'t',canEdit:()=>true,role:()=>'user',requireAccess:()=>Promise.resolve(true),signIn:()=>Promise.resolve(),
  onChange:()=>{},require:()=>Promise.resolve(),ready:Promise.resolve()};`;
const STORE = {
  tasks: { docs: { t1: { id: 't1', t: 'Sample task', o: 'kelly', d: [], r: 'r1', w: '', s: 'Not Started', p: 'Normal', due: '', notes: '', rail: 0, ord: 10, at: 1 } } },
  rocks: { docs: { r1: { id: 'r1', name: 'Sample Project', status: 'Active', owner: 'kelly', lead: 'kelly', ws: [] } } },
};

const TYPES = { '.js': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let browser;
for (const o of [{ channel: 'chrome' }, { executablePath: process.env.CHROME || '/usr/bin/google-chrome' }, { executablePath: '/usr/bin/chromium' }]) {
  try { browser = await chromium.launch(o); break; } catch (e) {}
}
if (!browser) { console.log('::error::No Chrome to run the browser check in.'); process.exit(1); }

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
await clockOn(page, { always: true });
await page.addInitScript(() => { try { localStorage.setItem('tools:team-hq:hq.tour.kelly', 'done'); } catch (e) {} });
page.on('pageerror', e => errs.push(e.message));

/* every relay request the page actually sends: [method, name] */
let reads = [], limitOn = false, limitAnswers = 0;
const LIMIT_BODY = () => JSON.stringify({ error: 'RATE_LIMITED', message: 'API rate limit exceeded for user ID 1.', status: 429 });
await page.route('**/*', async r => {
  const u = r.request().url();
  if (u.includes('/assets/session.js')) return r.fulfill({ contentType: 'application/javascript', body: SESSION });
  if (u.includes('/assets/back.js')) return r.fulfill({ contentType: 'application/javascript', body: '' });
  if (u.includes('lambda-url')) {
    const name = decodeURIComponent((u.split('/data/')[1] || u.split('.on.aws/')[1] || '').split('?')[0]);
    reads.push([r.request().method(), name]);
    if (limitOn) { limitAnswers++; return r.fulfill({ status: 429, contentType: 'application/json', body: LIMIT_BODY() }); }
    if (r.request().method() === 'GET') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: STORE[name] || null, sha: STORE[name] ? 's0' : undefined }) });
    return r.fulfill({ contentType: 'application/json', body: '{"sha":"s1"}' });
  }
  if (u.startsWith('http://hq.test/team-hq/')) {
    const f = new URL(u).pathname.slice('/team-hq/'.length) || 'index.html';
    const fp = path.join(ROOT, f);
    if (fp.startsWith(ROOT + path.sep) && fs.existsSync(fp) && fs.statSync(fp).isFile())
      return r.fulfill({ body: fs.readFileSync(fp), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
    return r.fulfill({ status: 404, body: '' });
  }
  return r.abort();
});

let failed = 0;
const pass = m => console.log('ok   ' + m);
const fail = m => { failed++; console.log('::error::' + m); };
const expect = (c, m, why) => c ? pass(m) : fail(m + (why ? ' (' + why + ')' : ''));
const MIN = 60000;
const ahead = async ms => { await page.clock.runFor(ms); await page.waitForTimeout(400); };
/* a long jump: every timer that falls due fires once (an interval doesn't repeat for each step it missed) */
const jump = async ms => { await page.clock.fastForward(ms); await page.waitForTimeout(600); await page.clock.runFor(6000); await page.waitForTimeout(400); };
const taskReads = () => reads.filter(x => x[0] === 'GET' && x[1] === 'tasks').length;

try {
  await page.goto('http://hq.test/team-hq/?try=' + VER);
  await page.waitForFunction(() => window.__nx && window.__hqRelay && document.querySelector('nav button[data-nx="day"]'), null, { timeout: 30000 }).catch(() => {});
  await ahead(15000);
  console.log('Checking version ' + VER);
  const cfg = await page.evaluate(() => window.__hqRelay.config);
  expect(cfg.POLL_MS >= 2 * MIN && cfg.COOL_POLL_MS >= 15 * MIN, 'reads busy files every 2 minutes or more and the rest every 15 or more', JSON.stringify(cfg));
  expect(await page.evaluate(() => !!(window.__hqRelay.files['team-hq:tasks'] || {}).loaded), 'the tasks file is read when Team HQ opens');

  // Busy files: none in under 2 minutes, one by about 2
  await page.evaluate(() => document.dispatchEvent(new Event('pointerdown')));
  reads = [];
  await ahead(100000);
  expect(taskReads() === 0, 'the busy tasks file is not read again within 2 minutes', taskReads() + ' reads');
  await ahead(30000);
  expect(taskReads() === 1, 'the busy tasks file is read again at 2 minutes', taskReads() + ' reads');

  // A hidden tab reads nothing; showing it again makes one catch-up read
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  reads = [];
  await jump(20 * MIN);
  expect(reads.length === 0, 'a hidden tab reads nothing for 20 minutes', reads.map(x => x.join(' ')).join(', '));
  await page.evaluate(() => { delete document.visibilityState; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await ahead(2000);
  expect(taskReads() === 1, 'showing the tab again makes one catch-up read of the tasks file', taskReads() + ' reads');
  reads = [];
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await ahead(2000);
  expect(taskReads() === 0, 'showing it again a moment later reads nothing more', taskReads() + ' reads');

  // A save that hits GitHub's hourly limit (a forced 429) is kept, then saved
  await jump(3 * MIN);
  limitOn = true;
  /* the Test Copy holds every save back in the page; put a pretend relay in front of it that answers 429 while the limit is on */
  await page.evaluate(() => {
    const inner = window.fetch; window.__lim = { on: true, puts: 0, sent: [] };
    window.fetch = function (u, o) {
      const url = String(u && u.url || u), m = ((o && o.method) || 'GET').toUpperCase();
      if (m !== 'GET' && /lambda-url/.test(url) && /\/data\//.test(url)) {
        if (window.__lim.on) { window.__lim.puts++; return Promise.resolve(new Response(JSON.stringify({ error: 'RATE_LIMITED', message: 'API rate limit exceeded', status: 429 }), { status: 429, headers: { 'Content-Type': 'application/json' } })); }
        window.__lim.sent.push({ m, url, body: o && o.body });
      }
      return inner(u, o);
    };
    window.__saveState = 'waiting';
    window.claude.use('db').then(db => db.doc('tasks/t2').set({ id: 't2', t: 'Saved after the limit', o: 'kelly', s: 'Not Started', at: Date.now() }))
      .then(() => { window.__saveState = 'saved'; }, e => { window.__saveState = 'refused: ' + (e && (e.code || e.message)); });
  });
  await ahead(3000);
  let st = await page.evaluate(() => ({ lim: window.__lim.puts, limited: window.__hqRelay.limited(), until: window.__hqRelay.limitUntil() - Date.now(), save: window.__saveState,
    pending: (window.__hqRelay.files['team-hq:tasks'] || {}).pending.length, kept: localStorage.getItem('hq.unsaved') || '',
    toast: (document.getElementById('hq-savestate') || {}).textContent || '', tone: ((document.getElementById('hq-savestate') || {}).style || {}).background || '' }));
  expect(st.lim === 1, 'the save got the forced 429', st.lim + ' answers');
  expect(st.limited && st.until > 4 * MIN && st.until <= 5 * MIN, 'reads and saves are paused for 5 minutes', Math.round(st.until / 1000) + 's');
  expect(st.save === 'waiting' && st.pending === 1, 'the change is kept on the page, not taken back', st.save + ', ' + st.pending + ' waiting');
  expect(st.kept.includes('Saved after the limit'), 'the change is kept in this browser too');
  expect(/save shortly/i.test(st.toast) && !/b3372c|--bad/.test(st.tone), 'a quiet line says it will save shortly', st.toast + ' / ' + st.tone);
  const health = await page.evaluate(() => window.__hqHealth && window.__hqHealth.run().then(l => (l.rows.find(r => r.key === 'save') || {})));
  expect(health && health.level === 'warn' && /paused/i.test(health.line), 'System Health says saving is paused, not failing', health && health.level + ': ' + health.line);

  reads = []; limitAnswers = 0;
  await page.evaluate(() => { window.__hqRelay.poll(); window.__hqRelay.readOther('team-hq', 'tasks').catch(() => {}); });
  await jump(4 * MIN);
  st = await page.evaluate(() => ({ lim: window.__lim.puts, save: window.__saveState }));
  expect(reads.length === 0 && st.lim === 1, 'nothing is asked of the relay during the pause', reads.length + ' reads, ' + st.lim + ' saves tried');
  expect(st.save === 'waiting', 'the change is still waiting during the pause', st.save);

  limitOn = false;
  await page.evaluate(() => { window.__lim.on = false; });
  await jump(80000);
  st = await page.evaluate(() => ({ sent: window.__lim.sent.map(x => x.url.replace(/^https:\/\/[^/]+/, '') + ' ' + (x.body || '').slice(0, 0)), body: window.__lim.sent.map(x => x.body || '').join('|'), save: window.__saveState,
    pending: (window.__hqRelay.files['team-hq:tasks'] || {}).pending.length, kept: localStorage.getItem('hq.unsaved') || '', limited: window.__hqRelay.limited() }));
  expect(!st.limited, 'the pause ends after 5 minutes');
  expect(st.body.includes('Saved after the limit') && st.save === 'saved' && st.pending === 0, 'the kept change saves by itself once the pause ends', st.save + ', ' + st.sent.join(', '));
  expect(!st.kept.includes('Saved after the limit'), 'nothing is left waiting in this browser');
  expect(reads.some(x => x[0] === 'GET'), 'reads start again after the pause');

  expect(!errs.length, 'no page errors', errs.join(' | '));
} catch (e) {
  fail('the hourly-limit check stopped: ' + e.message);
}
await browser.close();
console.log(failed ? failed + ' problem' + (failed > 1 ? 's' : '') + '.' : 'No problems.');
process.exit(failed ? 1 : 0);
