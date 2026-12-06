// A test's clock (CN-268, Dec 6, 2026: tests never fail just because of the date).
// Import it first in every test. Without TEST_NOW it changes nothing. With TEST_NOW set (an ISO time, for example
// TEST_NOW=2026-12-31T23:30:00), this Node process and every page the test opens run as if it were that moment:
//   import { clockOn } from './test-clock.mjs';   ...   const page = await browser.newPage(...); await clockOn(page);
// tools/date-proof.mjs runs every test this way at the last day of this month and at Dec 31.
const raw = process.env.TEST_NOW || '';
export const FIXED = raw ? Date.parse(raw) : null;
if (raw && !Number.isFinite(FIXED)) throw new Error('TEST_NOW is not a date: ' + raw);
if (FIXED != null) {
  const Real = Date, off = FIXED - Real.now();
  class TestDate extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); }
    static now() { return Real.now() + off; }
  }
  globalThis.Date = TestDate;
}
// Gives the page the same clock as this process. A test that drives the clock itself passes { always: true }.
export async function clockOn(page, opt = {}) {
  if (FIXED != null) return page.clock.install({ time: Date.now() });
  if (opt.always) return page.clock.install();
}
