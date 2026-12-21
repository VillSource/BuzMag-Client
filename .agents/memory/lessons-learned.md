# Lessons Learned & Project Pitfalls

> Persistent problem -> root cause -> prevention memory for `BuzMag-Client`.
> Check this log before debugging recurring issues. Append a concise `[LL-NNN]` entry whenever a non-trivial bug, lint trap, or library quirk is solved.

---

## LL-001: Base UI (`@base-ui/react` / `base-nova`) Differs From Radix UI
- **Symptom**: Using Radix-style `asChild` props or assuming Radix `Dialog`/`Drawer` header alignment breaks types or layout.
- **Root Cause**: This project uses `@base-ui/react` + `@shadcn/react` (`style: "base-nova"` in `components.json`), not Radix primitives. `DrawerHeader` centers text on `swipe-axis="y"` by default.
- **Prevention**:
  - Check the target component's prop types in `src/components/ui/<name>.tsx` only when unsure of Base UI `render` prop signatures (never edit the file).
  - For left-aligned mobile drawer headers, pass `className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left"` on `DrawerHeader` (see `src/components/files/file-details-sheet.tsx`).

## LL-002: Responsive `Dialog`/`Drawer` Components Hitting Complexity or Line Limits
- **Symptom**: Implementing desktop `Dialog`/`Sheet` + mobile `Drawer` inline inside a single component triggers `eslint/max-lines` (`> 250`), `eslint/max-lines-per-function` (`> 100`), or `sonarjs/cognitive-complexity` (`> 15`).
- **Root Cause**: Duplicating form fields, action handlers, and conditional header/footer JSX across both desktop and mobile branches doubles branch complexity.
- **Prevention**: Extract shared inner content into focused subcomponents (`<FeatureBody />`, `<FeatureFooter />`) or wrap children inside a thin responsive container like `ChatResponsiveModal` / `ChatResponsivePanel` so desktop/mobile branching stays flat (`depth <= 2`).

## LL-003: Kubb Regeneration Wipes Manual Changes Inside `src/api/generated/`
- **Symptom**: Custom auth headers, data transforms, or manual type tweaks inside `src/api/generated/**` disappear after `pnpm api:sync`.
- **Root Cause**: `kubb.config.ts` sets `output.clean: true`, deleting and recreating `src/api/generated/**` on every run.
- **Prevention**: Keep auth/transport config in `src/api/client.ts` and response normalization/parsing in `src/lib/<feature>/*-api-parsers.ts`. Never edit `src/api/generated/**`.

## LL-004: Avoid Crawling `src/api/generated/` and `src/components/ui/`
- **Symptom**: Broad directory listings or recursive `grep` across `src/` return thousands of generated lines, burning excessive tokens and degrading context focus.
- **Root Cause**: `src/api/generated/` spans 34 OpenAPI tag groups across `clients/`, `hooks/`, `types/`, and `zod/`, plus 63 `shadcn/ui` files in `src/components/ui/`.
- **Prevention**: Read `.agents/memory/codebase-map.md` first to locate the exact tag folder or primitive name, then inspect only the specific file required.

## LL-005: Organization Lookup Endpoints Cap `PageSize` at `100`
- **Symptom**: Legal Entity and other Organization lookup dropdowns render empty (`0` options) and cannot be selected on Cost Centers, Units, or Positions pages.
- **Root Cause**: The backend enforces `pageSize` between `1` and `100` on `/api/v1/organizations/lookup/*` endpoints (returning HTTP 400 validation errors when `PageSize > 100`). Additionally, Base UI `Select` expects `null` (not `""`) when unselected with no empty option item.
- **Prevention**: Keep `LOOKUP_PAGE_SIZE <= 100` in `src/hooks/use-org-lookups.ts` (and verify OpenAPI `PageSize` constraints in generated Zod schemas), and pass `null` to Base UI `Select` when no empty option is configured.

## LL-006: Untyped `unknown` Kubb Responses on People Lookup & Enum Endpoints
- **Symptom**: Kubb generates `TData = unknown` for `/api/v1/people/lookup/*` and `/api/v1/people/enum/*`, causing TypeScript errors or empty dropdowns if callers assume `query.data.items` directly.
- **Root Cause**: Those OpenAPI endpoints omit an explicit `200` response schema in the upstream spec, so Kubb types their return payload as `unknown`.
- **Prevention**: Normalize untyped lookup/enum payloads through `parseUnifiedOptions(raw, fallback)` in `src/lib/people/people-api-parsers.ts` (handling both `{ items: [...] }` and direct array responses while keeping `PageSize <= 100`).
