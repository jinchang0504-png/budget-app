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
- Not yet tested: Code.gs against a real Sheet (syntax only), and the real iPhone/Tab.
- Next:
  1. Create the public GitHub repo and enable Pages. Confirm with the user first.
  2. Walk the user through the Sheet + Apps Script deploy and generate a TOKEN.
  3. Enter the URL and token on each device; install to the home screen.
  4. Test on the iPhone and the Tab, including whether dictation writes numbers as digits.
