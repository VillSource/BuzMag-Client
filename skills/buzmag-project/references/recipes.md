# BuzMag Recipes

Each recipe lists the minimum files to change and how to verify. Do not add shell logic when a
contract or registry already exists for the job.

## 1. Add a module or menu

Files:

- `src/core/api/fixtures.ts` (mock/blueprint) or the backend contract in a real integration
- optionally `core/registries/page-registry.tsx` for a real page
- optionally `core/registries/module-widget-registry.tsx` for a widget

Steps:

1. Add the module to `MODULE_BLUEPRINT` in `fixtures.ts`:
   - `id`, `code`, localized `title`, Lucide `icon`, `defaultPath`, shortcut
   - optional `requiredPermission`, `featureFlag`, `widget.registryKey`
   - sections with items: id, localized title, path, icon, badgeKey, permission/flag
2. Add the module id to `MODULE_GROUPS` (primary/pinned/more). Keep 4–5 primary items.
3. If the menu needs a real page, add it and register `moduleId:menuId`.
4. If it needs a widget, add the widget and register its key; set `widget.registryKey`.
5. Verify the nav appears for admin, hides for roles/flags that fail, and deep links resolve.

Do not hardcode the module in any shell component. The rail, sidebar, dock, palette, and mobile
sheet consume the contract automatically.

## 2. Add a deep-linked page

Files:

- `src/modules/<module>/pages/<page>.tsx`
- `src/core/registries/page-registry.tsx`

Steps:

1. Create a default-export component typed as `WorkspacePageProps`:
   `{ module, menu, sectionId, search }`.
2. Use `PageShell` + `PageHeader` + `Panel` from `@/core/components/ui/page-kit`.
3. Read state from `search`; never keep URL-backed tabs in local state.
4. Build `updateSearch(patch, { replace })` with `useNavigate`, passing
   `to: '/$moduleId/$menuId'`, current params, and `{ ...search, ...patch }`.
5. Use `replace: true` for tabs/filters and `replace: false` for `inspectId` drawers.
6. Register a lazy import in `PAGE_REGISTRY` under `moduleId:menuId`.
7. Verify direct URL load, refresh, Back behavior, and that an unregistered sibling still renders the
   contract view.

The route already wraps pages in `AccessGuard`; do not duplicate module-level guards.

## 3. Add a lazy module widget

Files:

- `src/modules/<module>/widgets/<widget>.tsx`
- `src/core/registries/module-widget-registry.tsx`
- module fixture `widget.registryKey`

Steps:

1. Build a compact, self-contained widget (typically 120–200px tall).
2. Import only `@/core/*` and the module's own files.
3. Register:
   `'my-key': lazy(() => import('@/modules/<module>/widgets/<widget>'))`.
4. Set `widget: { registryKey: 'my-key' }` on the module fixture.
5. The registry supplies `WidgetBoundary` + Suspense; do not add another boundary inside.
6. Verify desktop sidebar bottom, mobile More sheet, and a broken widget collapses without taking
   down the shell.

## 4. Add shared URL state

Files:

- `src/core/utils/nav-model.ts`
- the page that owns the state

Steps:

1. Add the key to `WorkspaceSearch` and `SEARCH_KEYS`.
2. Normalize in `normalizeWorkspaceSearch`; drop empty values.
3. Update the page's `updateSearch` call sites.
4. Classify history: view/filter → replace; drill-down → push.
5. Update `references/contracts-and-state.md` and `docs/ARCHITECTURE.md` if the
   policy changes.
6. Verify a copied URL reproduces the exact view and Back is not polluted by filter clicks.

Do not add a second URL-state library. TanStack Router search is the single source of truth.

## 5. Add a permission or feature flag

Files:

- `src/core/api/contracts.ts` only if the shape changes
- `src/core/api/fixtures.ts` for rules, role flags, item/module requirements
- `src/core/utils/permissions.ts` helpers if a new evaluation is needed
- guard usage at the route/page/action
- `src/core/components/guards/access-guard.tsx` for the fallback

Steps:

