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

## LL-007: Elsa FastEndpoints OpenAPI `GET` Body & Collided `Request`/`Response` Schemas

- **Symptom**: Calling Kubb-generated Elsa `/api/v1/elsa/*` clients directly throws `TypeError: Missing path parameter`, `Request with GET/HEAD method cannot have body`, or Zod `responseSchema` validation errors.
- **Root Cause**: Elsa's `.NET` FastEndpoints emits `requestBody` on `GET`/`DELETE` routes, omits route `parameters` on `{definitionId}`/`{id}` endpoints, and collides inner `Request`/`Response` DTO names across endpoints.
- **Prevention**: Keep `normalizeElsaRequestConfig` in `src/api/client.ts` (extracting `{param}` tokens from `body`/`path`, converting `GET`/`DELETE` body fields to `query`, normalizing `*/*` content-types, and setting `validate: false` on `/api/v1/elsa/`), and normalize responses in `src/lib/workflows/elsa-*-parsers.ts`.

## LL-008: Elsa 3 `Input<T>` Variable Binding Requires `expression` (Not Bare `memoryReference`)

- **Symptom**: Binding an activity input to a variable via `{ typeName, memoryReference: { id } }` (without `expression`) disappears after saving and reloading the workflow from Elsa 3 backend.
- **Root Cause**: Elsa 3's `InputJsonConverter<T>.Read` requires `expression.type` (returning `null` when missing). For `Variable` expressions, `DefaultExpressionDescriptorProvider.CreateVariableDescriptor` deserializes `expression.value` as a JSON-stringified `Variable` object (`{ id, name, typeName }`), whereas Elsa's `InputJsonConverter.Write` re-emits `expression.value` as a JSON object on reload. Only `Output<T>` uses bare `memoryReference: { id }`.
- **Prevention**: Always serialize wrapped `Input<T>` as `{ typeName, expression: { type, value } }` in `src/lib/workflows/elsa-expression-codec.ts` (for `Variable`, `value` is `JSON.stringify({ id, name, typeName })`; for unwrapped `variable-picker` inputs like `SetVariable.Variable`, store `{ id, name, typeName }` directly), and accept both stringified JSON and object shapes when decoding `expression.value`.

## LL-009: Base UI `render={...}` Triggers Require Forwarding All Rest Props & `ref`

- **Symptom**: Clicking a custom component passed to Base UI `PopoverTrigger render={<MyTrigger />}` (or `MenuTrigger`/`DialogTrigger`) does nothing and the popup never opens.
- **Root Cause**: `@base-ui/react` injects `ref`, `onClick`, `onPointerDown`, `aria-controls`, and data attributes into the element passed to `render={...}`. If the custom component does not spread `...rest` (including `ref`) onto its underlying DOM/Button element — or overwrites `onClick={undefined}` — Base UI's trigger handlers are dropped.
- **Prevention**: Always extend the underlying element's props (e.g. `React.ComponentProps<typeof Button>`), spread `{...buttonProps}` onto the rendered element, and never pass `onClick={undefined}` when rendered via `PopoverTrigger`.

## LL-010: Base UI `<Select>` Displays Raw `value` (UUIDs / Enum Keys) Without `items` Prop

- **Symptom**: Base UI `<Select>` triggers display raw UUIDs (`019dc31e-...`), raw enum codes (`UPFRONT_YEARLY`, `FIXED_WEEKLY`), or sentinel values (`__all__`) instead of human-readable option labels.
- **Root Cause**: Unlike Radix Select (which reads `<SelectItem>` text content from the DOM), `@base-ui/react`'s `<SelectValue />` renders the raw `value` unless `<Select items={Record<value, label>} />` is passed or a custom render function is provided.
- **Prevention**: Always use `LabeledSelect` (`src/components/shared/labeled-select.tsx`) for static/small option lists or `OrgLookupSelect` / `OptionSelect` for searchable entity lookups instead of raw `<Select>` + `<SelectValue />`.

## LL-011: Elsa StateMachine Cancels Competing Transition Triggers (Do Not Treat Any Slot Record as Executed)

- **Symptom**: On the workflow running view, an untaken competing transition (e.g., `Bypass`) renders green (`Executed`) alongside the real path (`Submit`).
- **Root Cause**: Elsa schedules triggers for all outbound transitions of the active state concurrently and marks losing triggers `Canceled` when one transition fires. `resolveTransitionExecFlags` in `src/lib/workflows/elsa-statemachine-serializer.ts` checked `Boolean(trigExec) || Boolean(actExec)` (ignoring `status`) and fell back to `Boolean(srcExec && dstExec)` even when slots existed.
- **Prevention**: When a transition has `trigger` or `action` slots, derive `isExecutedPath` strictly from `Completed`/`Faulted` slot status (and `isActiveRunningPath` from `Running`), never from mere record presence or `srcExec && dstExec`. Only fall back to endpoint execution state for slot-less transitions.

## LL-012: Elsa Overlay Priority (`Completed` > `Canceled`) & Avoid `structuredClone()` on Graph Data With Callbacks

- **Symptom**: (1) A StateMachine transition that was canceled on earlier loop cycles and later completed renders dimmed as `Not visited`; (2) enriching a React Flow graph with `structuredClone()` after attaching `edge.data.onSelectEdge` throws `DOMException: DataCloneError` and triggers the route error boundary.
- **Root Cause**: (1) `STATUS_PRIORITY` previously ranked `Canceled (2) > Completed (1)` in `src/lib/workflows/elsa-instance-parsers.ts`, overwriting a real completion with an earlier cancellation; (2) `structuredClone()` cannot clone function properties attached to React Flow node/edge `data`.
- **Prevention**: Always rank `Completed` above `Canceled`, track separate `completedCount`/`canceledCount`/`isActivelyBookmarked` counters, and use shallow structural copying (`cloneGraphForInspect`) instead of `structuredClone()` once callback functions are present on graph objects.

## LL-013: Base UI menu timing in interaction tests

- **Symptom**: Avatar and navigation tests intermittently could not find a menu item after clicking its trigger.
- **Root Cause**: A click can finish before the menu portal exposes its items, or before the previous menu has unmounted.
- **Prevention**: Await the target with `findByRole("menuitem", { name })`. Before reopening a menu, wait for the previous popup to leave the document and keep the callback assertions.

## LL-014: Long Studio API values in select popups

- **Symptom** Long identifiers fit the inspector but were clipped in open select menus.
- **Root Cause** Base UI portals options outside the inspector and the item text wrapper defaults to no wrapping and no shrinking.
- **Prevention** Scope wrapping to both the inspector and popup item text. Check scrollWidth against clientWidth with the menu open and an unbroken type name.

## LL-015: Scrolling within the app shell

- **Symptom** Long approval lists and review stages were clipped below the fold.
- **Root Cause** The fixed-height shell hides overflow and the route lacked a scrollable child. Standalone previews used browser scrolling and masked the issue.
- **Prevention** Give full-page content a min-h-0 flex-1 overflow-y-auto wrapper. Verify the last row and horizontal fit inside the constrained shell, including mobile loading states.
