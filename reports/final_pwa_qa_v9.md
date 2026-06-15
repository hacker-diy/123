# Final PWA QA V9 — Local Bootstrap SVG Icon Subset

Base: `pincod_pwa_fixed_v8_home_screen_iphone_polish.zip`
Output: `pincod_pwa_fixed_v9_bootstrap_svg_icons.zip`

## Scope

V9 replaces emoji-like home screen app glyphs with a local Bootstrap Icons SVG subset embedded inline in `index.html`.

## Changed files

- `index.html`
- `sw.js`
- `README_PWA_FIX.md`
- `vendor/bootstrap-icons-subset/LICENSE.txt`
- `reports/final_pwa_qa_v9.md`

## Preserved

- Lock screen visual layer
- PIN/unlock flow
- SOS behavior
- Hidden triggers
- Attempts logic
- Settings mechanics
- Manifest scope/start_url
- PWA install flow

## Notes

The source icons are from Bootstrap Icons (`twbs/icons`), MIT-licensed. The project does not load Bootstrap Icons as a runtime package and does not depend on CDN/network for icons.

Visual audit must be confirmed on a real iPhone/PWA install because Chromium screenshot navigation is restricted in this environment.

## Static checks performed

- ZIP creation: performed after edits.
- HTML/CSS brace balance: checked.
- Inline JS syntax: checked with `node --check` for both inline scripts.
- Service worker syntax: checked with `node --check sw.js`.
- Manifest JSON parse: checked.
- Duplicate `id`: checked, none found.
- Static missing `getElementById`: checked, none found.

## Not confirmed

- Visual screenshot audit: not confirmed. Chromium navigation/screenshot is restricted in this environment.
- Real iPhone PWA install: not performed.
