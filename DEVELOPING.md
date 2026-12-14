# Working on Team HQ

Read this before changing anything in Team HQ, whether you are a person or a Claude. It says where everything
lives, how a change goes live, how to roll back, what Team HQ connects to, and the rules Jonna has set.
`CHANGELOG.md` says what changed and when. Help inside Team HQ (the ? at the foot of the left menu) is for the
people who use it; this file is for whoever changes it. When a feature changes, update both in the same change.

## What Team HQ Is

MISMO's team hub at **https://resources.mismo.org/team-hq/**, behind the one MISMO sign-in. Everyone on staff uses
it: My Dashboard (tiles, including a tile for every other MISMO system), Inbox (flagged Outlook mail), My Tasks,
Calendar, My Board, Today, Team Projects, Plans, Key Dates, Find a Time, Team Meeting, Sync Ups, Expenses (also
an installable phone app), System Health and Connected Systems. Jonna owns it.

## Where Everything Lives

| What | Where |
| --- | --- |
| The page (public, code only) | This repository, `GitMISMO/team-hq`, served by GitHub Pages |
| The base app | `index.html`: the original tool and its "door" to the save relay. Changed rarely, by hand, and checked (see Checks) |
| Everything added since | `upgrades.js`, built from `src/` by `build.py`, loaded by `index.html` as `upgrades.js?v=<version>` |
| Every saved version | `releases/upgrades-<version>.js` (the Test Copy and Publish a Version read these) |
| Offline copy | `sw.js` (always network first; opens the last copy with no signal) |
| Team data (private) | `GitMISMO/team-hq-data`, only through the save relay, project key `team-hq` |
| Connected Systems, view only | `connected-systems/index.html`, at /team-hq/connected-systems/ (Nov 24, 2026): its own page, not part of `upgrades.js`. It reads `team-hq-data` `data/connected-systems/systemsmap.json` (written by that repository's `connected-systems.yml`) with the relay key `connected-systems`, or with `team-hq` for Team HQ people who weren't given Connected Systems on its own (CN-027), draws it with `src/systems.js` and saves nothing. It goes live when pushed to `main`; no version needed |
| Private plan notes (private) | `GitMISMO/team-hq-private-data`, relay key `team-hq-private`, only for people given *Team HQ Private Notes* |
| Sign-in and who can open what | `/assets/session.js` on resources.mismo.org, and People & Access in the admin console |

**Never put team data, a key, a token or a password in this repository.** It is public. The checks look for keys
on every change. The Connected Systems page's content (systems, connections, stories, requests, the standards
prompt) lives only in the private `systemsmap` collection, never in this code.

## The Source

`src/` holds every piece of `upgrades.js`. `build.py` joins them, in this order, each inside its own
`MODS.push(function(){ ... })` so a failure in one part leaves the rest of Team HQ working:

