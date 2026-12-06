# Team HQ: Data Inventory

What personal data Team HQ holds, where, and what MISMO's data rule
(GitMISMO/mismo-connections `DATA-RETENTION.md`: 5 years without activity; 2 years for email-only contacts) would
clear today. Written Dec 6, 2026 (CN-225, To Rock Solid item team-inventory). Writing it changed no data and cleared
nothing. Counts only, no names: this repository is public.

Team HQ's code (this repository) holds no personal data. Everything is in two private repositories, read and saved
only through the save relay: `GitMISMO/team-hq-data` (relay key `team-hq`) and `GitMISMO/team-hq-private-data`
(relay key `team-hq-private`).

## What It Holds

| Whose | What | Where (`team-hq-data` unless said) | How long it keeps it today |
| --- | --- | --- | --- |
| Staff (7 people) | Name, work email, role, manager, start date, birthday (month and day), working hours, where they are today | `data/people.json` | While they are on the team; no clearing |
| Staff | Sign-in email and their own layout | `data/profiles.json` | No clearing |
| Staff | Outlook calendar busy times and titles (429 entries across 7 people) | `data/cal-<person>.json` | Replaced by each hourly Outlook run; only the weeks around today |
| Staff and the people who wrote to them | Flagged, important and unread mail: sender and recipient names and addresses, subject (43 outside addresses) | `data/mail-jonna.json`, `data/mail-vanessa.json` | Replaced every 15 minutes with what is in Outlook now; gone here once it leaves that view in Outlook |
| Staff | Tasks, projects, plans, plan items, key dates, agenda, Sync Ups, notes, nudges, asks, comments | `data/tasks.json`, `rocks.json`, `plans.json`, `planitems.json`, `dates.json`, `agenda.json`, `syncs.json`, `syncitems.json`, `myitems.json`, `notes.json`, `nudges.json`, `asks.json`, `comments.json` | No clearing; Recently Deleted keeps a deleted item 30 days |
| Staff | Who changed what | `data/history.json` | 90 days |
| Staff | Anything deleted | `data/trash.json` | 30 days |
| Staff | Screen errors (who, device, page) | `data/errors.json` | No clearing |
| Staff | Private notes on someone's plan | `team-hq-private-data` `data/plannotes.json` (empty today); `data/vault.json` (one encrypted record) | No clearing |
| Outside contacts at industry events (4 people) | Name, title, company, email, phone (2 have one), role, notes | `data/events.json` (`contacts`; `panels` people, none today) | No clearing |
| People who email mismoevents@mismo.org (2 outside senders) | Name, address, the email and its files | `data/eventmail.json`, files under `receipts/` | No clearing |
| People who email expense@mismo.org (3 outside senders) and staff | Name, address, the email and its receipt | `data/expinbox.json`, files under `receipts/` | No clearing |
| Staff | Expenses and receipts | `data/expenses.json`, `receipts/`, `attachments/` | No clearing (a money record) |
| Contractors | Service orders: company, signer, dates, rates (71 records, 12 companies); service order reviews (requester's name and email) | `data/sopast.json`, `data/soreviews.json`, `data/sotemplates.json` | No clearing (signed agreements) |

## What Counts as Activity Here

- **Staff:** being on the team (`people.json`). Anything they save in Team HQ is also activity.
- **Outside event contacts:** being added or updated on an event, or an event they are on taking place (its start
  date), whichever is later.
- **Email senders (mismoevents@, expense@, Outlook mail):** the date of their newest email.
- **Contractors:** a service order or review that names them.

## What the Rule Would Clear Now

**0 people.** As of Dec 6, 2026:

- **5 years without activity:** 0. The oldest activity Team HQ holds outside signed agreements is a June 2025
  email; every event contact is on an event from Dec 2026 to Nov 2027. Staff are all current.
- **2 years for email-only contacts:** 0. Team HQ holds no email-list sign-ups. Its email senders all wrote within
  the last 2 years (the oldest June 2025), and the Outlook copies follow Outlook.
- **Not covered by the rule:** expenses and receipts (money records) and service orders (signed agreements, the
  oldest from Oct 2020) are kept as Accounting's and the legal rules require. Outlook itself is MBA's to clear.

## Good to Know

- GitHub keeps every earlier version of these files, so clearing a name from today's files leaves it in the history
  until that is trimmed (a separate step, with Jonna's OK).
- No clean-up job runs yet. One comes only after Jonna has seen the first list, as `DATA-RETENTION.md` says.
- How the counts were made: read once from `team-hq-data` and `team-hq-private-data` on Dec 6, 2026, counting distinct
  email addresses (or names, where there is no address); nothing was changed.
