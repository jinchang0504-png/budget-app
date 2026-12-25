# 먼지장부 (budget app, character 김먼지)

## Goal
A personal budget app that the user uses on iPhone, Galaxy Tab S10 FE and PC, with the same data on every device.

## Done when
- The user can record an expense or income on the iPhone in a few taps.
- They can see this month's totals and category breakdown.
- The same data shows on the Galaxy Tab app.

## Deadline
None set. This is a personal winter project.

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
The approved plan was kept outside the repo.
- Extra v1 features the user asked for: edit an entry, favorites (one tap to add a fixed expense), "vs last month" in the summary, search across all months.
- Quick text/voice entry: type or dictate "MTR 12" with the keyboard mic, and the form fills itself. Classification uses the user's past entries first, then a keyword table. It's free and uses no AI. The user turned down AI classification (Claude Haiku) for now; add it only if asked.
- Look: "Don't Starve Together" mood, hand-drawn borders. Parchment in light mode, campfire night in dark mode, following the device setting.
- API is POST-only (`action: list/add/update/delete/favAdd/favDelete`), so the token never sits in a URL.

## Status and next steps (updated 2026-12-23)
- Current: v3.20.1 live as 먼지장부 (Octopus taps from an iPhone Shortcuts automation land in 확인 대기). Needs the Apps Script redeployed for the new `tap` action. Before that, v3.18.2 live as 먼지장부 (character 김먼지). The v3.18.1 release review (REVIEW-3.18.1.md, local only) found it ready as a personal app and not ready as a public product; its technical items P1, P2, P3, P5b and P6 are fixed in 3.18.2. Before that, v3.12.1 live and tag
- Two outside reviews (Opus 5.5, read-only): v3.8.3 scored 6.1/10, v3.9.1 scored 7.0/10. Their reports (REVIEW-3.8.3.md, REVIEW-3.9.1.md) and the decision list (ISSUES-personal.md) are kept locally, untracked, because they quote personal details.
- Decided not to do: offline edits and deletes (always on Wi-Fi), rotating the token (single user).
- Receipts (decided 2026-12-22): stay with Drive OCR + layout rules. Gemini was considered for layout-independent reading but is not offered in Hong Kong or Macau (no workaround); Cloud Vision (word positions) needs a billing account, so it is parked. Each receipt that reads wrong gets a rule and its OCR text in the self-check.
- Waiting: receipts (C2 / N9) — collect real receipts that read wrong, then fix from those. When automatic monthly entries start being used, also queue the skip and dismiss calls in the outbox (N8).
- Not verified on the real iPhone: English and hold-to-talk voice, sound volume during recording, background silence, tab-switch smoothness.

### Earlier status (2026-12-21)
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
- Later the Sheet had 1 entry (HK$12.5), so at least one real entry has been saved.

## v2 (2026-12-21)
The plan was kept outside the repo.
- What changed:
  - 입력 is voice-first: tap 🎙 and talk; the app sorts it into categories, and the user checks it and taps 기록하기. The manual form is behind "직접 입력".
  - The 불씨 character grows with spending against the monthly budget.
  - The tabs are 입력, 요약 and 세금 (an HK salaries tax 2026/27 calculator with MPF shown separately); settings sit behind the ⚙.
  - The monthly budget and per-category budgets are shared through the Sheet.
  - Favorites can record themselves each month.
  - Everything is centered.
  - Decided: no AI. Unknown words go to 기타; one tap teaches the app for next time.
- Apps Script was redeployed as version 3 of the same deployment, so the URL is unchanged. API checks passed (config, idempotent add, favUpdate, validation), and the data was untouched.
- The live site's self-check (`?test`) passes, and the PC browser loads real data from it.
- Voice: the user reports that the mic and classification "all work" (2026-12-21). The device and the path (in-app or keyboard mic) weren't stated.
- Word bank (2026-12-21): expanded for everyday Hong Kong spending; the user approved the list in chat. It lives in `KEYWORDS` in index.html.
  - Decisions: gym/PT/protein → 건강; sportswear → 쇼핑; books → 여가; courses/CFA → 기타; laundry/cleaning → 주거; tax paid → 기타.
  - Haircut words (이발, 머리 깎았어, 바버 …) → 쇼핑; church words (헌금, 십일조, 선교, 수련회, 셀모임, 교회, 예배 …) → the separate 헌금 category (🕊), added at the user's request. Code.gs `EXPENSE_CATS` includes 헌금; redeployed as version 4 of the same deployment.
  - Real words made only of numeral syllables go in `NOT_NUMBERS` (currently 이사).
