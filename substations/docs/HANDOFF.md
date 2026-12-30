# Handoff: energy audit portal for many substations

Written 30-Dec-2026 for a new Claude session. Read this first, then `DESIGN.md`.

## Start the new session with this
> Work in the repo `merastoragedata/Personal`, folder `substations/` only. Read `substations/docs/HANDOFF.md` and `substations/docs/DESIGN.md`. Ask me the open questions in DESIGN.md section 11, then plan step 1. Do not build before I approve the design.

## Where things stand
| | |
|---|---|
| Done | A copy of the Karjat portal in `substations/`, cut off from Karjat's database and running on made-up data; the design |
| Not done | Every new feature: stored layout, upload, new substations, access, line losses, divisions |
| Site | https://merastoragedata.github.io/Personal/substations/ |
| Karjat portal | Separate repo `merastoragedata/energy-audit`, looked after in its own session. **Do not change it from here.** It is discontinued only after this portal is final; **both must work until then** (DESIGN.md section 12) |

## What the owner asked for
1. Downloads page renamed **Download and Upload**, with a section for older data: download an empty Excel made for that substation's bays, fill it, upload it, stored in the database.
2. The portal usable by other substations, with the admin controlling every page, report and download each user sees.
3. Admin creates a substation: voltage levels, bays per level, bus arrangement (one and a half breaker, two main and one transfer, two main, one main and one transfer, single bus and others), sectionaliser yes or no **per bus**, number of ICTs and PTRs asked separately, station meter import and export.
4. For each bay: included in losses or not. TBC, coupler and tie bays normally not, but their average load can be shown.
5. Bay on TBC: where both meters measure, use one and check with the other; where the own CT is bypassed, use TBC.
6. Multiplying factor for each meter, to convert to MWh. Parallel equipment recorded, to compare readings.
7. Users register themselves: one editor and one viewer for each substation. Password reset by a secret code taken at registration; the admin resets it if the code is forgotten, and the user can then set a new code.
8. **Users stay shared with EPM, and the admin ticks which portals each user may open.**
9. Separate page for connecting lines: MUs at both ends and line loss. Far-end readings can be typed, daily or monthly, past or present, all optional. When the other substation's data arrives, offer to accept it. Only MUs of the far substation are visible. T-off lines supported.
10. Each line has a responsible division. If that division is not registered, show the loss to the available substation and name the division.
11. Divisions with an in-charge who sees all substations and lines under them, connecting lines to other divisions, and other divisions or substations the admin allows.

12. When this portal is final, Karjat moves into it and the Karjat-only portal is discontinued. **Until then both portals must function.**

## Rules from the owner
- The repo is **public**. Never commit real readings, meter serial numbers, email addresses, passwords, PINs, keys, Google Sheet, form or Drive IDs, or an Apps Script `/exec` link. A Supabase *publishable* key may be in `config.js`.
- **Never change a reading automatically.** The user must choose.
- `Personal` also holds the live family health tracker at its root. **Do not touch anything outside `substations/`**, and do not touch the Supabase schema `health`.
- Few progress updates, no screenshots midway, one short report at the end, in plain words.
- Look: light theme by default, dark optional; text at least 15 px; works on phones first; short bay names on phones; UI UX Pro Max skill for design work; accent colour only for the main action.
- No loss % graphs on report cards. Loss limit 1.5 %. Dates as 20-Dec-2026.
- MW and MVAr are taken as one value, the MVA. Amp, kV, MW and MVAr must agree within 5 %.
- No pull request unless asked. Deploying means pushing to `main` (GitHub Pages).

## How the code works
Plain JavaScript modules, no build step. Open with any web server from the repo root.

| File in `assets/js/` | What it does |
|---|---|
| `channels.js` | **Karjat's fixed list:** bays, meter columns, the three balances, ICTs, loading elements. This becomes the stored layout |
| `engine.js` | Losses, checks, estimates. Pure functions: tests can run it without a browser |
| `api.js` | Data access: demo data in the browser, and the old Karjat calls to be replaced |
| `config.js` | Database address, **left empty on purpose** |
| `demo.js` | Made-up readings |
| `state.js` | Loads data, holds the signed-in user and roles |
| `entry.js` | Reading entry with checks while typing |
| `app.js` | Shell, page routing, trial start page, home |
| `report.js`, `xlpages.js`, `pdf.js` | Monthly audit, Excel and PDF. `report.js` can also read an .xlsx (unzips in the browser), useful for uploads |
| `download.js` | Downloads page |
| `card.js`, `rhub.js`, `flowdoc.js`, `flowdata.js`, `sld.js` | Report cards, reports hub, energy flow |
| `maxload.js`, `maxreg.js` | Maximum loading and its electrical checks |
| `intr.js`, `timing.js`, `station.js`, `settle.js` | Interruptions, reading time, station supply, settlement plan |
| `sheetreq.js` | Google Sheet approvals: Karjat only. Keep or remove after question 4 in DESIGN.md section 11 |

`docs/AUDIT-LOGIC.md` explains every calculation and check. The parts on Google Sheet, Apps Script and sync are Karjat only.

**Files most tied to Karjat's bays:** `channels.js`, `card.js`, `maxload.js`, `download.js`, `sld.js`, `demo.js`, `rhub.js`, `entry.js`, `app.js`, `report.js`. The report template `assets/report/template.xlsx` and `layout.json` also have Karjat's columns.

## Points to be careful about
- **Password fingerprint is weak.** The one shared with EPM (`epmHash` in `api.js`) is a short 32-bit number, so different passwords can match. Before other substations join, plan a move to proper hashing on the server, together with EPM. Do not store the secret code this way.
- **The database project is shared** by EPM, the Karjat portal and the health tracker. A change to the shared users or sign-in must be tested with all that use it first.
- **Approving a user today lets them into EPM as well.** The portal tick works there only after EPM checks it.
- **Same web address as the Karjat portal and the health tracker,** so browser storage is shared. Keep the `ssa.` prefix.
- **TBC used by two bays in one day,** or also working as bus coupler, cannot be split without readings at the start and end of the transfer.
- **Bus arrangement does not change the loss formula.** It decides bays, diagram and checks.
- **Line loss** needs every end. Do not show a loss with a missing end.
- The tests used for the Karjat portal used real readings and are not in any repo. New tests must use made-up data.
