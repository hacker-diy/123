# V10 QA — Lock Screen iPhone polish

Base: `pincod_pwa_fixed_v9_bootstrap_svg_icons.zip`
Output: `pincod_pwa_fixed_v10_lock_screen_iphone_polish.zip`

## Changed

- `index.html`: added `V10 LOCK SCREEN IPHONE POLISH` CSS layer.
- `index.html`: simplified passcode key letters to iOS-like Latin groups: ABC / DEF / GHI / JKL / MNO / PQRS / TUV / WXYZ.
- `index.html`: updated iOS top lock label markup/string to `Face ID` + `Введите код‑пароль`.
- `sw.js`: cache name bumped to `pincod-pwa-v10`.
- `README_PWA_FIX.md`: V10 notes added.

## Not changed

- Home screen V9 Bootstrap SVG icon layer.
- PIN/unlock core logic.
- SOS logic.
- Hidden triggers.
- Attempts logic.
- LocalStorage keys.
- Manifest scope/start_url.
- Service worker architecture except cache name.

## Checks performed

- ZIP source unpack: OK.
- HTML exists/static: OK.
- CSS brace balance: OK.
- Inline JS syntax: OK, 2 inline scripts passed `node --check`.
- Service worker syntax: OK, `node --check sw.js`.
- Manifest JSON parse: OK.
- Manifest required fields present: name, short_name, start_url, scope, display, icons.
- Duplicate id check: OK, no duplicate ids found.
- Static missing `getElementById`: OK, none found.
- Service worker cache name: OK, `pincod-pwa-v10`.
- Key letters cleanup: OK, old Cyrillic keypad letter groups removed from keypad area.
- V9 marker still present: OK, home SVG icon layer remains.
- HTTP smoke: OK, `/`, `/index.html`, manifest, `sw.js`, icons and Bootstrap license returned 200.

## Visual limitation

Chromium screenshot did not complete in this environment, so real visual audit is not confirmed.
Real iPhone/PWA install test was not performed.
