# Handoff

`docs/HANDOFF.md` — v1.2 — Last updated 2026-12-28

State after v2.9. Tests: `npm test`, 45/45 passing (fixtures, not live Aperture). CI runs them plus `web-ext lint`. `npx web-ext lint`: 0 errors, 1 expected warning (Firefox ignores `service_worker`).

## Firefox support

- One manifest serves both browsers: `background` lists `service_worker` (Chrome) and `scripts` (Firefox). Each ignores the other key.
- `browser_specific_settings.gecko.id` is `eve-gatecheck-linker@users.noreply.github.com`. It is permanent once published to AMO and `storage.sync` needs it. Do not change it.
- `background.js` and the options page needed no code changes.

## Non-obvious decisions

- `readSelectedSystem` is injected into the page, so it must stay self-contained. No hoisted constants or helpers. `tests/scanner.test.js` extracts it from `background.js` by text markers (`function readSelectedSystem()` to `const ERROR_MESSAGES`); `routeFor()` is extracted the same way.
- The page controls the system name and the Intel links. The name is allowlisted (`/^[A-Za-z0-9' -]{1,40}$/`) and goes into the Gatecheck fragment unencoded. Intel ids are parsed with `new URL`, host pinned to `zkillboard.com` or `eveeye.com`, 1-10 digits.
- No origin check before injecting: it would need the `tabs` permission (history warning). The scanner returns `no-panel` on non-Aperture pages instead.
- The default hub (`Jita`) is named in `background.js` `DEFAULT_DESTINATION` and the first `<option>` in `options.html` (`options.js` derives its fallback from it). Keep them in step.

## Chrome Web Store listing

- `PRIVACY.md` is the privacy policy. The listing links to `https://github.com/marks-lolcode/eve-check-extension/blob/main/PRIVACY.md`, so do not move or rename it.
- Data disclosure answered: only "Website content" (the system name/ID read from the page and sent in the Gatecheck/k162 URL). No remote code.
- `assets/screenshot-1280x800.png` is the store screenshot. Build the upload zip with `npm run package` (whitelist of manifest, scripts, options and icons). `tests/scanner.test.js` uses `new Function`, which a reviewer could flag as remote code.

## Store status (2026-12-28)

- The repo owner reports Chrome and Firefox fully tested in real browsers, all passing, and v2.9 submitted to both stores. Store review results are not known yet.
- The same `npm run package` zip went to both stores. No build step or minifier, so no separate source upload.
- AMO risk: `data_collection_permissions` is `none`, while the Chrome listing declares "Website content". Mozilla policy was not checked. If AMO rejects for this, declare `websiteContent` and bump the version.

## Not verified

- The allowlist and Intel host pinning are covered by fixtures only. A real system name with a character outside the allowlist would show "not a system"; check live data (apostrophes, non-ASCII names).
- Not tried: Chrome older than 121 (blocked by `minimum_chrome_version`), and the badge fallback for a failed notification was not reported as exercised.
- Not done: origin check before injecting (needs Aperture's hostname; see line above on the `tabs` permission). Optional ideas skipped: keyboard shortcut, route types, custom hub, reuse existing tab, dropping `notifications`, Chrome-only manifest.
- Reviews (security, docs, dead code, optimization) ran on the pre-fix code. The fixes were not re-reviewed.