| File | What it is |
| --- | --- |
| `frame-head.js`, `frame-tail.js` | The wrapper: the shared helpers, the module list and `boot()` |
| `guard.js` | Version stamp (`BUILD`), the Test Copy and Run Check, the team error log |
| `bootscreen.js` | The opening cover while Team HQ loads |
| `hqx.js` | Shared extras the other parts use |
| `skin.js` | The MISMO Media look, My Board styling, Expenses on phones |
| `projects-v2.js` | Team Projects: Board, Timeline, Who's on What, Status, Workload, templates and rules |
| `hub.js` | My Hub and the system tiles |
| `findtime.js` | Find a Time |
| `plans-v2.js` | Plans |
| `today.js` | Today: Counting Down and the Next Four Weeks |
| `meeting.js` | Team Meeting run of show and Put It on the Screen |
| `mobile.js` | Phone layout and bottom tab bar |
| `syncs.js` | Sync Ups |
| `systems.js` | Connected Systems (the page; its content comes from the private record), including the Change Notices and Failures tabs |
| `events.js` | Industry Events: the page, the event panel, its dashboard tile, and `tripsFor` for the Expenses trip list (Nov 22, 2026). Each event's own tasks (`tasks`: id, t, who, due, done) and each contact's `role` were added Nov 24, 2026 (CN-023); its Panels (`panels`: id, title, date, time, note, people: id, name, role, title, company, email, member, k, cid) Nov 24, 2026 (CN-024) |
| `next.js` | The current Team HQ shell: My Dashboard, Inbox, My Tasks, Calendar, System Health and more |
| `oofdates.js` | Out of Office key dates from Outlook automatic replies |
| `expenses.js` | Expenses: the whole page, editor, mileage, policy, trips, expense@ inbox, sending, Ready to Enter, downloads (live Nov 21, 2026; `?exp=old` turns it off for a tab) |
| `expinbox.js` | The expense@ inbox: emailed receipts become draft expenses |
| `mileage.js` | Mileage in the expense editor: miles driven × the IRS rate for the date |
| `exporg.js` | Expenses: receipts join the person's nearby trip, the trip drop-down, folded trips and the Entered fold |
| `expdone.js` | Expenses: Done — Send to Vanessa per trip, her Ready to Enter list, entered and reminder notes |
| `history.js` | Change History: a History section on each item's panel and Recent Changes in System Health, read from `data/history.json` |
| `viewer.js` | Attached files open to read in the pop-up (Dec 9, 2026): Outlook .msg (compound file, MAPI properties, compressed RTF with the HTML inside it) and .eml (MIME), each with its attachments; .docx, .xlsx and .pptx (unzipped with the browser's own `DecompressionStream`); text, CSV, RTF, HTML, video, audio. The page allows only its own scripts, so nothing outside is used. Index.html's `attView` hands every file to `window.__attViewer`, and the Files list's "Look at it" titles come from `window.__attCanView`; without the module, pictures and PDFs open and everything else downloads, as before. An email's HTML shows in a sandboxed frame with no scripts |
| `tour.js` | The guided tour and page help |
| `design.js` | The design layer: readable muted text, focus ring, reduced motion |

## How a Change Goes Live

1. **Before you start**, open this repository's commits page and check nobody else has changed Team HQ since the
   copy you are working from. If they have, start from theirs and add only your changes.
2. **Change the files in `src/`.** Never edit `upgrades.js` or a file in `releases/` by hand.
3. **Build:** `python3 build.py <version>`. Versions are the date plus a letter: `20261109b`, then `20261109c`; after
   `z` comes `za`, `zb`. This writes `releases/upgrades-<version>.js`.
4. **Upload** the changed `src/` files and the new release file, and add a line to `CHANGELOG.md` for anything
   people would notice. The Team HQ Checks run on every upload.
   GitHub Pages usually puts an upload on the site within a minute or two. Now and then its deploy hangs; if the
   Test Copy says the version isn't saved after five minutes, any later upload restarts the deploy.
5. **Try it in the Test Copy:** `https://resources.mismo.org/team-hq/?try=<version>&check=1`. The Test Copy reads
   the real data but saves and sends nothing. `check=1` runs Run Check: every page and every tile size, looking
   for errors, empty pages, broken values and anything wider than the screen. It must say **Check Passed**.
6. **Publish:** Actions › Publish a Version › Run workflow, with the version. It runs the checks again and refuses
   to publish the newest version unless `src/` builds it exactly, then makes it live. Browsers pick it up within
   about ten minutes.
7. **Roll back:** run Publish a Version with the earlier version. Every version ever built is kept in `releases/`.

## Checks

`tools/check.mjs`, run by `.github/workflows/checks.yml` on every change and by Publish a Version before anything
goes live:

- the version's script parses and says inside which version it is;
- no keys or tokens in anything published;
- `index.html` still sets up the Test Copy, so a Test Copy can never save for real;
- the live page and `upgrades.js` are the same version;
- every source file parses on its own, and `src/` builds the newest version exactly;
- `CHANGELOG.md` is here.

`tools/back.test.mjs` (also in Team HQ Checks) is the first browser test on made-up records that runs on GitHub:
the browser's Back button (see below). `tools/mymismo.test.mjs` (also in Team HQ Checks, CN-062) opens the newest version the same way with MyMISMO's staff routes answering 200 with made-up reports and trivia, and checks Team HQ leaves them alone: it never calls them, there is no MyMISMO menu item, My Dashboard and On Your Plate say nothing about attendee reports, an old `?page=reports` link opens My Dashboard, and the MyMISMO tile is still in + Add a Tile: `node tools/mymismo.test.mjs` after the same `npm i`. Run Check in the Test Copy is the browser check on every page and tile. `tools/ratelimit.test.mjs` (also in Team HQ Checks, CN-117) opens the newest version the same way with a pretend clock and checks the read timings, that a hidden tab reads nothing and catches up once, and that a save answered with a forced 429 is kept, nothing is asked of the relay for 5 minutes, and the save goes out by itself after: `node tools/ratelimit.test.mjs` after the same `npm i`. `tools/health.test.mjs` (also in Team HQ Checks, CN-120) opens the newest version the same way, as Kelly and as Jonna, with their email flow last run 3 hours ago, and checks nothing about it pops up, System Health lists it as a Problem with since when and what fixes it, and the System Health dot shows only for Jonna: `node tools/health.test.mjs` after the same `npm i`. `tools/a11y.test.mjs` (also in Team HQ Checks, CN-225, Dec 6, 2026) opens the newest version the same way, in the light look and the dark look, and scans every page in the left menu, Help and the New Task panel with axe-core (WCAG 2.1 A and AA: labels and names, colour contrast, keyboard use) and fails on any problem: `npm i --no-save --no-package-lock playwright-core@1.63.0 axe-core@4.10.3 && node tools/a11y.test.mjs`. A new page in the left menu is scanned with no change to the test; a new panel or pop-up should be added to it. Things it made us fix: dashboard tiles are `role="group"` (they hold their own buttons; Enter or Space still opens them), the Calendar's scroll area takes keyboard focus, formatted Notes boxes take their field's name, weekend and holiday day numbers on Today and the Team Meeting step tags are dark enough, and links (`a` with no class, the Today callout's `.lk`) use the lighter blue in the dark look (`src/design.js`).

**Tests never depend on the date (CN-268, Dec 6, 2026).** Every test imports `tools/test-clock.mjs` first and calls
`clockOn(page)` on each page it opens. Without `TEST_NOW` nothing changes; with `TEST_NOW=<ISO time>` the test's own Node
clock and every page run as if it were that moment. A test that drives the clock itself uses `clockOn(page, {always: true})`
instead of `page.clock.install()`. Build sample dates from `Date.now()` or fixed dates, never from "this month".
`node tools/date-proof.mjs` (after the same `npm i`) runs every test at the last day of this month, the last day of next
month and Dec 31, at 11:30 PM; run it after changing a test or anything that reads today's date (it isn't in every
change's checks, since it runs each test up to three more times). Its first run found two real problems, both now fixed:
holiday names on the Calendar and Find a Time (light look `--warn` is `#936612` in `src/design.js`) and today's day
number on a holiday on Today (`src/today.js`).

## Storage Watch (CN-268, Dec 6, 2026)

No saved file may reach the save relay's 1 MB limit by surprise. System Health's Storage line (`chkStorage` in
`src/guard.js`) measures each Team HQ file a page has open in bytes; over 70% of 1 MB (716,800 bytes) is a Problem
naming the file and its size (60% is a Warning). The Daily Health Check (`team-hq-data` `tools/health.mjs`) checks every
file under `data/` the same way whether anyone has it open, adds a red `storage-<file>` problem to
`data/health-report.json` and fails its run after saving the report, so the Failure Watcher picks it up. Never a banner,
an email or an issue. On Dec 6, 2026 `data/systemsmap.json` was 742,965 bytes, over the line; see the next section.
Team HQ's own logs don't only grow: `history.json` (90 days) and `trash.json` (30 days) are rebuilt from the save history
each hour, so nothing is lost when old entries leave them. The feeds that do grow are written by Jonna's flows
(`eventmail.json` 83 KB, `expinbox.json` 12 KB on Dec 6, 2026) and are far from the line; the storage watch will say
when one needs rolling into a file per month.

## One Writer per Shared File (CN-294, Dec 6, 2026)

`data/systemsmap.json` was saved by many writers and two saves at once turned one away. The parts other jobs write now
have their own files in `team-hq-data`, each `{"docs":{"current":{"<part>":[...], "at":"<ISO time>", "by":"<writer>"}}}`:

| File (collection) | Part | Writer |
| --- | --- | --- |
| `data/csnotices.json` (`csnotices`) | `notices` | mismo-connections' Change Notices job |
| `data/csfailures.json` (`csfailures`) | `failures` (newest 100) | the Failure Watcher's Log and Email step |
| `data/cstodos.json` (`cstodos`) | `todos` (To Rock Solid) | the Safety Worker; Jonna's own tick in Team HQ also lands here |

- Each was made on Dec 6, 2026 as a starting copy with `"seed": true`. `src/systems.js` (`PARTS`, `startParts`,
  `useParts`, `partLive`) listens to all three and uses a file once it has its part and no `seed`; until then it uses the
  same part in `systemsmap.json`. So nothing changes on screen until a writer moves, and nothing reads a missing part.
- Jonna's Claude moves the mismo-connections jobs: on its first save a writer starts from `systemsmap.json`'s part (not the
  starting copy), saves its own file without `seed`, and keeps writing the part into `systemsmap.json` too until
  Dec 20, 2026. On Dec 6, 2026 all three files were live (written by their writers, no `seed`) and `systemsmap.json`
  carried none of the three parts: 322,897 bytes, well under the 716,800-byte line (was 724,862, CN-330).
- Team HQ's own saves leave out of `systemsmap.json` any part whose own file is live (saved by its writer, no `seed`),
  from the moment it is (CN-330, Dec 6, 2026; until then they waited for Dec 20). A part whose file is missing or still
  the starting copy is still carried in `systemsmap.json`, and read from there. Jonna's tick on To Rock Solid goes into `cstodos.json` as well once
  that file is live.
- Connected Systems (resources.mismo.org/connected-systems/) loads this `src/systems.js` with its stand-in `__S`; the extra
  listeners must keep working there (whatever its `onSnapshot` returns for these collections, the part it holds is the
  same).

## Personal Data (CN-225, Dec 6, 2026)

`DATA-INVENTORY.md` lists what personal data Team HQ holds, in which files, what counts as activity here, how long it
is kept today, and how many people MISMO's data rule (GitMISMO/mismo-connections `DATA-RETENTION.md`) would clear now
(a count, never names: this repository is public). Nothing clears anything yet; a clean-up job comes only after Jonna
has seen the first list. When a change adds a new kind of personal data or a new file that holds some, update it in
the same change.

## The Browser's Back Button (CN-033, Nov 25, 2026)

Back and Forward come from MISMO's shared `/assets/back.js` (owned by Forms and shared pages), loaded in
`index.html`'s `<head>` right after `session.js`. **Never copy back.js into this repository and never add a
`history.pushState` or change the address for Back**; Team HQ's own phone-Back code in `next.js` was removed for it.
Team HQ's part is in `src/next.js` (search `CN-033`):

- **Pages:** `MismoBack.pages({current: pageNow, go: pageGo})`. A page is one of ours (`ui.view`: `day`, `inbox`,
  `p:<project>`, `u:<person>` …) or a classic one (`c:` + its `data-hq` menu button, or `c:help`). Only what a person
  does makes a step. Our menu buttons also carry `data-back-page` and `aria-current`; Help carries
  `data-back-page="help"`.
- **Layers:** everything open on top (`#panel`, `#sheet`, the Team Projects and Industry Events panels, dialogs,
  menus, the phone's left menu; the list is `LAYERS`) counts, newest on top, as eight "at least this many open"
  layers, so Back closes one at a time the way its own × or Cancel does (unsaved-changes questions included). A new
  panel or pop-up needs nothing more if it has `role="dialog"` and a × or Cancel button; otherwise add its class to
  `LAYERS` (and to `closeLayer` if it closes another way).
- **Check:** `tools/back.test.mjs` (in Team HQ Checks) opens the newest version as a Test Copy in headless Chrome
  with made-up records and the live back.js (`MISMO_BACK=<file>` tries a local copy): two menu pages and Back,
  Forward, Inbox and My Tasks, a record's panel closed by Back, a panel closed with its × then Back, Help, a
  project's panel, and no page errors. Run it with `npm i --no-save playwright-core@1.63.0 && node tools/back.test.mjs`.

## Masthead (CN-053, Nov 26, 2026)

The top bar (`.hqtop` in `index.html`) matches Certification Management's (resources.mismo.org/cms/) to the pixel, as the
brand standard says: `--hq-h:68px`, padding 13px 22px; `.logoplate` 9px 13px, 5px corners, box-shadow
`0 1px 0 rgba(80,164,219,.35)`, logo 24px tall; `.mastrule` 1px × 42px in rgba(80,164,219,.4) with 14px either side;
`.hqname` 16px, weight 500, #94c8e9. Everything that sits under the bar (the left menu, `#panel`, the Team Projects
panel, the new-shell pages, the hover pane in `hqx.js`, the System Health bar in `guard.js`) reads `var(--hq-h)`, never a
number, so a height change is one line. Phones keep their own smaller logo (`src/mobile.js`), and a phone turned
sideways keeps its 44px bar. The older December hat (`.santa`, `#mismo-hat`, `data-season`, the `season()` script) was
removed; the shared `/assets/holiday.js`, loaded by session.js, puts the hat on in December.

## Browser Tab Icon (CN-030, Nov 25, 2026)

Every page here (`index.html`, so the Test Copy too; `open.html`; `connected-systems/index.html`) has exactly one tab
icon line in its `<head>`, pointing at MISMO's shared copy:
`<link rel="icon" type="image/png" sizes="48x48" href="https://resources.mismo.org/assets/favicon-48x48.png">`.
Never copy the image into this repository or add another `rel="icon"` (by hand or by script); a new page gets the same
line. The home-screen icons (`*.webmanifest`, `apple-touch-icon`, the `hq-icon-*` and `expenses-icon-*` files) are
separate and stay as they are. The page safety list's `img-src` already allows `https:`.

## Page Safety List

`index.html` carries a Content-Security-Policy: code only from Team HQ's own address, fonts from Google Fonts, and
data only to its own address, the save relay and `api.resources.mismo.org` (the relay's planned mismo.org
address). The checks fail if it goes missing. Before changing it, copy `index.html` to a test page with the new
list, open it as a Test Copy (`?try=<version>`), run Run Check and watch for blocked requests, then change the
real page and delete the test page.

## Saving and Data

- Every save goes through the save relay and is one commit to `team-hq-data`, so everything has history.
- **GitHub's hourly limit (CN-014, CN-117, Nov 29, 2026).** Every app's reads and saves, and every GitHub job with a MISMOGH key,
  share the relay's one GitHub account and its 5,000 calls an hour (on Nov 23, 2026 it ran out and every app's saves failed).
  So Team HQ reads as little as it can. The door in `index.html` re-reads a file only while something on the page is
  listening to it: the busy ones (`HOT`) every 2 minutes (`POLL_MS`), every 3 after ten idle minutes (`IDLE_POLL_MS`), the
  rest every 15 (`COOL_POLL_MS`). Nothing is read while the tab is hidden; showing it again makes one catch-up read of
  anything not read in the last minute. Other timed reads: your settings (`profiles`, `hqx.js`) every 15 minutes and on
  coming back to the tab (once a minute at most); your mail every 5 minutes; Outlook actions (`act-done-<you>`) every 4,
  or 2 while one is waiting; calendars (`cal-<person>`) every 15; `outlook-done-<person>` every 3, only for people with
  blocks waiting for their flow; System Health's email flow check every 15; the expense@ inbox every 2 (read a second time
  only when this page changed it); other systems' tile pages at most every 20 minutes per tile, never from a hidden tab.
  A relay answer of 429, `RATE_LIMITED`, or a message with "rate limit exceeded" (the ask route, which has its own limit,
  aside) pauses every read and save from the page for 5 minutes, or until the reset time it gives (`resetAt`, `reset`,
  `retryAfter`, or the `Retry-After` / `x-ratelimit-reset` headers; 65 minutes at most). A save during the pause stays
  pending, on this computer too (`hq.unsaved`), with a quiet note that it will save shortly, and goes out when the pause
  ends (each tab up to 20 seconds apart); it is never taken back. System Health shows Saving as paused (amber).
  `__hqRelay.limited()` and `limitUntil()` tell other parts. **Don't add a timer that reads through the relay more often
  than this, or one that runs in a hidden tab.** Team HQ's own GitHub jobs (`team-hq-data`'s health, history and trash)
  use GitHub's own job key, not a MISMOGH key.
