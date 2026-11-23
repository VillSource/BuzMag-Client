---
name: buzmag-ui-module
description: "Use when building or updating BuzMag domain module pages, widgets, DataGrid tables, shadcn/ui dialogs/sheets, forms with IndexedDB drafts, Tailwind v4 semantic styling, CASL action gates, or responsive desktop/mobile UI."
compatibility: "Agent Skills open standard. Tailored for React 19 + shadcn/ui + Tailwind CSS v4 + TanStack Table v8."
---

# BuzMag UI & Modular Architecture Skill

Use this skill when building or modifying React 19 module pages, widgets, tables, forms, or shadcn/ui components.

## 1. Module Isolation & Registries

- Files in `src/modules/<name>/*` may import **only** `@/core/*` and files inside `src/modules/<name>/*`.
- Never import directly across modules (`src/modules/a` -> `src/modules/b` is forbidden). Use URL deep links via TanStack Router `useNavigate` (`to: '/$moduleId/$menuId'`).
- Compose pages in `src/core/registries/page-registry.tsx` (`'moduleId:menuId': lazy(...)`) and sidebar/sheet widgets in `src/core/registries/module-widget-registry.tsx`.

## 2. Standard Page Anatomy (`page-kit` + `DataGrid`)

Use `@/core/components/ui/page-kit` primitives to preserve consistent spacing, typography, and `rem` density scaling:

- **Overview / dashboard / mixed-card pages:** use `<PageShell>` + `<PageHeader>` + `<Panel>`.
- **High-density CRUD / list table pages:** use `<WorkspaceTableShell>` (slim 1-line `meta` + `actions` utility bar, optional collapsible `summary`, edge-to-edge `flex-1` workspace) with `<DataGrid fillViewport />`:

```tsx
<WorkspaceTableShell
  meta={<OrgHeaderMeta countLabel={`${totalCount} items`} hasCreateDraft={draft.hasCreateDraft} />}
  actions={
    <>
      <OrgCopyLinkButton onClick={copyDeepLink} />
      <Can I="create" a="Subject">
        <Button size="sm" onClick={openCreate}>New Item</Button>
      </Can>
    </>
  }
>
  <DataGrid fillViewport ... />
</WorkspaceTableShell>
```

### `DataGrid` Conventions
- Import `DataGrid` directly from `@/core/components/ui/data-grid` (`floatingActions = true` by default; `fillViewport` pins the toolbar and pagination bar and keeps `TableHeader` sticky on scroll).
- Clamp page sizes with `clampGridPageSize` (max `100`, default `15`).
- Keep pagination per-feature in module RAM Zustand stores (e.g., `useOrganizationStore`), and debounce search input (`220ms` in `useOrgModulePage`) into `?q=` using `replace: true` while resetting `pageNumber` to `1`.
- Use `DataGridFilter[]` (`select` / `text`) with `applyFilterPatch` (`replace: true` + reset page to `1`).
- For tree/parent pickers (e.g., Organization Units, Positions), exclude self and descendants with `collectDescendantIds` to prevent cycles.

## 3. URL State, Drawers (`Sheet`) & Cross-Page Triggers

- Read URL search params from `props.search` (`WorkspaceSearch` normalized in `nav-model.ts`).
- **History split:**
  - Tabs, filters, search `q`, section switches: `updateSearch(patch, true)` (`replace: true`).
  - Inspect drawer (`inspectId`): `onRowClick={(row) => updateSearch({ inspectId: row.refId }, false)}` (`push`), and close via `updateSearch({ inspectId: undefined }, true)`.
- **Deep-linked create action:** Support `?action=create` by opening the create dialog in `useEffect` and stripping `action` immediately via `updateSearch({ action: undefined }, true)`.

## 4. Forms & IndexedDB Drafts (`useOrgAutoDraft`)

Use `useOrgAutoDraft` (`src/modules/organization/hooks/use-org-draft-form.ts`) wrapping `useAutoDraftForm` for Create/Edit dialogs:
- Isolates drafts into `<draftKey>:create` and `<draftKey>:edit:<refId>` (scoped by tenant, user, and pathname).
- Prevents async server edit queries from overwriting a restored IndexedDB draft.
- Flushes dirty values when closing before debounce (`400ms`) settles.
- Render `<OrgDraftStatusBar draft={draft} />` inside dialogs, and always call `draft.clearAfterSubmit()` on mutation `onSuccess`.
- Use `ConfirmActionDialog` (`org-form-helpers.tsx`) for delete confirmations.

## 5. shadcn/ui, Tailwind v4 Tokens & Responsive Twins

- **Design tokens (`src/index.css`):** Use semantic tokens (`bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `--radius`) and `tabular` classes. Never hardcode tenant hex colors in JSX.
- **Density scaling:** Root font size & `--radius` scale via `applyThemeAndDensityToDOM` (`comfortable` 16px, `normal` 14px, `compact` 12px). Use `rem`-based Tailwind classes so everything scales automatically.
- **UI Primitives & Wrapper Rule:** Always use `shadcn/ui` primitives (`src/core/components/ui/*`). When custom behavior, data fetching, or domain styling is needed, **wrap** the primitive in a reusable wrapper (e.g., `src/core/components/lookups/` or a feature component) rather than editing `src/core/components/ui/*` directly so `shadcn/ui` stays cleanly updatable. When adding new shadcn/ui primitives or blocks, check the connected `shadcn` and `reui` MCP servers and adapt to semantic tokens.
- **Access & boundaries:** Rely on `WorkspaceRoute`'s `AccessGuard` for page access; use `<Can>` from `@casl/react` for inline buttons. Never remove `ContentBoundary` / `WidgetBoundary`.
- **Responsive check:** Verify both desktop (`1440x980`, `hidden lg:flex`) and mobile (`390x844`, `lg:hidden`) render with zero horizontal overflow or console errors.
