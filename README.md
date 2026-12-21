# Budget app (가계부)

## Goal
A personal budget app that the user uses on iPhone, Galaxy Tab S10 FE and PC, with the same data on every device.

## Done when
- The user can record an expense or income on the iPhone in a few taps.
- They can see this month's totals and category breakdown.
- The same data shows on the Galaxy Tab app.

## Deadline
None set. This is a winter project; see C:\Users\jinch\OneDrive\Desktop\Winter_Goals\README.md.

## Decisions (2026-12-21)
- Claude builds it; the user uses it and reports changes. This is not a learning-to-code project.
- Delivery: a web app (PWA).
  - iPhone: Safari → Add to Home Screen.
  - Galaxy Tab: Chrome → "Install app". Chrome builds a WebAPK, which installs like a native app. A standalone .apk file isn't needed; if the user later insists, use PWABuilder on the live URL.
- Hosting: GitHub Pages under the user's GitHub account `jinchang0504-png` (gh CLI is already logged in). It needs a public repo, so the code is public.
- Data: a Google Sheet, accessed through an Apps Script web app (doGet/doPost). This syncs across devices, and the user can read the data in Sheets.
- Security:
  - The Apps Script URL and a secret token are NOT in the repo.
  - Each device enters them once in a settings screen and stores them locally.
  - Apps Script rejects requests without the token.
- The user must do the Google steps themselves (Claude can't log in to Google):
  - create a Sheet
  - paste the Apps Script code
  - deploy as a web app ("Anyone" access, protected by the token)
  - Claude gives step-by-step instructions for each.
- Features, v1:
  - Quick entry: amount, expense or income, category, optional memo; the date defaults to today.
  - Monthly summary: income, expense, balance, and a category donut chart.
  - Currency: HKD only.
- Not in v1: budget limits and alerts, a KRW second currency. Add them if the user asks.

## Decisions added in the planning chat (2026-12-21)
Full approved plan: `C:\Users\jinch\.claude\plans\wild-knitting-truffle.md`.
- Extra v1 features the user asked for: edit an entry, favorites (one tap to add a fixed expense), "vs last month" in the summary, search across all months.
- Quick text/voice entry: type or dictate "MTR 12" with the keyboard mic, and the form fills itself. Classification uses the user's past entries first, then a keyword table. It's free and uses no AI. The user turned down AI classification (Claude Haiku) for now; add it only if asked.
- Look: "Don't Starve Together" mood, hand-drawn borders. Parchment in light mode, campfire night in dark mode, following the device setting.
- API is POST-only (`action: list/add/update/delete/favAdd/favDelete`), so the token never sits in a URL.

## Status and next steps (2026-12-21)
- Built: index.html, sw.js, manifest.webmanifest, icons, Code.gs. The self-check passes (open `index.html?test`; the tab title shows TEST OK). Checked by screenshot in light and dark mode.
- Published (user approved): public repo https://github.com/jinchang0504-png/budget-app, live at https://jinchang0504-png.github.io/budget-app/. Commits use the GitHub noreply email (repo-local git config), so the real email stays out of the public history.
- To update the live app: commit and push to `main`. Pages redeploys by itself, and devices pick up the new version on the next launch after that.
- Google side done (2026-12-21), driven by Claude in the user's Aside browser. The user clicked the permission grant themselves.
  - Sheet "가계부" with an Apps Script project named "가계부 API", deployed as a web app (run as me, access: anyone).
  - The URL and token are deliberately not written here; they're in the 2026-12-21 chat and in Apps Script (Deploy > Manage deployments; Project Settings > Script properties).
  - Tested with real requests: a missing or wrong token gets `unauthorized`; add, update, list and delete work; Korean text round-trips; a negative amount is rejected; text starting with `=` is stored as text.
  - There are two active deployments both named "가계부 v1" (the approval dialog was opened twice). This is harmless; archive one later if it bothers anyone.
- Device setup (2026-12-21): the app accepts a one-time setup link (`#url=...&token=...`). Claude showed it as a QR code in chat, and the user says the iPhone and the Tab are set up. Claude verified the PC (Aside browser) connection.
- At that point the Sheet had 0 entries, so no real entry had gone through a phone yet.
- Next:
  1. Add one entry on the iPhone and check it shows on the Tab (the "Done when" test).
  2. Check whether iPhone dictation writes numbers as digits.
  3. After that, the user uses the app and reports changes.