- Saves merge into the newest copy instead of overwriting a teammate's change. Settings are never saved before
  the saved copy has been read, and newer settings win. The calendar waits for the team list instead of saving an
  empty calendar.
- Collections in `team-hq-data` include the team's tasks, projects, plans and dates, plus `comments`,
  `templates`, `rules`, `syncs` and `syncitems`, `expinbox` (emailed receipts), `errors` (the team error log) and
  `systemsmap` (Connected Systems: `current` and `requests`; `current.notices` holds the Change Notices from
  GitMISMO/mismo-connections CHANGE-NOTICES.md, one row per system that has to act, brought in with each refresh; `current.failures` holds the Failure Watcher's log, newest 100, written straight into the
  record by GitMISMO/mismo-connections `tools/failures-to-teamhq.mjs` (CN-019); the page only reads it and `keepFeeds()`
  in `systems.js` carries the newest copy through every save, so a save or a refresh never drops it) and `events` (Industry Events, one record per event,
  graphics in Team HQ's file storage; they land under `receipts/`, since `events` isn't a storage folder).
- **Change History:** the `Team HQ Change History` job in `team-hq-data` (`tools/history.mjs`, every hour) reads each save and keeps 90 days of who changed what on tasks, Team Projects, key dates, plans, plan items and agenda items in `data/history.json`. Expenses, Sync Ups and notes are never read. Like Recently Deleted (`tools/trash.mjs`), it only writes its own file.
- Team HQ reads other systems' headline numbers for their dashboard tiles through the relay, and each system's
  own tiles are drawn Team HQ style.

