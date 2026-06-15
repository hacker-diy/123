# PinCod PWA Fix Report — V4

## Scope

Safe PWA behavior patch on top of V3. Visual design and app workflow are intentionally preserved.

## Changed

- Updated Service Worker cache name to `pincod-pwa-v4`.
- Added `CACHE_PREFIX` so activation deletes only this app's old caches, not unrelated caches on the same origin.
- Added Service Worker `message` handling for `SKIP_WAITING`.
- Added navigation preload enablement where supported.
- Navigation requests now use network-first with cached `index.html` fallback.
- Runtime asset requests use cache-first with background cache refresh.
- `sw.js` is excluded from runtime caching to avoid stale Service Worker script issues.
- Registration script now handles updatefound/waiting worker activation and reloads once after controller change.
- Manifest now includes `id` and explicit `start_url: ./index.html`.

## Not changed

- No CSS changes.
- No layout changes.
- No PIN/unlock logic changes.
- No gesture/trigger logic changes.
- No visual redesign.
- No settings flow changes.
- No external wallpaper replacement.

## Why

V3 had a working basic Service Worker, but update behavior could leave stale app shells active. V4 makes updates and offline fallback more predictable while avoiding visual or app-flow changes.

## Checks

- manifest JSON validity: PASS
- Service Worker syntax: PASS
- Inline app JavaScript syntax: PASS
- Duplicate HTML IDs: PASS
- Broken `getElementById(...)` references: PASS
- CSS block hash unchanged from V3: PASS
- Main app JS hash unchanged from V3: PASS
