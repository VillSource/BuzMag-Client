# BuzMag Verification

## Prerequisites

- Node.js 22.6+ (Node 24 recommended) so Vite can load the TypeScript config via
  `--configLoader native`.
- npm.
- Optional: Chrome for headless verification.

## Commands

~~~bash
npm run typecheck     # strict TS, no emit
npm run build         # typecheck + production bundle
npm run dev           # http://127.0.0.1:5173
npm run preview       # built bundle at http://127.0.0.1:4173
~~~

## Minimum release checks

1. `npm run typecheck` passes.
2. `npm run build` passes.
3. The touched route opens directly from a clean URL.
4. Browser Back behaves correctly:
   - view/filter changes do not add history entries
   - a drill-down drawer closes with Back
5. Module memory restores after switching away/back.
6. Role and feature-flag filtering works (profile menu role switch, impersonation).
7. Light and dark themes render; density does not clip navigation or cards.
8. Desktop 1440×980 and mobile 390×844 both render the touched surface.
9. No console errors on the route.
10. Docs/ADR/module notes updated when contracts or architecture changed.

## Manual viewport checklist

Desktop:

- Mini Rail: active indicator, pinned group, More popover, profile menu, tooltips.
- Sidebar: module header, section collapse, active item, badges, widget, collapse footer.
- Top bar: breadcrumb, Cmd/Ctrl+K trigger, theme toggle, notification count.
- Content: page header, deep link, drawer, context menu.

Mobile:

- 2-line selector reflects section/module.
- tabs scroll and use replace.
- dock shows 4 primary + latest non-primary + All.
- All sheet lists pinned/more/primary and the widget.
- content clears the fixed dock.
- top bar keeps search, bell, logo, avatar.

## Automated CDP checks

Scripts:

- `scripts/functional.mjs` — module memory, drawer push/back, palette search, sidebar collapse,
  clean URL.
- `scripts/capture.mjs` — screenshots at true desktop/mobile viewports.
- `scripts/verify-production.mjs` — same checks against the built preview.

Chrome must listen on CDP port 9333. Start it with a single command (no partial line):

~~~powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --no-sandbox --disable-crash-reporter --hide-scrollbars --remote-debugging-port=9333 --user-data-dir="$env:TEMP\buzmag-cdp" --window-size=1440,980 "about:blank"
~~~

Then, with the app running on 5173 (or preview on 4173):

~~~bash
node scripts/functional.mjs
node scripts/capture.mjs
node scripts/verify-production.mjs
~~~

Do not put the Chrome profile inside the repository; Vite watches it and will reload constantly.
The dev config ignores `.chrome-*`, `shots/`, and `.npm-cache`, but keeping them out
is cleaner.

## Troubleshooting

| Symptom | Likely cause | Fix |
| :--- | :--- | :--- |
| Blank page, splash remains | auth or bootstrap query failed | check console/network, auth state, mock latency |
| Splash never leaves after sign-out | sign-in screen should show | confirm mock/OIDC auth state |
| Build fails with config bundling / spawn error | config loader path | use the scripts with `--configLoader native` |
| Vite reloads in a loop | browser profile/screenshot writes inside repo | move profile to temp; keep watcher ignores |
| Theme resets on reload | persisted override applied after hydration | `resolvePreferences` in the store's rehydrate hook |
| 404 on deep link in preview | static server fallback | Vite preview handles SPA fallback; check base URL |
| Type error on `@/` imports | tsconfig paths | keep `"paths": { "@/*": ["./src/*"] }` (no baseUrl in TS 7) |
| Duplicate history entries | push used for view change | use `replace: true` for tabs/filters |
| Tenant cache leak | query key missing tenant | add tenant/effective user to the key |

## Definition of done

- [ ] Typecheck and build pass.
- [ ] No `any`, TODO stubs, or placeholder implementations.
- [ ] Contract/nav/permission changes are data-driven.
- [ ] URL/history rules respected.
- [ ] Tenancy and access filtering verified.
- [ ] Theme/density/responsive twins checked.
- [ ] Error boundaries and drafts preserved where relevant.
- [ ] Docs/ADR/module notes updated.
- [ ] Report lists files, invariants, commands, and unverified items.