- Calendar tab (2026-12-21, user's design choices): the tabs are 입력 · 달력 · 요약 · 세금. Each day cell shows that day's spending and gets darker the more was spent (square-root scale, so one rent day doesn't wash out the rest); a green dot marks income. Tapping a day shows that day's entries in a panel above the calendar; there's no popup, so tapping another day swaps it. The user changed this from a popup. Tap an entry to edit it, or use "＋ 이 날 기록". In the current month the panel starts on today. Weeks start on Sunday. The calendar shares the month with 요약.
- Runs without the PC: the app is on GitHub Pages and the data is in Google. The PC is only needed for changes.
- Next:
  1. The user sets the monthly budget in ⚙ (currently 0, so 불씨 asks for one).
  2. When a word lands in the wrong category, add it to `KEYWORDS`. Tapping the right chip once also teaches the app through history.
  3. The user keeps using the app and reports changes.

## v3 look: 복슬이 camp (built and deployed 2026-12-21)
- Character 복슬이 (dust bunny) is the user's own drawing. The body PNG is cut from it (`dust-body-face.png`, `dust-body-noface.png`; script `cut_dust.py` in the chat scratch folder). Arms, legs and the non-default faces are drawn in code to match. Keep it lumpy (never a clean circle) with ONE front tooth.
- Background: Alto's Adventure style layered silhouettes. The sky follows the real time of day (morning, day, evening, night).
- Foreground camp, Don't Starve feel, on one scale (1 m = 120 px; things further back shrink). Shelter by budget: glamping cabin, log cabin, tent, patched tent, cardboard box.
- 복슬이 acts on its own and the actions change the world: chops wood (the pile grows), feeds the fire (the fire burns down over time), grills food from the box (the box empties), sleeps in the shelter at night.
- Rich vs. poor follows the budget stages (갑부/여유/보통/빠듯/파산): the shelter, the food and wood it owns, the face, and the weather.
- Approved mockup: `final-mockup-camp.html` in the chat scratch folder (`AppData\Roaming\orca\chat-scratch\3ca288282b3588a891661a83012e664f`).
- Built into the 입력 tab (replaces 불씨). Code: the `Camp` module in `index.html`; body images in `dust/`. The service worker caches them.
- Stage = `campStage()`: pace through the month (spent ÷ budget ÷ share of the month gone, the share floored at 15%). Over budget is always 파산; ≥85% is at least 빠듯; no budget is 보통. Chosen by me as the recommended option; the user can change it.
- App reactions (after a save, while listening) are now 복슬이's speech bubble via `setMood()` → `Camp.react()`.
- Next: check on the iPhone (scene size, speed, battery). The user may draw more faces (happy, sad, sleepy, eating); cut them with `cut_dust.py` the same way.

## Versions (from 3.1.0, 2026-12-21)
- Every deploy bumps `APP_VERSION` in `index.html` and `VERSION` in `sw.js` to the same number. The cache name follows `VERSION`.
- The version shows at the bottom of ⚙ settings. After an update the app shows one toast: "새 버전 x.y.z로 업데이트됐어".
- The page loads network-first (4 s timeout, then the saved copy), so a deploy shows on the next open. Phones still on the old worker (≤ budget-v5) need two opens once to pick this up.

## 3.2.0 (2026-12-21)
- The camp landscape is a fixed backdrop behind every tab, so scrolling never cuts the scene off; the grassy ground (pebbles, path, flowers, fireflies at night) continues below the campsite.
- The campsite and 복슬이 are only on 입력. On 달력, 요약 and 세금 they fade out and the landscape is dimmed by 30% behind the content (option A; option B was a plain tone-down).
- Walking: 복슬이 uses a front lane and a back lane and crosses only at the gaps beside the fire and at the right edge, so it no longer walks through the fire, log or box. On the back lane it is drawn behind them. It no longer jumps back to the front row when interrupted.
- The tab bar is frosted glass.

## 3.3.0 sound (2026-12-21)
- `Sound` module in `index.html`. Short effects are synthesized with Web Audio: footsteps, axe, whoosh, fire flare, sizzle, nom, box creak, tent zip, snore; plus app sounds: coin on save, coins for income, thud when the budget is crossed, mic on/off, tab pop, ding for new emailed payments.
- Ambience loops are recordings in `sfx/` (mono 48 kbps mp3, ~420 KB total, fetched only when ambience is on): fire, birds (morning/day), rain (파산). Crickets at dusk/night are synthesized.
- Sources (Wikimedia Commons, trimmed and looped): "Fire Crackle" by Dma62 (CC0), "Common Blackbird song (Turdus merula)" by Diana Tudor (CC BY 4.0), "Regen in de tent" by luc de bruijn (CC BY 3.0). The credits are shown in ⚙ settings. CC BY-SA recordings were skipped on purpose.
- Defaults: effects on, ambience off; both are switches in ⚙. iOS plays nothing in silent mode and only after the first touch.

## 3.4.0 (2026-12-21)
- 달력, 요약 and 세금 fit one screen: the page doesn't scroll; only the day's entries (달력) and the entry list (요약) scroll inside their own box. 세금 puts salary/bonus side by side and the two result cards side by side.
- Smoother tab switches: no backdrop blur on calendar cells, no fading of the filtered campsite layers (they're just hidden), no animated spacer, and the scene isn't redrawn on a switch. Content only fades in (0.22 s).
- Start-up survives a cache with a missing list (`normalize()`), and errors show as an "오류:" toast (3.3.1–3.3.2).

## 3.5.0 (2026-12-21)
- Tab switches slide the content in from the side of the tab you came from (order 입력 → 달력 → 요약 → 세금 → ⚙), transform + opacity only.
- 달력 and 요약: swipe left = next month, swipe right = previous month, anywhere on the tab except the tab bar; the arrows animate the same way (`changeMonth`). Those tabs set `touch-action: pan-y` and `overscroll-behavior-x: none`, otherwise the browser takes the sideways swipe as its own back gesture.
- The tax footnote and the calendar hint were removed (3.4.3). 세금 is top-aligned again (3.5.1; mid-screen was tried in 3.4.1–3.5.0).

## 3.6.0 (2026-12-22)
- The backdrop no longer jumps on tab switches or month swipes: sliding content was widening the page past the screen for a moment (410–422 px on a 390 px screen), and iOS shifted the whole view. `html, body, main { overflow-x: clip }`.
- English voice input: a "🌐 한국어 / English" switch under the mic (`localStorage.micLang`, `ko-KR` / `en-US`). The parser reads English number words (`englishNumbers`: "forty five point five", "a hundred and twenty", "25k"), "dollars/bucks/HKD", "today/yesterday/day before yesterday", and drops filler words ("spent 50 on haircut" -> haircut 50). English category words are appended to `KEYWORDS`. Covered by the self-check.

## 3.6.1 (2026-12-22)
- Voice: MTR is recognized however dictation spells it ("M.T.R.", "M T R", "MTR12", "MTR역", "엠티 알", "MT 알", "empty are"). `fixSpeech()` joins spelled-out codes and splits codes glued to a number or Korean word before parsing (single-letter codes like a21 and f45 stay whole).
- More transport words (subway, metro, cab, toll, top-up, 탑업, 교통카드 …) and 일렉트릭 for HK Electric.

## 3.7.0 (2026-12-22)
- Receipt photos: the 🧾 영수증 button next to the mic picks or takes a photo. The app shrinks it (2400 px, JPEG) and sends it to Apps Script, which reads the text with Google Drive's OCR (action `ocr`: uploads it as a temporary Google Doc, exports the text, deletes the file; scope `drive.file`). The photo is not kept.
- `parseReceipt()` finds the shop, the TOTAL line and the item lines (price at the end of a line, a name on its own line followed by a price line, or names and prices in two columns), and treats DISC / 優惠 lines as discounts. Each line gets a category from what this device learned before (`localStorage.rcLearn`, keyed by `receiptKey()`, which drops sizes like 2L/10PK), then `RECEIPT_WORDS` (household before food, English and Chinese), then the general keyword table. Unknown lines must be picked before saving.
- The confirm card shows unknown lines first, then one card per category (expandable, lines can be moved), whether the read lines add up to the receipt total, and saves one entry per category ("Wellcome 영수증 (12)"). The discount comes off the biggest group.
- Apps Script was redeployed as version 7 of the same deployment (URL unchanged); the new Drive scope needs a one-time approval in the Apps Script editor.
- ponytail: learned receipt lines are per device; the receipt date is the day it's scanned.
- 3.7.1: the 입력 tab is on one centre line again (meter, mic, language chip, 직접 입력); the 🧾 영수증 button sits at the bottom right, on the 직접 입력 row.
- 3.7.2: the 입력 tab is three sets (meter text + bar, mic + language chip, 직접 입력) with the mic set exactly halfway between the other two (`--set-gap`, 26 px each side); an empty transcript line and an empty favorites row take no space.

## 3.8.0 (2026-12-22)
- Hold to talk: pressing the mic starts listening, letting go stops it and reads what was heard (the last unfinished words count too). A quick tap (under 350 ms) only shows how to use it. Enter/Space still toggles for keyboards. Recognition runs with `continuous = true` so a pause while holding doesn't end it.
- All app audio is suspended while the mic is open (`Sound.hush`) and fades back in over 1.2 s afterwards. The iPhone switches audio mode when recording starts, which made the ambience jump in volume. The mic start/stop beeps were removed for the same reason.
- 3.8.1: leaving the app (home screen, app switcher, lock) silences everything: on `visibilitychange` hidden / `pagehide` the ambience loops are stopped and the AudioContext is suspended; they are rebuilt on return. Nothing resumes audio while the page is hidden (including the end of a mic session). `navigator.audioSession.type = 'ambient'` where supported, so the app follows the silent switch and doesn't take over other apps' audio.
- 3.8.2: first live OCR run. Drive's OCR puts each price on its own line below the item name, and the TOTAL amount a few lines below its label; the parser now pairs a name with the next price line first (skipping "2 @ 19.95" quantity notes) and only falls back to the two-column pairing when that finds fewer than two items. Apps Script: the Drive advanced service is enabled (that is what turns the Drive API on in the script's default Cloud project; without it the API call was refused) and the exported text is decoded as UTF-8. Redeployed as version 10 of the same deployment. Live check: an 11-line Wellcome test receipt read correctly, total matched (식비 207.4 · 쇼핑 87.8).
- 3.8.3: smoother tab switches. Measured with a trace: opening a tab spent most of its time re-laying out and re-shaping all its Korean text, because hidden tabs used `display: none` (which throws their layout away). Hidden tabs now stay laid out, parked with `position: absolute; height: 0; visibility: hidden`, and the slide-in animation is on the active rule. Leaving 입력: layout 76 → 19 ms, text shaping 52 → 6 ms, the click handler 72 → 23 ms (desktop, unthrottled). The camp scene sits on its own layer (`will-change`) so the dimming and the sliding content don't repaint it, the scene only grows instead of resizing on every switch, and 복슬이 resumes its routine 320 ms after 입력 slides in.

## 3.9.0 (2026-12-22): fixes from the v3.8.3 review
An outside review (Opus 5.5, read-only, report kept locally as REVIEW-3.8.3.md) scored the app 6.1/10. Fixed:
- Saving: every new entry keeps one id across retries (voice items, the manual form, receipt groups), so the server's "ignore an id I already have" really prevents duplicates. New entries go through an outbox (`addTx` / `flush`, `localStorage.outbox`): they show at once, are sent in order, stay queued when offline ("연결되면 보낼게") and are resent on `online`, on return to the app and on refresh. A refresh reply that is older than a save no longer drops that entry (queued or just-confirmed entries are merged back). Saving to favourites failing no longer reports the entry itself as failed. A double tap on a favourite counts once. `api()` has a 15 s timeout (90 s for OCR) and treats a non-JSON reply as "try later".
- Deleting an automatic monthly entry is shared through the Sheet (`skip:auto-…` config keys; Code.gs allows them), so the other device doesn't add it back. Deleting an entry that came from a payment email also dismisses that email so it doesn't come back.
- Readability: one dark palette on every device. In iPhone light mode the expense amounts, weekend numbers and warnings were dark red on the dark camp (about 1.1:1).
- Voice: words after the last amount become an item asking for its amount ("점심 45 커피"); numbers with a counter (3잔, 7시, 2개 …) are not amounts; "12월 20일" sets the date; 오이/구이 are words.
- Receipts: meta lines are recognised by how they start, so "COKE NO SUGAR" and "MEMBER PRICE MILK" are items; "TOTAL SAVINGS" is neither total nor item; "DISCOVERY" isn't a discount; one-character Chinese names and one-decimal prices are read.
- A new version waits to reload until nothing is being typed or confirmed (or the app is in the background). The service worker keeps the push settings cache on updates.
- Security: the speech bubble escapes its text; a Content-Security-Policy limits where the page can connect (Apps Script and Google Fonts only); the Sheet formula guard also covers "-", tab and CR. Personal details were removed from this README (they remain in git history).
- Smaller: warnings also show as a toast (the bubble can be off screen), toasts are announced by VoiceOver, larger touch targets, reduced motion covers tab and month slides, the landscape stops animating behind other tabs, the ⚙ button has a backing, settings keep the old connection if the new one fails, editing from 달력 returns to 달력, income 기타 is selectable on the voice card, fonts can be cached offline.
- Not done (ponytail): edits and deletes still need a connection; no automated CI run of `?test`; no tests for Code.gs parsing; lock scope in Code.gs scan; incremental sync.
- 3.9.1: the payment-email card folds into one line ("📬 확인할 결제 N건 ▸") so the mic stays on the first screen; tap to open (the nightly notification opens it unfolded). In voice input a lone "일" before a word is the word ("일 끝나고 맥주 오십" = after work, beer 50), not the number 1; before a number or 점 it still counts. The mic label fits inside the button.
- 3.9.2 (fixes from the v3.9.1 re-review, report kept locally as REVIEW-3.9.1.md):
  - Voice, N1: a counter only counts when it is the whole word, so "밥 50 월세 8000" is two items again (3.9.0 had merged them). The self-check now loops over every word-bank word that starts with a counter syllable.
  - Voice, N3: words after the last amount become an item only if the app knows the word, so "점심 45 끝" and "MTR 12 고마워" don't block saving. Each item on the confirm card has a ✕ to remove it.
  - Outbox, N4: only a lost connection waits quietly. Other server errors show their reason once, and a refused entry no longer blocks the entries behind it. A line under the budget meter shows how many entries haven't reached the Sheet and why.
- 3.9.3: the round 🧾 영수증 button no longer gets cut off at the bottom on iPhone. It is taller than the 직접 입력 row and hung 12 px past the end of the page; the row now has 16 px of padding below it.
- 3.9.4: first real receipt (7-Eleven, Chinese). Drive OCR read it fine, but "總金額" / "實際應付金額" weren't recognised as the total, so the payment block below (支付寶 reference, terminal and merchant numbers) came out as items. Chinese total labels now match anywhere in a line, 件數 lines are skipped, and 健達 (Kinder) is food. The exact OCR text is in the self-check. Result: one item, 健達倍多單條裝 HK$5 → 식비, total ✓.
- 3.9.5: receipts printed in two columns (all names first, then all prices, as on many restaurant bills) are matched by position, with the total and subtotal taking their places in the column instead of the total grabbing the first price below it. "HK 342.00" is read, a leading quantity ("1 晚餐 A") is dropped from the name, a service charge (服務費, 加一) is added to the biggest group, and on a restaurant bill (餐廳, 酒家, bistro …) lines that can't be placed count as 식비. A size at the end of a name ("DOWNY DETERGENT 2.2L") is no longer read as its price (N2 from the re-review). Checked live: 7-Eleven 5 ✓, restaurant bill 342 ✓ (식비, incl. service charge 31), Wellcome test 295.2 ✓.
- 3.9.6: receipts with whole-dollar prices (Brick Lane: "328", "909"). When lines that are just a whole number outnumber cents prices, such lines count as prices; a small number right before a name is that item's quantity; items start after a column header (Qty/Amount, 數量/金額) so the table and order numbers above don't become items; free lines (0) are left out; a lone "Service" line is a fee; "waiter" or "people 2" marks a restaurant bill. A rounded whole-dollar total may differ from the lines by under a dollar and still counts as matching. Checked live: Brick Lane 909 ✓ (식비, service 82.7), and 7-Eleven, the restaurant bill and the Wellcome test unchanged.
- 3.9.7: the folded "📬 확인할 결제" line no longer touches the budget bar (16 px between them).
- 3.9.8: saving a receipt also clears the emailed payment for the same purchase (same amount, paid on the scan day or the day before; `receiptTwin`), so the two aren't recorded twice. The toast says "메일 결제도 정리했어".
- 3.10.0: the summary tab shows where the money went instead of every entry: daily average and month-end pace (`pace`, counted from the first record), the biggest day, and spending grouped by what it was for (`spendGroups`). Tapping a group or a donut category shows its entries. The calendar day card gets its own small donut by category, in the same colours as the month. One-item receipts are saved without "(1)", and old ones are shown without it.
- 3.11.0: the summary answers "is this month OK?" using the budget from ⚙: what is left per remaining day (`budgetPlan`), the month-end pace against the budget, and last month compared up to the same day (also per category). Category budgets from ⚙ still show as bars in the legend.
- 3.11.1: the month-end projection only shows once a week of the month has been counted; with two days of data it was wildly off.
- 3.12.0: tab bar motion. Tabs are icons and only the selected one shows its name; a pill slides between tabs with a small overshoot (CSS only, `--i` set in `show`). Pressed buttons shrink to 0.95 (the `scale` property, so existing transforms stay). All of it is off under reduced motion.
- 3.12.1: the tab bar floats as a rounded, translucent bar just above the home indicator, so the safe area under it shows the camp instead of an empty band.
- 3.13.0: summary rework. More room around the donut, legend rows with dividers, search folded behind a ⌕ button (legend rows open it with that category). The group list is gone; instead a 복슬이 tip (`buddyTip`, most urgent first), a day-by-day bar chart with the fair daily share of the budget (`dayBars`, tap = that day in 달력) and the last six months against the budget (`monthBars`, tap = that month). Fixed: editing a record sized the amount while the form was hidden, so the digits were clipped.
- 3.13.1: the day bars (which repeated the calendar) became a running-total line against the budget pace (`paceChart`, `cumByDay`), with the at-this-rate line and how far ahead or behind the pace you are. The 6-month bars only show once two months have data. Every summary block is now a bordered card.
- 3.13.2: the legend is one line per category and folds everything past the top 4 into "그 외 N개" (tap to open or fold); the 요약 tab scrolls as one page, so a long legend pushes the cards down instead of clipping.
- 3.13.3: 요약 now scrolls as a normal page (like 입력) instead of inside a fixed-height box, which cut the last card off above the floating tab bar on the iPhone.
- 3.13.4: the ⌕ search button is a big bordered circle (gold while open); the search box sits right under the month, and the totals and donut hide while a search is active so the results come right under it, in a bordered card.
- 3.13.5: one 12px gap (`#sum { --gap }`) between every block of the summary, search box included.
- 3.13.6: plain wording on the summary: "예산대로 가고 있나?", "오늘까지 쓸 예산 X 중 Y 썼어 → Z 덜/더 썼어", "지금처럼 쓰면 월말에 …", "지금까지 하루 평균 … 썼어" (replaces 페이스 / 여유 / 빠름).
- 3.14.0: below the donut the summary is one card, "예산대로 가고 있나?": the running-total chart drawn on a chalkboard (green board, wooden frame, chalk-coloured lines), and mini 복슬이 (the drawing with its own face, plus round glasses and a pointer) presenting it with the tip in a speech bubble. The text cards and the sentence under the chart are gone.
- 3.14.1: checked 복슬이's bubble in seven simulated months (over budget, heading over, a category up on last month, one big spend, doing fine, no budget, no spending). The bubble no longer covers the board's legend, the projection tip says "지금처럼 쓰면", and with no budget it points to ⚙.
- 3.15.0: 복슬이 on the chalkboard shows a feeling for each case (`buddyTip` now returns text + mood). Its face is never changed (the drawing's own); the feeling shows around it and in how it moves: over budget = anger mark, steam, red flush, !!, shaking; heading over = sweat drops, …, swaying; a category up = burst lines and !, a hop; one big spend = ?s, a tilt; doing fine = flowers blooming, music notes, a bounce; no budget = a lightbulb, the pointer tapping; nothing spent = zzz, slow breathing. The bubble border matches (red, orange, gold, green).
- 3.15.1: no rubber-band pull at the page edges (`overscroll-behavior: none`), so the fixed ⚙ no longer drifts away from the month row when the page is pulled down.
- 3.15.2: smoother 복슬이: the body (with its crayon filter) is a still layer moved as a whole, and the feeling's symbols live in a separate light overlay, so the phone no longer redraws the filter every frame. Loops alternate (no jump at the restart); flowers and ! pop in once, then sway. Marks are bright with a thick dark outline.
- 3.15.3: the rubber-band pull is back (3.15.1 undone); instead ⚙ is positioned on the page (`absolute`), so it moves with the month row when the page is pulled or scrolled.
- 3.15.4: fewer symbols around 복슬이: only the ones on the right of its head stay (the left-side !!, …, !, ?, wave are gone).
- 3.15.5: the four flowers around a happy 복슬이 are back.
- 3.16.0: every emoji icon is replaced by a hand-drawn icon in 복슬이's crayon style (thick black line, camp colours, a light sticker edge so it reads on the dark camp; `ICO` + `ico()`, filter `#icoInk`). Categories (헌금 = cross + coin, 교통 = tram/bus, 쇼핑 = paper bag), the tab bar, mic, receipt, language, settings, bell, mailbox, hourglass, search, star and back arrow. They look the same on every device. Static buttons get theirs from `data-ico` at start; speech lines say 설정 instead of ⚙.
- 3.16.1: the mic label is two lines, larger and bold, inside the circle. Legend rows (요약 and the 달력 day card) are real columns via subgrid (`legRow`: swatch, icon, name, amount, share), so they line up; the donut shrinks on narrow phones and the legend wraps under it when it still doesn't fit. Stretch-tested at 320/390/430 px with 1, 2 and 9 categories, five-digit amounts, category budgets, month-on-month changes and the folded/open legend: every column aligned and nothing past the card.
- 3.17.0: the app is now 먼지장부 and the character is 김먼지 (name, home-screen title, manifest, notification title, settings text). New home-screen icon from the user's own drawing: 김먼지 cheering in front of a gold-coin mountain with a flag on top (티끌 모아 태산), one foot on a big coin, on ledger paper with a cream ground. Icons: apple-touch-icon 180, icon-192, icon-512, plus icon-maskable-512 (picture inside the middle 80% for Android's circle crop). Rendered at 2x so the crayon coin lines keep their weight.
- 3.18.0: press and slide on the chalkboard chart: a dashed chalk line and a dot follow the finger day by day (up to today) and 김먼지's bubble reads that day out: date, total up to the day before, that day's spending, running total (`dayTotals`). A soft tick per new day (sound effects on). The board owns the finger (no page scroll, no month swipe there); letting go restores the tip.
- 3.18.1: the bubble keeps one fixed height (shorter than 김먼지, so the card never grows) and the slide reading is three short lines: date / 전날 X + 이날 Y / = 누적 Z.
- 3.18.2: fixes from the v3.18.1 review. P1: the chalkboard lets the page scroll (touch-action: pan-y); a finger starts the day readout only after moving sideways more than up or down (8 px), a mouse starts it at once, and a cancelled touch restores the tip. P2: the 6-month bars fit a 320 px card (4 px gap, shrinkable buttons, 12k-style labels via `shortAmt`), and the budget amount moved from the dashed line into the card title so it never covers a bar's label. P3: no month-change slide under reduced motion. P6: icon-maskable-512 redrawn at 72 % so the flag and coin sit inside Android's circle. Also: the settings back button is now #setBack (it shared the id 'back' with the camp scene's layer). Checked with a 122-step script, run three times: real touch drags (vertical, horizontal, diagonal) in headless Edge at 320/390/430 px, three passes each; bars at three widths, three passes; reduced motion on/off, three passes; then end to end in WebKit (?test, all tabs and settings, voice card, quick favorite, offline outbox then online flush, calendar, legend, search, 6-month bars, month arrows, no errors or CSP violations) against a mocked API.
- 3.19.0: the camp props (fire stones and logs, log seat, stick, icebox, woodpile, chopping block, all five shelters) are redrawn in code in 김먼지's crayon style: thick ink, hand-bowed edges (`hand`, `blob`), wood grain and ring ends (`logEnd`), one #cray per still prop group. The flame, sparks, smoke, sky and hills are unchanged. Every W_ state, the data-act taps and the seat drawn in front of a sitting 김먼지 behave as before. Checked three times: 5 stages × 4 times at 320/390/430 px, every W_ state, taps on each prop, ?test, and the end-to-end script against a mocked API. Frame times on 입력 with the CPU slowed 4x match 3.18.2 (p50 8.4 ms by day and 16.7 ms at night; p95 25-33 ms).
- 3.19.1: 김먼지 no longer seems to vanish while walking between props. Mid-turn it shrank to 12 % of its width, so a turn at a gap looked like it disappeared; it now never goes below 45 %. renderWorld also skips a layer whose markup has not changed, so the crayon props are not rebuilt on every step. Checked with ?test, the camp state shots (same as 3.19.0), taps at three widths, the end-to-end script and a WebKit video of a walk.
- 3.19.2: 김먼지's turn is timed (about 150 ms) instead of counted in frames, so a slow phone no longer stretches it out, and it squashes only to 70 % before it flips, so there is never a thin sliver. Checked frame by frame on WebKit videos of every prop tap (fire, crate, shelter, 김먼지) at stage 1 by day and stage 0 at night, plus ?test, taps at three widths and the end-to-end script.
- 3.19.3: the fire's glow moved from the front layer to the back layer. It used to wash 김먼지 out (pale, no outline) whenever he walked behind the fire, log or box, and he snapped back when he crossed to the front row. He now crosses between the rows only at the gap left of the log: the gap right of the box put half of him off the screen. Checked on zoomed WebKit frames of fire, crate and shelter taps by day, evening and night, plus ?test, taps at three widths and the end-to-end script.
- 3.19.4: 김먼지's body image is never re-inserted into the page. Crossing between the rows now moves the front props around him instead of moving him, and a pose change redraws only the parts around the body image. A freshly inserted <image> can show blank on iPhones until it is decoded again, which matches "he vanishes when he overlaps a prop". A tap used to re-insert it 8 to 15 times and now does so 0 times (checked with a MutationObserver on fire, crate and shelter taps). Tapping 김먼지 now really plays the hop, which a rebuild used to cancel.
- 3.20.0: Card taps from the iPhone Shortcuts "Transaction" automation. The shortcut posts `{action: 'tap', card, merchant, amount}` and Apps Script adds a `tp-` row to the pending list. Octopus sends no amount or merchant (checked on the phone), so such rows ask for the amount in 확인 대기, with buttons for the amounts earlier taps were saved with. Deleting a saved tap dismisses it like an emailed payment.
- 3.20.1: Settings has 주소 복사 and 토큰 복사 buttons, so the Shortcuts automation can be filled in on the phone without retyping the token.
