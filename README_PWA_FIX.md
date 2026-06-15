# PinCode PWA Fixed V7

This package keeps the original app visuals and internal user flow intact while improving install/offline/update behavior.

## Version history

### V4

- safer Service Worker update activation;
- automatic controller reload after a new Service Worker takes control;
- navigation offline fallback to the cached app shell;
- cache cleanup limited only to this app cache prefix;
- `sw.js` excluded from runtime asset caching;
- manifest `id` and explicit `start_url` for more stable install behavior.

### V5 final QA

- Final QA report added: `reports/final_pwa_qa_v5.md`.
- Service Worker cache bumped to `pincod-pwa-v5`.
- No visual or app-logic changes were made in V5.

### V6 — remove fake status bar

- Internal fake status bar was hidden with CSS so it no longer duplicates the real iOS/Android system time.
- Existing status-bar DOM nodes were kept to avoid risky JS/DOM logic changes.
- Service Worker cache bumped to `pincod-pwa-v6`.

### V7 — cleanup checkpoint

- README was refreshed so the package no longer presents itself as V4.
- Service Worker cache was bumped to `pincod-pwa-v7` so installed PWA copies can pick up this checkpoint.
- Added `reports/final_pwa_qa_v7.md`.
- No visual layout, PIN flow, SOS behavior, hidden triggers, home-screen logic, settings behavior, manifest, or icons were intentionally changed.

## Preserved

- original visual layout;
- lock screen / PIN behavior;
- SOS behavior;
- home screen logic;
- gestures and hidden triggers;
- settings behavior;
- manifest scope/start URL;
- icons.

## Files

- `index.html` — app shell with preserved UI and internal flow;
- `manifest.webmanifest` — PWA manifest;
- `sw.js` — offline shell cache and update handling;
- `icons/` — app icons;
- `reports/pwa_fix_report.md` — historical V4 patch report;
- `reports/final_pwa_qa_v5.md` — historical V5 QA report;
- `reports/status_bar_remove_v6.md` — V6 status-bar report;
- `reports/final_pwa_qa_v7.md` — V7 QA report.

## Known notes

- The default wallpaper still points to the existing Unsplash URL. It was not replaced in V7 because that would change the visual appearance.
- Browser `alert`, `confirm`, and `prompt` are still present. They were not replaced because doing so would change app UX.
- Real iPhone/Android home-screen behavior must still be checked on the actual device after installing from HTTPS or localhost.


---

## V8 HOME SCREEN IPHONE POLISH

Цель V8: привести именно рабочий стол после разблокировки к более аккуратному iPhone-like виду, не трогая lock screen и core-логику.

Изменения:
- добавлен CSS-слой `V8 HOME SCREEN IPHONE POLISH` в `index.html`;
- улучшены отступы рабочего стола, сетка, размеры иконок, подписи, badge, dock, search pill, widget и folder overlay;
- `sw.js` cache name поднят до `pincod-pwa-v8`, чтобы установленная PWA могла подтянуть новую сборку.

Не трогалось:
- PIN/unlock;
- SOS;
- hidden triggers;
- attempts logic;
- settings mechanics;
- manifest;
- icons;
- JS core logic.


---

## V9 LOCAL BOOTSTRAP SVG ICON SUBSET

Цель V9: сделать рабочий стол ещё ближе к iPhone-like виду за счёт локального SVG icon subset, не подключая внешние CDN/runtime-библиотеки.

Использовано:
- Bootstrap Icons SVG subset из GitHub repository `twbs/icons`;
- только локальные inline SVG внутри `index.html`;
- MIT license сохранена в `vendor/bootstrap-icons-subset/LICENSE.txt`.

Изменения:
- добавлен CSS-слой `V9 LOCAL BOOTSTRAP SVG ICON SUBSET` в `index.html`;
- добавлен локальный JS mapping `IOS_SVG_ICONS` + `iosIconKey()` для замены emoji-иконок рабочего стола на SVG;
- улучшены mini-icons внутри folder thumbnails;
- search pill получил локальный SVG search icon;
- `sw.js` cache name поднят до `pincod-pwa-v9`.

Не трогалось:
- lock screen;
- PIN/unlock;
- SOS;
- hidden triggers;
- attempts logic;
- settings mechanics;
- manifest scope/start_url;
- service worker architecture, кроме cache name.


## V10 — Lock Screen iPhone polish

База: V9 Bootstrap SVG icons.

Изменения V10:
- добавлен отдельный CSS-слой `V10 LOCK SCREEN IPHONE POLISH`;
- приведены к более iPhone-like виду lock screen/passcode: верхний текст, dots, keypad, bottom actions, safe-area;
- кириллические подписи на цифровых клавишах заменены на короткие iOS-like латинские ABC/DEF/...;
- fake status bar не возвращался;
- рабочий стол V9 и Bootstrap SVG icons не трогались;
- service worker cache name поднят до `pincod-pwa-v10`.

Ограничения:
- реальный iPhone/PWA visual test не выполнялся в этой среде;
- core PIN/SOS/hidden/home logic не переписывался.