## Expenses Rebuild (started Nov 21, 2026)

Expenses is drawn by the original page (`vExpenses` in `index.html`) with four add-ons on top (`expinbox.js`,
`mileage.js`, `exporg.js`, `expdone.js`). It is being rebuilt as one module, `src/expenses.js`, that replaces all
five. The new one goes live only after it does everything on this list, checked in the Test Copy against real trips:

- **Who sees what:** each person sees only their own expenses; Jonna and Vanessa see everyone's, grouped by person,
  then trip. On a phone, Jonna and Vanessa see only their own; everyone's stays on the desktop.
- **Phone app:** Expenses opens straight to its own page (Add to Home Screen works the same on iPhone and Android);
  the opening cover stays up until Expenses is ready; works offline and saves when the signal is back.
- **The editor:** Expense Name, Type (DataBasics categories), Date, Amount, Receipt Amount, Notes, the receipt
  photo or PDF, and the trip drop-down (works on iPhones). Mileage asks for miles driven and works out the amount at
  the IRS rate for the date (0.76 from Jul 1, 2026; 0.725 from Jan 1, 2026; 0.70 in 2025; 0.67 in 2024), writes
  the miles into the notes, and needs no receipt.
- **MBA travel policy** (`/topics/mba-travel-expense-policy` in Jonna's notes): breakfast $25, lunch $40, dinner $60,
  snacks $15, $140 a day for all meals; a receipt for anything $15 or more (mileage excepted). Flag, never block.
- **Archive (Nov 21, 2026):** a trip whose expenses are all entered leaves the Expenses list for the Archive (grouped by month, search, person and year filters, Report and Receipts per trip). Archived means entered; nothing is moved in the data. Desktop only since Nov 26, 2026: on a phone (isPhone(), including the Expenses phone app) there is no Archive button or "entered in DataBasics" link, and openArchive() and jump() do nothing for entered trips.
- **Trips:** an expense with no trip offers one-tap buttons for the person's open trips (closest dates first), then
  New Trip; a snapped or emailed receipt joins the person's trip with an expense within 3 days; Name This Trip for a
  group with no name; trips start folded; entered trips fold into one line per person; Jonna and Vanessa get the
  Jump To row and can fold each person.
- **Emailed receipts (expense@):** each email becomes a draft expense for the sender, filled in from a photo, a PDF
  or the email body (kept as a PDF); a re-sent email updates instead of duplicating; Jonna or Vanessa can pick whose
  it is; contractors' receipts go to their Service Orders expenses instead.
- **Sending a trip:** Done — Send to Vanessa on each trip (Jonathan's say Done — Send to Jonna; Jonna's say
  Finalize); Remind and Send For for Jonna and Vanessa; Take It Back; one reminder a week after a trip's last
  expense; expenses added later reopen the trip.
- **Ready to Enter:** Vanessa's list (Jonna's for her own and Jonathan's), oldest first; Entered and Submitted per
  trip marks all its sent expenses entered at once, with Undo; the owner is told when it's entered.
- **Downloads:** Export for DataBasics (CSV in the DataBasics template's columns) and Download the Receipts, each
  asking whose (one person or everyone), plus Report and Receipts beside each person's name; receipt files named
  "First - Name - YYYY-MM-DD - $amount".
- **Saving:** every save through the save relay, merged with anyone else's change; nothing is ever sent without the
  person pressing a button.

**Where it stands (Nov 21, 2026).** `src/expenses.js` is built and every item above was checked in the Test Copy against
the real trips (Jonna's, Vanessa's, Amy's and Perry's DC and Executive Women's Summit trips), seen as Jonna, Vanessa,
Amy and Jonathan, and on the phone layout; Run Check passed. Its rules (policy, mileage, trips, export columns, receipt
names) also have their own checks: `node tools/expenses-rules.test.mjs`. It went live the same day:

- **Trying it:** open the Test Copy with `&exp=new` added, e.g. `?try=<version>&check=1&exp=new`. The tab remembers it
  (`?exp=old` turns it off). Without `exp=new` everyone gets the original page and add-ons.
- **How it fits in:** add-ons can't reach `index.html`'s own functions, only what it hands out (`__put`, `__drop`,
  `__show`, `__att`, `__expApi`, `#panel`, `#sheet`, `#toast`). The original page clears the Expenses area before it
  draws, so that moment draws the new page instead and drops what the original adds. When the base page opens its own
  expense editor (its search, Claim Expenses on a trip), the new editor opens in its place. The four add-ons stand
  aside when it is on (one line at the top of each), and the opening cover waits for it in the Expenses app.
- **Changed on purpose:** mileage exports Receipt (Yes/No) as No (no receipt is needed); a mileage expense keeps its
  miles in `miles` as well as the notes line; Export for DataBasics and Download the Receipts leave out what's already
  entered unless "Include trips already entered" is ticked; the Report and Receipts beside a name do the same (all of
  that person's when nothing is waiting); a receipt taken with no signal waits on the device and uploads itself; only
  Jonna gets buttons on Jonna's own trips.
- **Live since Nov 21, 2026 (Jonna's OK):** `LIVE=true`; `?exp=old` turns it off for a tab and brings back the original page and add-ons. After it has run
  live for a while: delete `expinbox.js`, `mileage.js`, `exporg.js`, `expdone.js` and their lines in `build.py`; take
  the `exp=new` lines out of `bootscreen.js`; remove `vExpenses`, `expRow`, `editExp` and the receipt reading from
  `index.html` (by hand, checked); update the Expenses help in `tour.js` and add the CHANGELOG line.

## Waiting: Bookmarks Through the Sign-in Chip (Jonna, Nov 27, 2026)

Jonna has asked Perry to change the shared sign-in chip (`/assets/session.js`) so a bookmark can take someone straight
to a specific place in an app, through the sign-in. When Perry's change arrives (a Change Notice For Team HQ, or a new
`ResourcesSession` option), make the Expenses app use it: a bookmark to the Expenses app (`?app=expenses`) and to the
places inside it (a trip, Add by Hand, the policy card, and on the desktop the Archive) should open there after
sign-in, on the phone app and the desktop alike. Until then nothing changes here.

The relay side (saving the sign-in menu's bookmarks with each person's account on `/auth/prefs`) is in the Relay
Request 12 bundle, going to IT after Thursday, Dec 3, 2026 (CN-121).

## Asking Perry for Relay or AWS Work (CN-121, Nov 30, 2026)

Perry keeps one relay request pending at a time: Relay Request 12, one bundle in GitMISMO/initiative-hub
`_dev/aws/index.mjs`. Never start a new numbered relay request. When Team HQ needs something from the save relay or
MISMO's AWS account, add a row to the Connections Map's Requests for Perry table, and Perry adds it to the pending
bundle. Team HQ's Requests for Perry (Connected Systems, `systemsmap` / `requests` in team-hq-data) mirrors that
table: everything that was in Relay Request 12 or 13 shows as in the bundle, and the one open row is Relay Request 12.

## What Team HQ Connects To

The MISMO Connections Map (Jonna's Claude Doc) is the source of truth for every hand-off. Team HQ's part:

- **Each person's Outlook** (Power Automate, on each person's own license): calendar events every hour, flagged,
  important and unread mail every 15 minutes, and out-of-office replies.
- **Team HQ Actions flow:** Do It in Outlook (flag, mark read, file, delete) and Book It meetings, from each
  person's own Outlook. **Deletes always go to Deleted Items.** Never widen this flow's filter.
- **Done — Send to Vanessa:** marks a trip's expenses `done` and leaves Vanessa a nudge (`nudges`, kind `exp-ready`); when all are ticked entered, her nudge closes and the owner gets one (`exp-entered`). Week-old unsent trips get one `exp-remind`.
- **expense@mismo.org:** each emailed receipt becomes a draft expense within about a minute; contractors'
  receipts go to their Contractor HQ expenses while Jonna's or Vanessa's Team HQ is open.
- **Scheduler:** reads Team HQ's staff list; writes a task per request onto the organizer's board.
- **mismoevents@mismo.org → Industry Events (CN-025, Nov 25, 2026):** Team HQ's own Power Automate flow (Team HQ – Events Mailbox, on Jonna's license; a copy of the expense@ flow, never Member 360's) saves each email into `data/eventmail.json` (`docs[em-…]`: from, fromName, subject, text, preview, at, files[{path, name, type, size}] with files under `receipts/`). `events.js` scores each email against every event (scores(): name and host words weighted by rarity, the sender's or a linked website domain, start date, city) and files it onto the clear best (0.6 or more, next under 60% of it) as that event's `emails` (id, from, fromName, subject, at, text, files[{id:path, name, type, size}]) and marks it `filed`; others wait in Event Emails. Dates and links found are only offered. Nothing is ever sent from the mailbox.
- **Industry Events → MISMO Media:** the Ask MISMO Media button only opens MISMO Media's request form
  (`https://resources.mismo.org/forms/request/`) in a new tab; nothing is sent or posted.
- **Industry Events graphics → MISMO Media's Image Library (CN-011, Nov 23, 2026):** MISMO Media reads, with the
  signed-in person's own sign-in, `team-hq/data/events` (each event's id, name, start and `graphics`: id, name, label,
  use, type, size) and each graphic's file through `team-hq/file/<id>`, and keeps a SharePoint copy. It never writes
  to Team HQ. It accepts only file ids under `receipts/` or `attachments/` (event graphics land under `receipts/`).
  **Keep the graphics shape: add fields only, never rename. If event graphics ever move to another file folder, post
  a Change Notice for MISMO Media first.** The graphics only come in while someone who can read Team HQ has MISMO
  Media open (Perry, Amy, Kelly and Vanessa all use Team HQ, so any of them will do).
- **Industry Events → Member 360 copy (CN-375, Dec 7, 2026):** team-hq-data keeps `data/member-360/events.json`, a straight copy of `data/events.json` (same shape), rewritten by its job Member 360 events copy (`.github/workflows/member-360-events.yml`) on every push that changes `data/events.json`, daily at 10:41 UTC and on demand. Member 360 reads it with its own read-only relay key (only `data/member-360/`), so people with Member 360 but not Team HQ see Industry Events there. Nothing in the page changes; keep the events shape (add fields only) and put no other Team HQ data in that folder.
- **Member 360 → Industry Events panels (CN-024, Nov 24, 2026):** the Panels tab reads `member-360/data/peoplelist`
  (GET through the save relay with the signed-in person's own sign-in; reply `{data, sha}`; shape `{updated, writtenBy,
  fields, scope, titles, count, companies:[{k, n, cid, m, l, p:[[name, title, email]]}]}`), once per tab and again after
  30 minutes, only when someone looks a person up. Picking a person fills name, title, company, email and member
  (`m===1`), and keeps `k` (Member 360 record key) and `cid` (Aptify Company ID) on the panelist so it can be matched
  again. **In pieces (CN-213, Dec 5, 2026):** `peoplelist` is now also the index `{pieces:{ver, n, companies}, fields, scope,
  titles, count, updated, writtenBy, sig}`, and `peoplelist-0` … `peoplelist-(n-1)` each hold `{ver, i, n, companiesPacked}`
  (`companiesPacked` is the JSON text of that piece's companies, same shape; pieces numbered n or above may be empty and
  `unused`). `plPieces()` in `src/events.js` reads every piece with the same sign-in and uses them only if each has the
  index's `ver` and its own number `i`, and together they hold `pieces.companies` companies; otherwise it falls back to the
  index's own `companies` (the old single file, which Member 360 may now stop writing). **Read only: never write to it or use any Member 360 flow or key.** 401, 403 or 404 (no Member 360 access, or
  the list not written yet) quietly says Member 360 isn't available and the details are typed in. Member 360 adds
  fields, never renames; if `scope` shrinks to members and prospects, some people simply won't be found.
- **Planned, not built:** Member 360 reading the events' contacts (now with each contact's `role`) as prospects (on the Connections Map; Member 360's
  Claude builds its side, Team HQ never writes into it).
- **Contractor HQ** (formerly Service Orders): reads the staff list and contractor expense receipts.
- **Every system's tile:** headline numbers read from each system for its dashboard tile.
- **MyMISMO tile (CN-035, Nov 25, 2026):** MyMISMO (`/mymismo/`, GitMISMO/mymismo) is in `SYS` and `SYM` in `src/hqx.js`, so it
  shows in Add a Tile; it is never placed on anyone's dashboard by itself. `extract()` reads its Home figure boxes as they
  are (`.pass-figs`: the number in `<b>`, the label in `<span>`: Sessions, Speakers, Sponsors) and leaves out **Starred**,
  which is kept on each phone, not for the team (`PERPHONE`). If MyMISMO renames `.pass-figs` or its markup, it posts a
  Change Notice; Team HQ never reads `mymismo-data`.
- **MyMISMO's team area moved to MISMO Media (CN-061, CN-062, Nov 27, 2026):** Attendee Reports (CN-041) and MISMO Trivia
  (CN-043) were in Team HQ from Nov 25, 2026 under a MyMISMO menu item, with open reports on My Dashboard and On Your Plate.
  They now live in MISMO Media's MyMISMO area (with MyMISMO's numbers on its Results page), so Team HQ no longer calls
  `/mymismo/staff/reports` or `/mymismo/staff/trivia`: `src/reports.js`, `src/trivia.js`, the MyMISMO menu item and page,
  its tabs, the dashboard line and On Your Plate item, their help and their tests were taken out in version 20261127a
  (every earlier version is still in `releases/`). A saved or linked `mymismo`, `reports` or `trivia` page opens My
  Dashboard. Only the MyMISMO tile (above) stays. Don't add MyMISMO's team work back here; it belongs to MISMO Media.
- **Ask, Plan My Day and receipt reading** go through the relay's ask route; MISMO's API key stays in the relay.
- **Failure Watcher → Connected Systems (CN-019, Nov 23, 2026):** GitMISMO/mismo-connections' Failure Watcher (every 30
  minutes) writes its log into `team-hq-data` `data/systemsmap.json` as `docs.current.failures` (newest 100; each entry
  `at`, `failed`, `system`, `repo`, `workflow`, `url`, `times`, `outcome` = Resolved, Needs Jonna, Passed On or Fixed Itself,
  `cause`, `done`, `forJonna`, `link`). The Failures tab shows it (Needs Jonna first and counted in the figure boxes and the
  tab, then newest first). Since Dec 5, 2026 (CN-194) Needs You is counted once per job, not per row: `fOpenJobs()` in
  `src/systems.js` keys each row by `wf` (or `repo|workflow` when there is no `wf`) and leaves out a job with a newer Resolved
  row; `fCount` (home tile), the Failures big number and Need You box, and the Failures tab count all use it. Every row still shows. **Never drop, rename or overwrite `failures` when saving the page**; if the shape changes, the
  Failure Watcher posts a Change Notice. Since Dec 5, 2026 (CN-182) the watcher also reads every system's health report and
  Power Automate flows, makes routine fixes itself, emails Jonna a Needs You only when she has to approve or do something
  (she can reply yes), (the Morning Summary was turned off Dec 8, 2026); a Needs You whose issue is closed comes in as Resolved. The
  Failures intro in `failBand()` (`src/systems.js`) and its Help in `src/tour.js` say this; keep them in step.
- **Connected Systems, view only (CN-026, CN-027):** the page at /team-hq/connected-systems/ opens for anyone with
  the `connected-systems` tool (People & Access, given on its own, e.g. Rick Hill at MBA) or with Team HQ. Team HQ
  people read the same view-only file with the `team-hq` key, because `connected-systems` isn't in Team HQ's `also`
  yet (People & Access would take it from people who have it on its own; Initiative Hub is fixing that). Once it is,
  the `team-hq` fallback can stay; it changes nothing for anyone.
- **Connected Systems:** refreshed from the Connections Map when Jonna asks Team HQ's Claude to "refresh
  Connected Systems" (the team-hq-refresh-connected-systems skill).

## System Health

System Health (top bar) watches what Team HQ can see every 5 minutes while it is open: saving
through the relay, storage, the Outlook calendar and email flows, the Outlook actions flow, the expense@ flow and
the team error log, which gathers errors from everyone's screen. Its dot turns yellow or red, for Jonna only.

- **No pop-ups about background problems (CN-120, Nov 30, 2026).** Nothing appears across anyone's screen (no bar, toast,
  banner or alert) about something they didn't just do: a flow off, failing or late; a feed or another system's file not
  read; a GitHub job; the relay or GitHub's hourly limit; storage nearly full; a check that runs on its own. Those go on
  System Health only, as a Problem (`bad`) or Warning (`warn`) row in `src/guard.js` that says what's wrong and what fixes
  it; `stamp()` adds since when (kept on the computer in `hq:health-since`). The red `#hh-bar` that used to show the worst
  problem on every screen was removed. The coloured dot on the System Health button in the left menu shows only for
  `ADMINS` (Jonna); others see the plain button and can still open the page (Recently Deleted). Messages about the
  person's own action stay (their save is waiting or was put back, a file too big, offline), calm and never naming GitHub,
  the save relay, a key, a flow, a job or a feed: see `problem()` in `index.html`; the full reason goes to
  `status.lastWhy`, which System Health's Saving line shows. Jonna hears of failed GitHub jobs and Power Automate runs from
  the Failure Watcher. **Don't add a pop-up for a background problem; add a System Health row.**

- **Daily Health Check:** `team-hq-data/.github/workflows/health.yml` runs every weekday morning, even when nobody
  has Team HQ open: the email and calendar flows, saving, and errors in the last day. Since CN-180 (Dec 5, 2026) it runs
  every day (weekends too, so the report is never over the Failure Watcher's 36 hours) and writes
  `team-hq-data/data/health-report.json` in the format in GitMISMO/mismo-connections README "Failure Watcher":
  only what isn't fine (Problem = `red`, Warning = `amber`), each with a key that stays the same for the same problem
  (`email-flow-<person>`, `calendar-flow-<person>`, `calendar-empty-<person>`, `errors-last-day`, `saving`), a note that
  stays the same while the problem does, and `since` carried over from the last report. The Failure Watcher decides
  whether Jonna hears about it. **It no longer opens, comments on or closes GitHub issues for Jonna, and nothing in Team
  HQ emails her about its own health; don't add that back.** The report commit doesn't count as a save in its Saving check.
  A calendar flow is judged by its last hourly run (CN-054, Nov 27, 2026): its newest commit "Outlook availability
  for <Name>" in `team-hq-data`, since `cal-<person>.json` only changes when that calendar does. The file's own last
  change is used only for someone with no such commit. Over 26 hours since the last run is a problem.
- **Recently Deleted:** `team-hq-data/.github/workflows/trash.yml` runs every hour and, from the save history,
  keeps a 30-day copy of anything deleted (`data/trash.json`). System Health lists it with Restore; Jonna sees
  everyone's, everyone else sees their own.
- **Newer version notice:** Publish a Version writes `version.json`. An open tab checks it every 10 minutes; if a
  newer version is live it says so, and a background tab refreshes itself when you come back to it once nothing is
  waiting to save.

## Jonna's Rules

- Plain, everyday words; MISMO brand; Chicago title case for titles, headings and labels.
- No pill-shaped buttons or tags (small square-ish corners; circles are fine). No big empty spaces.
- No mention of Claude or AI anywhere a person can see.
- Never place a tile on anyone's dashboard by itself, and never move Jonna's saved layout.
- Never put Connected Systems content in this code; it lives in the private record.
- Outlook deletes go to Deleted Items, never a hard delete.
- Don't change another system's page or code. If another system needs something, say which system's Claude must
  make the change, and update the Connections Map.
- Going live, sending to a list or posting publicly needs Jonna's OK.
- Never type a password or sign in for anyone.


## Connected Systems app (Nov 24, 2026)

resources.mismo.org/connected-systems/ (GitMISMO.github.io connected-systems/) loads this repository's `src/systems.js` directly to draw a view-only Connected Systems for people without Team HQ. It sets a stand-in `window.__S` = {me: '', db: {collection: () => ({onSnapshot, doc: () => ({set: rejects})})}} and reads the record from its own storage (GitMISMO/connected-systems-data, copied from data/systemsmap.json every 10 minutes by mismo-connections' Connected Systems Copy). Keep `src/systems.js` working with only that: no other Team HQ globals required, `page()`, `onChange()` and the `.cs-nav button[data-tab]` tabs kept. /team-hq/connected-systems/ only forwards there.
- **Expense Policy card (Nov 26, 2026):** a round "i" beside the Expenses heading opens openPolicy() (the same card as Contractor HQ's), built from MEAL_CAP, DAY_CAP and RCPT_AT plus AIR_OK (airfare over $800 needs approval from the Director of Programs & Operations). It replaced the x2-rules policy note at the bottom of the page.

## Change Notices and Relay Requests pages (Dec 5, 2026)

- **Change Notices** (`noticeBand` in src/systems.js) was reworked for Jonna: three counts that filter (Needs You, In
  Progress, Done), a Find box and one system dropdown, then one card per notice: from → for, the gist (first sentence,
  `cnGist`), "What you need to do" for Needs Jonna rows (the status after "Needs Jonna:"), and Details with the full text.
  Web links in notice text are clickable (`cnText`). The parser in mismo-connections tools/notices-to-teamhq.mjs now
  treats `\|` inside a cell as text (CN-137 had spilled half a data shape into the For column).
- **Relay Requests** (CN-181, `relayBand`): reads team-hq-data data/relay-requests/history.json and the Word documents
  as bytes, through `S.readBytes` (the Connected Systems app) or `__hqRelay.readBytes('team-hq', path)` (Team HQ, added
  to index.html). Newest first, 10 a page, a right-hand drawer per request with Download the Word Document. The
  Connected Systems Copy job brings data/relay-requests/ over to connected-systems-data.
- **Relay and AWS Requests (Jonna)** replaces Requests for Perry (CN-181); its open count sits on Jonna's (You) tile.

## To Rock Solid items (CN-191, Dec 5, 2026)

- Each item in `systemsmap` `current.todos[].items` is `{id, t, d, who, kind, src, done}` (plus `at`, `by`, `doneNote`
  when checked off). Jonna checks items off here (`at` a time, `by` her id). The only other thing that ticks them is
  mismo-connections' **Safety Worker** (CN-207, Dec 5, 2026; `.github/workflows/safety-worker.yml`, every night at 2:41 AM
  Denver): when its notice for an item is Done it writes `done: true`, `doneAt` (a YYYY-MM-DD day), `doneBy: "Safety Worker"`
  and `doneNote`. `doneDay()` in `src/systems.js` reads either `at` or `doneAt` (a day is read as midday), the item shows
  `by`/`doneBy` and `doneNote`, Done So Far lists it as from the Safety Worker, and unticking clears all of them. A notice
  or a Claude adds and rewords items, never ticks them. Each night the Safety Worker also posts, for each of Jonna's
  automatic systems with nothing still open from it, one approved notice with up to two of its open items Claude can do.
  MISMO Money is included (CN-210): its items are done by pull request under financials-data BUILDING.md and go live
  only when its check passes. Never the website, and never items for Jonna, Perry or MBA IT.
- The Safety Worker is on the map (CN-207): an Engine room box `worker` (owner Jonna, `serves` Jonna's apps), lines
  `worker → notices` (tonight's To Rock Solid notices) and `worker → team` (items ticked off), and a Daily line in What
  Runs on Its Own. `team-hq-data` `tools/systems-order.mjs` (`KEEP`, hourly at 33 past) puts any of these back if a
  Connections Map refresh drops them, and adds nothing when the map brings its own (matched by name).
  `tools/automation-runs.mjs` `JOBS` ties the line to `mismo-connections/safety-worker.yml`.
- The Safety Nets grid (`SAFE` and `safeK` in `src/systems.js`) finds an item's square from its wording ("how-it-works
  guide", "automatic tests", "automatic publishing", "change log"). When an item is reworded so it no longer says
  that, give it `net` (`guide`, `tests`, `pub` or `log`) so it stays in its square; without it the square would show
  as in place. CN-191 did this for signin-1, sched-1, iif-1 and iif-2.
- CN-191 (the Rock Solid audit, Dec 5, 2026) added 80 items from `team-hq-data` `tools/cn191.mjs`: page safety lists,
  publish only after checks pass, accessibility scans and page errors to the health report for every app, relay,
  Failure Watcher and GitHub items, and Speed items for Summit HQ, CMS and MyMISMO. New kinds: `Speed`.

## Order of Importance and Owners (CN-198, CN-195, Dec 5, 2026)

- Jonna, Dec 5, 2026: within each area the systems go from most to least important. Membership and Money: MISMO Money,
  Member 360, IIF Planning HQ, MBA Accounting Desk, Membership Desk. Certifications: CMS & Assessors. Standards:
  Initiative Hub, MMS, Meeting Trackers, Business Glossary, Leadership HQ, MISMO Link. Summits and Sponsorship:
  Sponsorship Portal, Prospectus, Summit HQ. Marketing: as it was. Team and Operations: Team HQ, Contractor HQ,
  Scheduler, Huddle, Connected Systems.
- It is all in the record, not in this code: the order of `current.systems`, `current.appGroups[].ids` (every list and
  filter grouped by area reads this through `appRank()` in `src/systems.js`), and each box's `x`/`y` (each area's boxes
  take that area's own spots, top to bottom then left to right, so the block keeps its size and the map its look).
- `team-hq-data` `tools/systems-order.mjs` (its Connected Systems Order job, every hour at 33 past, 20 minutes after the
  Connected Systems refresh) puts all three back in this order if a refresh brings the Connections Map's row order, and
  gives every box `owner` (Jonna, Perry or MBA) from mismo-connections SYSTEMS.md's Owner column (outside services get
  none). Connected Systems' Systems section reads `systems[].owner`. To change the order, change `ORDER` there; a new
  system not in it keeps its place after the listed ones.

## When Each Job Last Ran (CN-201, Dec 5, 2026)

- Connected Systems' What Runs on Its Own reads `lastRun` (ISO date and time) and `ok` (false when that run failed) on
  each item in `current.automations[].items`, and falls back to the Failure Watcher's log where they're missing.
- `team-hq-data` `tools/automation-runs.mjs`, in the same Connected Systems Order job (every hour at 33 past), reads the
  newest finished run (success, failure or timeout; cancelled and skipped runs don't count) of each item's GitHub job
  with NOTICES_TOKEN (read only) and writes only those two fields. NOTICES_TOKEN isn't a secret in `team-hq-data` yet
  (Dec 5, 2026), so for now it reads with the job's own key: public repositories' jobs and `team-hq-data`'s own (10 of the
  38 items it ties to a GitHub job); adding NOTICES_TOKEN there fills in the rest at the next run. `JOBS` there ties each item's name to
  `repository/workflow file`; an item with no GitHub job (Power Automate flows, jobs that run inside a page while it's
  open, Coming Next) gets none. When a job is renamed or a new one is added to What Runs on Its Own, change `JOBS`.

## Failure Log Reminders (CN-369, Dec 7, 2026)

A Failure Log row with `kind: "reminder"` (a health problem with notify "needs-you", CN-368, e.g. MISMO Money's monthly
Snapdocs invoice) is not a failed job. `src/systems.js` (`fRem`, `fOpenRems`) shows the newest reminder row of each job
(`wf`) as an amber **Reminder** card ("Since <failed>", cause as "Reminder:", forJonna as the steps) at the top of
Needs You on the Failures tab, until a newer Resolved row for the same `wf` is logged; older ones are in Everything Else
with a Reminder tag. Reminders are left out of `fOpenJobs`/`fCount`, so the tab count, the hero "failed jobs need you"
box and the Need you tile never include them. `fTxt` drops `**` and backtick marks from failure text. Team HQ's own
System Health has no Failure Log line, so nothing there changes. The Connected Systems app loads this same file.