1. Define the action/subject or flag name in the contract/fixture.
2. Add the rule to the relevant mock role; admin manages all, controller/viewer are narrower.
3. Set `requiredPermission` / `featureFlag` on the module or menu item.
4. Confirm nav filtering (rail/sidebar/dock/palette/sheet).
5. Add `AccessGuard` or `<Can>` for in-page actions.
6. Test by switching role and impersonation from the profile menu.
7. Add the flag/permission to the known-access list in this reference if it becomes canonical.

Never rely on hidden navigation alone for security; guard the route/action.

## 6. Add a tenant theme/palette

Files:

- `src/core/api/fixtures.ts` (`TENANT_FIXTURES`)
- `src/core/utils/theme-density-engine.ts` only if the engine contract changes
- `src/index.css` for new tokens

Steps:

1. Add/update a tenant config: primary, accent, optional chart CSS vars, mode, density, locale.
2. Keep the tenant in `availableTenants` for the switcher.
3. Use semantic tokens in components; never read tenant colors directly.
4. Verify theme switching cleans stale variables and updates primary-foreground contrast.
5. Check light, dark, and compact combinations.

## 7. Add an SSE badge or notification

Files:

- `src/core/hooks/use-shell-sse.ts`
- `src/core/store/use-notification-store.ts`
- optional `src/core/api/contracts.ts` if the event shape changes

Steps:

1. Define the payload (badgeKey/badgeValue, title/body/href/kind).
2. In real mode, handle the parsed frame without breaking the stream on malformed data.
3. In mock mode, add a deterministic demo event to the ticker.
4. Update badges with `setBadge` or add an item with `pushNotification`; do not double-count.
5. Verify the bell count, sidebar badge, drawer item, and cleanup on tenant switch.

One stream per tab; it must carry tenant and auth headers.

## 8. Add an IndexedDB draft form

Files:

- `src/core/hooks/use-auto-draft-form.ts` (consume, rarely modify)
- the form component

Steps:

1. Define a module-level `EMPTY_DRAFT` object (stable identity).
2. Call `useAutoDraftForm({ draftKey, values, initialValues, onRestore })`.
3. The key is automatically tenant/user/route scoped; do not duplicate those prefixes.
4. Show saving/saved/restored status; offer discard that clears storage and resets values.
5. On successful submit, clear the draft immediately and reset the form.
6. Verify switching modules/tabs, closing the page, reopening, and switching tenant.

## 9. Add a command-palette action

Files:

- `src/core/components/shell/command-palette.tsx`
- optionally the store/action it calls

Steps:

1. Add a `ShellAction` (id, label, hint, icon, run).
2. Close the palette after the action.
3. Use stores/navigation, not direct DOM or hardcoded routes.
4. Verify search finds it by label and it remains available under the right role.
5. Keep destructive actions explicit; no hidden side effects.

## 10. Debug bootstrap or a blank workspace

Checklist:

1. Is `#app-splash-screen` replaced by `#buzmag-workspace`? If not, inspect auth and bootstrap.
2. Mock auth resolves after ~380ms; queries add ~200–460ms. Wait before assuming a blank page.
3. Check the four query keys and `enabled: auth.isAuthenticated`.
4. Check console/network for a failed profile, tenant, modules, or notifications request.
5. Confirm `hydrateFromBackend` ran and `status` is `ready`.
6. Check persisted prefs in localStorage (`buzmag.shell.prefs`); use `resolvePreferences`.
7. For a single view, check `page-registry`; an unregistered menu should show the contract view.
8. Check the route guard and ability; a viewer may be denied.
9. If Vite reloads endlessly, ensure browser profiles/screenshots are outside the watched tree.

## 11. Add a module-owned query/API hook

Files:

- `src/modules/<module>/api/` (new)
- `src/core/utils/http-client.ts` (shared client, never bypass)
- optionally `src/core/api/contracts.ts` for shared types

Steps:

1. Put module endpoints under the module's own `api/` folder.
2. Use the shared `httpClient` so headers are injected.
3. Scope keys with tenant/language/effective user.
4. Keep shell bootstrap queries in `core/api/shell-queries.ts`; do not add module data there.
5. Verify cache isolation when switching tenant.
