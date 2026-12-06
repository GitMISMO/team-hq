// No pop-ups about background problems (CN-120, Nov 30, 2026). Run on every change by .github/workflows/checks.yml:
//
//   npm i --no-save playwright-core@1.63.0 && node tools/health.test.mjs
//
// Opens the newest saved version as a Test Copy (?try=<version>) in headless Chrome with a pretend sign-in and a
// pretend save relay holding made-up records, where the signed-in person's email flow last ran 3 hours ago (a flow
// that stopped without failing). Once as Kelly (staff) and once as Jonna, it checks:
//   - no bar, toast or alert about it appears on the screen people work in;
//   - System Health lists it as a Problem, with since when and what fixes it;
//   - the coloured dot on System Health in the left menu shows only for Jonna;
//   - no page errors.
// Exit code 1 if anything fails.
import { clockOn } from './test-clock.mjs';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = await import('playwright-core');

const versions = fs.readdirSync(path.join(ROOT, 'releases')).filter(f => /^upgrades-[0-9a-z]+\.js$/.test(f)).map(f => f.slice(9, -3)).sort();
const VER = process.env.HQ_VERSION || versions[versions.length - 1];
const TYPES = { '.js': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

let browser;
for (const o of [{ channel: 'chrome' }, { executablePath: process.env.CHROME || '/usr/bin/google-chrome' }, { executablePath: '/usr/bin/chromium' }]) {
  try { browser = await chromium.launch(o); break; } catch (e) {}
}
if (!browser) { console.log('::error::No Chrome to run the browser check in.'); process.exit(1); }

let failed = 0;
const pass = m => console.log('ok   ' + m);
const fail = m => { failed++; console.log('::error::' + m); };
const expect = (c, m, why) => c ? pass(m) : fail(m + (why ? ' (' + why + ')' : ''));
const BG = /flow may be off|Power Automate|GitHub|save relay|hourly limit|% full/i;

async function as(id, name) {
  const SESSION = `window.ResourcesSession={current:()=>({email:'${id}@example.org',name:'${name}'}),
    token:()=>'t',canEdit:()=>true,role:()=>'user',requireAccess:()=>Promise.resolve(true),signIn:()=>Promise.resolve(),
    onChange:()=>{},require:()=>Promise.resolve(),ready:Promise.resolve()};`;
  const STORE = {
    tasks: { docs: { t1: { id: 't1', t: 'Sample task', o: id, d: [], r: '', w: '', s: 'Not Started', p: 'Normal', due: '', notes: '', rail: 0, ord: 10, at: 1 } } },
    ['mail-' + id]: { at: new Date(Date.now() - 3 * 3600e3).toISOString(), msgs: [] },
  };
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await clockOn(page);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(k => { try { localStorage.setItem('tools:team-hq:hq.tour.' + k, 'done'); } catch (e) {} }, id);
  await page.route('**/*', async r => {
    const u = r.request().url();
    if (u.includes('/assets/session.js')) return r.fulfill({ contentType: 'application/javascript', body: SESSION });
    if (u.includes('/assets/back.js')) return r.fulfill({ contentType: 'application/javascript', body: '' });
    if (u.includes('lambda-url')) {
      const nm = decodeURIComponent((u.split('/data/')[1] || '').split('?')[0]);
      if (r.request().method() === 'GET') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: STORE[nm] || null, sha: STORE[nm] ? 's0' : undefined }) });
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
  await page.goto('http://hq.test/team-hq/?try=' + VER);
  await page.waitForFunction(() => window.__nx && window.__hqHealth && window.__S && window.__S.me && document.querySelector('#hh-btn'), null, { timeout: 30000 }).catch(() => {});
  const me = await page.evaluate(() => window.__S && window.__S.me);
  expect(me === id, `signed in as ${name}`, String(me));
  await page.evaluate(() => window.__hqHealth.run(true));
  await page.waitForTimeout(1500);
  const st = await page.evaluate(() => {
    const L = (window.__hqHealth.last() || {}).rows || [];
    const vis = el => !!el && !el.hidden && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0;
    const pops = [...document.querySelectorAll('[role=alert], #hh-bar, #hq-savestate, .nx-toast, .hqx-toast, .skin-toast, .ed-toast, #toast')].filter(vis).map(e => e.textContent.trim());
    const dot = document.querySelector('#hh-btn .hh-dot');
    return { mail: L.find(r => /^mail-/.test(r.key)) || null, pops, dot: dot ? dot.className : '', dotShown: vis(dot) };
  });
  expect(st.mail && st.mail.level === 'bad', `${name}: the stopped email flow is a Problem on System Health`, JSON.stringify(st.mail));
  expect(st.mail && st.mail.since > 0, `${name}: the Problem says since when`);
  expect(st.mail && /Power Automate/.test(st.mail.line), `${name}: the Problem says what fixes it`);
  expect(!st.pops.some(t => BG.test(t)), `${name}: nothing about it pops up on the screen`, st.pops.join(' | '));
  if (id === 'jonna') expect(/\bbad\b/.test(st.dot) && st.dotShown, 'Jonna: the System Health dot in the left menu is red', st.dot);
  else expect(!st.dotShown && !/\b(bad|warn|ok)\b/.test(st.dot), `${name}: no System Health dot in the left menu`, st.dot);
  await page.evaluate(() => window.__hqHealth.open());
  await page.waitForTimeout(800);
  const txt = await page.evaluate(() => (document.querySelector('.hq-prob .hh-in') || {}).textContent || '');
  expect(/Problem/.test(txt) && /Since /.test(txt), `${name}: the System Health page shows the Problem line and since when`);
  expect(!errs.length, `${name}: no page errors`, errs.join(' | '));
  await page.close();
}

try {
  console.log('Checking version ' + VER);
  await as('kelly', 'Kelly Bradshaw');
  await as('jonna', 'Jonna Critchley');
} catch (e) {
  fail('the System Health check stopped: ' + e.message);
}
await browser.close();
console.log(failed ? failed + ' problem' + (failed > 1 ? 's' : '') + '.' : 'No problems.');
process.exit(failed ? 1 : 0);
