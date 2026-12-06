// Accessibility scan (CN-225, Dec 6, 2026; To Rock Solid item team-a11y). Run on every change by .github/workflows/checks.yml:
//
//   npm i --no-save --no-package-lock playwright-core@1.63.0 axe-core@4.10.3 && node tools/a11y.test.mjs
//
// Opens the newest saved version as a Test Copy (?try=<version>) in headless Chrome with a pretend sign-in and a
// pretend save relay holding made-up records, so nothing real is read or changed. Then, in the light look and the
// dark look, it opens every page in the left menu, Help, and a task's panel, and scans each with axe-core for the
// WCAG 2.1 A and AA rules: labels and names, colour contrast, keyboard use (nothing focusable hidden inside a button,
// scroll areas reachable by keyboard), and the rest of that set. Any problem fails the check, with the rule, the
// page and the first few places it was found. Page errors fail it too.
// Exit code 1 if anything fails.
import { clockOn } from './test-clock.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = await import('playwright-core');
const AXE = fs.readFileSync(createRequire(path.join(ROOT, 'package.json')).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const versions = fs.readdirSync(path.join(ROOT, 'releases')).filter(f => /^upgrades-[0-9a-z]+\.js$/.test(f)).map(f => f.slice(9, -3)).sort();
const VER = process.env.HQ_VERSION || versions[versions.length - 1];
const TYPES = { '.js': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

const SESSION = `window.ResourcesSession={current:()=>({email:'kelly@example.org',name:'Kelly Bradshaw'}),
  token:()=>'t',canEdit:()=>true,role:()=>'user',requireAccess:()=>Promise.resolve(true),signIn:()=>Promise.resolve(),
  onChange:()=>{},require:()=>Promise.resolve(),ready:Promise.resolve()};`;
const STORE = {
  tasks: { docs: { t1: { id: 't1', t: 'Sample task', o: 'kelly', d: [], r: 'r1', w: '', s: 'Not Started', p: 'Normal', due: '', notes: '', rail: 0, ord: 10, at: 1 } } },
  rocks: { docs: { r1: { id: 'r1', name: 'Sample Project', status: 'Active', owner: 'kelly', lead: 'kelly', ws: [] } } },
};

let browser;
for (const o of [{ channel: 'chrome' }, { executablePath: process.env.CHROME || '/usr/bin/google-chrome' }, { executablePath: '/usr/bin/chromium' }]) {
  try { browser = await chromium.launch(o); break; } catch (e) {}
}
if (!browser) { console.log('::error::No Chrome to run the browser check in.'); process.exit(1); }

let failed = 0;
const pass = m => console.log('ok   ' + m);
const fail = m => { failed++; console.log('::error::' + m); };

async function look(scheme) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: scheme }); await clockOn(page);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem('tools:team-hq:hq.tour.kelly', 'done'); } catch (e) {} });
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
  await page.waitForFunction(() => window.__nx && !document.querySelector('.hq-bootscreen, #hq-boot') && document.querySelector('nav button[data-hq="dates"]'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(5000);
  await page.addScriptTag({ content: AXE });

  const scan = async where => {
    const found = await page.evaluate(async tags => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
      return r.violations.map(v => ({ id: v.id, help: v.help, n: v.nodes.length, at: v.nodes.slice(0, 3).map(n => n.target.join(' ') + ((n.failureSummary || '').split('\n')[1] ? ': ' + n.failureSummary.split('\n')[1].trim() : '')) }));
    }, TAGS);
    if (!found.length) pass(`${scheme}: ${where} has no accessibility problems`);
    for (const v of found) fail(`${scheme}: ${where}: ${v.help} (${v.id}, ${v.n} place${v.n > 1 ? 's' : ''}): ${v.at.join(' | ').slice(0, 600)}`);
  };

  const menu = await page.evaluate(() => [...document.querySelectorAll('nav button[data-hq], nav button[data-nx]')]
    .map(b => ({ k: b.dataset.nx ? 'nx' : 'hq', v: b.dataset.nx || b.dataset.hq, t: b.textContent.trim() }))
    .filter((b, i, a) => a.findIndex(x => x.k === b.k && x.v === b.v) === i));
  if (menu.length < 10) fail(`${scheme}: only ${menu.length} pages found in the left menu`);
  await scan('the opening page');
  for (const b of menu) {
    const loc = page.locator(`nav button[data-${b.k}="${b.v}"]`).first();
    if (!(await loc.isVisible().catch(() => false))) continue;
    await loc.click(); await page.waitForTimeout(1200);
    await scan(b.t || b.v);
  }
  if (await page.locator('#help-btn').isVisible().catch(() => false)) { await page.click('#help-btn'); await page.waitForTimeout(1000); await scan('Help'); }
  await page.locator('nav button[data-hq="dates"]').first().click(); await page.waitForTimeout(800);
  if (await page.locator('#newtask').isVisible().catch(() => false)) { await page.click('#newtask'); await page.waitForTimeout(800); await scan('the New Task panel'); }
  if (errs.length) fail(`${scheme}: page errors: ${errs.join(' | ')}`); else pass(`${scheme}: no page errors`);
  await page.close();
}

try {
  console.log('Checking version ' + VER + ' with axe-core ' + JSON.parse(fs.readFileSync(createRequire(path.join(ROOT, 'package.json')).resolve('axe-core/package.json'), 'utf8')).version);
  await look('light');
  await look('dark');
} catch (e) {
  fail('the accessibility scan stopped: ' + e.message);
}
await browser.close();
console.log(failed ? failed + ' problem' + (failed > 1 ? 's' : '') + '.' : 'No problems.');
process.exit(failed ? 1 : 0);
