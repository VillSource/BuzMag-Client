---
title: BuzMag Engineering Learnings
aliases:
  - BuzMag Gotchas
  - Learnings Log
tags:
  - buzmag
  - memory
  - learnings
  - debugging
status: active
updated: 2026-11-18
---

# Engineering Learnings & Gotchas

Curated technical discoveries from building and verifying BuzMag. Review relevant entries before modifying Kubb queries, `useOrgAutoDraft`, URL filters, or Vite/CDP tooling. Back to [Living Memory](MEMORY.md).

---

### LRN-001: Kubb Query Keys Omit Tenant, Language, and User
- **Symptom / Risk:** Calling Kubb's generated `useSearchLegalEntities()` hook directly caches under `[{ url: '/api/v1/organizations/legal-entities' }, query]`, leaking Tenant A's rows to Tenant B after switching tenants or impersonation.
- **Fix / Rule:** Never call raw Kubb `use*` query hooks in multi-tenant pages. Always pass `*QueryOptions(...)` into `scopedQueryOptions(scope, ...)` inside `useQuery(...)`, and invalidate via `useOrgInvalidate()` (which predicates on the `{ url }` key segment).
- **Where:** [use-org-query.ts](../../src/modules/organization/hooks/use-org-query.ts)

### LRN-002: Server Edit Hydration vs. IndexedDB Draft Race
- **Symptom / Risk:** When opening an Edit dialog, `detailQuery` resolves asynchronously from the API and would overwrite unsaved edits restored from IndexedDB unless guarded.
- **Fix / Rule:** `useOrgAutoDraft` sets `enabled: open && isEditReady`, isolates `<draftKey>:create` vs `<draftKey>:edit:<refId>`, tracks `restoredKeyRef`, skips server hydration when a draft was already restored/saved, and flushes dirty values on dialog close if closing before the 400ms debounce finishes.
- **Where:** [use-org-draft-form.ts](../../src/modules/organization/hooks/use-org-draft-form.ts)

### LRN-003: Debounced Search (`?q=`) Must Reset Pagination to Page 1
- **Symptom / Risk:** Typing a search keyword while sitting on Page 3 produces empty results if `pageNumber` stays `3` in the RAM Zustand store.
- **Fix / Rule:** `useOrgModulePage` debounces local `keyword` input by `220ms`, commits `{ q: trimmed || undefined }` via `replace: true`, and resets `pageNumber: 1` simultaneously (same for `applyFilterPatch`).
- **Where:** [use-org-module-state.ts](../../src/modules/organization/hooks/use-org-module-state.ts)

### LRN-004: Cross-Module Create Links (`?action=create`) Need Immediate URL Cleanup
- **Symptom / Risk:** Navigating from Legal Entities to Cost Centers with `?legalEntityRefId=...&action=create` opens the Create modal, but leaving `action=create` in the URL re-triggers the modal on Back/refresh.
- **Fix / Rule:** Consume `search.action === 'create'` inside `useEffect`, reset editing state, open the dialog, and immediately call `updateSearch({ action: undefined }, true)`.
- **Where:** [legal-entities-page.tsx](../../src/modules/organization/pages/legal-entities-page.tsx)

### LRN-005: Vite `--configLoader native` & TypeScript 7 Paths
- **Symptom / Risk:** Standard Vite config bundling fails or complains when loading TypeScript + `@tailwindcss/vite` on newer Node/TS 7 setups, and `baseUrl` in `tsconfig.json` triggers TS 7 deprecation errors.
- **Fix / Rule:** Keep `"paths": { "@/*": ["./src/*"] }` without `baseUrl` in `tsconfig.json`, run Node 22.6+ (Node 24 recommended), and invoke Vite with `--configLoader native` as wired in `package.json`.
- **Where:** [package.json](../../package.json), [tsconfig.json](../../tsconfig.json)

### LRN-006: Browser Profiles or Screenshots Inside Repo Cause Endless Vite HMR Reloads
- **Symptom / Risk:** Pointing headless Chrome `--user-data-dir` or writing screenshots inside the repo triggers Vite's file watcher in an infinite reload loop.
- **Fix / Rule:** Keep Chrome CDP profiles in `$env:TEMP\buzmag-cdp`, and preserve `vite.config.ts` watcher ignores (`**/.chrome-*/**`, `**/shots/**`, `**/.npm-cache/**`, `**/dist/**`).
- **Where:** [vite.config.ts](../../vite.config.ts), [Verification Reference](../../skills/buzmag-project/references/verification.md)

### LRN-007: Targeted Inspection of Kubb Outputs Beats Full-Tree Reading
- **Symptom / Risk:** `openapi/v1.json` and `src/core/api/generated/` span 27 OpenAPI tag folders; scanning them floods the context window and degrades coding accuracy.
- **Fix / Rule:** List only directory names inside `src/core/api/generated/hooks/` and read the exact operation hook/type/zod schema needed for the target tag. Exclude `src/core/api/generated/` and `openapi/` from Obsidian indexing via `.obsidian/app.json`.
- **Where:** [Kubb & Data Skill](../../skills/buzmag-kubb-data/SKILL.md), [.obsidian/app.json](../../.obsidian/app.json)

### LRN-008: Elsa FastEndpoints OpenAPI `GET` RequestBody & Schema Name Collisions
- **Symptom / Risk:** Elsa v3 endpoints in `openapi/v1.json` declare `requestBody` (`#/components/schemas/Request`) on `GET` routes without `parameters` (`in: "path"` / `in: "query"`), emit `204` on `GET` routes that actually return JSON, and share short schema names (`Request`, `Response`) across different endpoints. Calling raw Kubb `GET` hooks with `{ body }` leaves `{definitionId}` / `{id}` uninterpolated and drops query filters.
- **Fix / Rule:** Keep `src/core/api/generated/*` untouched and wrap Elsa calls in `src/modules/workflows/api/elsa-api.ts` using `@/core/utils/kubb-client` (`client({ method: 'GET', url, path, query })`) plus strongly-typed response envelopes from `src/modules/workflows/types/elsa.types.ts` and `scopedWorkflowQueryOptions`. Note also that Elsa pagination `Page` is 0-based (`Math.max(0, pageNumber - 1)`).
- **Where:** [elsa-api.ts](../../src/modules/workflows/api/elsa-api.ts), [elsa.types.ts](../../src/modules/workflows/types/elsa.types.ts)

### LRN-009: Elsa Studio CSS Grid Sizing, Nested `LabeledGroupNode` & Variable Expression Payloads
- **Symptom / Risk:** (1) A CSS Grid workspace without `grid-rows-[minmax(0,1fr)]` and `min-h-0 overflow-hidden` expands row height to the full activity palette height, breaking side-panel `ScrollArea` scrolling and pushing React Flow off-screen. (2) Hydrating `ReactFlow` before `activeDefinition` and `autoDraft.status !== 'loading'` settle causes `fitView` to lock onto an initial empty stub or race IndexedDB drafts. (3) Elsa v3 `Variable` input expressions expect the full `Variable` object (`{ id, name, typeName, value, storageDriverTypeName }`) inside `expression.value` rather than a plain name string, and exported Elsa JSONs use PascalCase top-level fields (`DefinitionId`, `Root`, `Variables`).
- **Fix / Rule:** Wait for `autoDraft.status !== 'loading'` and server hydration (`isHydrated`) before mounting `<ReactFlow minZoom={0.15} elevateNodesOnSelect={false}>`, trigger `fitView` via `useNodesInitialized()` without putting `nodesInitialized` in the `setNodes` effect deps, map nested `Elsa.FlowNode` / `Elsa.For` / `Elsa.If` embedded slots onto `LabeledGroupNode` subflows (`parentId` + `extent: 'parent'`), and serialize Variable bindings as Elsa `Variable` objects.
- **Where:** [workflow-editor-page.tsx](../../src/modules/workflows/pages/workflow-editor-page.tsx), [flowchart-mapper.ts](../../src/modules/workflows/utils/flowchart-mapper.ts), [labeled-group-node.tsx](../../src/modules/workflows/components/labeled-group-node.tsx)

### LRN-010: React Flow Child-Click Zoom-Out Guard & Multi-Workflow Local Draft Conflict Flow
- **Symptom / Risk:** Including `selectedNodeId` in the `draft -> setNodes` effect rebuilds the `nodes` array on every click, toggling `useNodesInitialized()` and re-running `fitView` so clicking a small child node inside a group container zooms the viewport all the way out. Additionally, storing a single global Studio draft loses unsaved edits when switching between `new` and existing workflows (`wf-000001`), or silently overwrites them when the server publishes a newer version.
- **Fix / Rule:** Keep `selectedNodeId` updates in a lightweight `setNodes((prev) => ...)` selection sync separate from `draft -> ReactFlow` rebuilding, gate one-shot `fitView` with `lastFittedTickRef` (without passing bare `fitView` on `<ReactFlow>`), persist Studio panel visibility in `useWorkflowsStore` (`buzmag.workflows.prefs`), store multi-workflow drafts per `(tenant, user, workflowKey)` in `workflow-local-drafts.ts`, guard navigation via `useBlocker`, and compare `serverLatest.id` vs `acknowledgedServerVersionId` to let users pick between keeping their local draft or rendering the new server version.
- **Where:** [workflow-editor-page.tsx](../../src/modules/workflows/pages/workflow-editor-page.tsx), [workflow-local-drafts.ts](../../src/modules/workflows/utils/workflow-local-drafts.ts), [definitions-page.tsx](../../src/modules/workflows/pages/definitions-page.tsx), [use-workflows-store.ts](../../src/modules/workflows/stores/use-workflows-store.ts)

### LRN-011: Elsa 3.9 Sequence Array Ordering, State Machine Normalization & Transition Selection Isolation
- **Symptom / Risk:** (1) `Elsa.Sequence` has no `connections[]` array—execution order is strictly the `activities[]` array index, including when top-level sequence steps are nested `LabeledGroupNode` containers (`Elsa.If`, `Elsa.ForEach`). (2) Code-first and Studio-exported `Elsa.StateMachine` definitions vary between `from`/`to` vs `sourceState`/`targetState`, root `transitions` vs per-state `state.transitions`, and string `event` vs `Elsa.Event` trigger objects; renaming a state also breaks outbound/inbound transitions and `initialState` unless cascaded. (3) Coupling `selectedTransitionId` to the `draft -> setEdges` rebuild effect resets viewport zoom just like `selectedNodeId`.
- **Fix / Rule:** Synthesize derived non-deletable vertical `Prev`/`Next` edges in `draftStateToReactFlow` for `workflowKind === 'sequence'` (also giving top-level `LabeledGroupNode` steps `Prev`/`Next` handles), normalize all `Elsa.StateMachine` variants in `normalizeStateMachineData` while emitting canonical `states[]` + `transitions[]` on save, cascade state renames via `renameStateInDraft`, guard old IndexedDB drafts with `ensureDraftState`, and keep `selectedTransitionId` in its own lightweight `setEdges` selection sync effect.
- **Where:** [flowchart-mapper.ts](../../src/modules/workflows/utils/flowchart-mapper.ts), [workflow-editor-page.tsx](../../src/modules/workflows/pages/workflow-editor-page.tsx), [elsa-transition-edge.tsx](../../src/modules/workflows/components/elsa-transition-edge.tsx), [state-property-form.tsx](../../src/modules/workflows/components/state-property-form.tsx)

### LRN-012: Elsa 3 Workflow I/O Contracts (`UIHint` Casing) & Dual-Format Run Execution
- **Symptom / Risk:** (1) Generic camel/Pascal helper `readCaseField(obj, 'uiHint')` only capitalizes character `0` (`UiHint`), missing C# Elsa JSON payloads serialized as `UIHint`. (2) `LinkedWorkflowDefinitionSummary` list items omit `inputs[]` and `outputs[]`, so clicking Run from Definitions row actions lacks typed form metadata unless the full definition is queried when `inputs` props are omitted. (3) Inferring `isFinal = true` on State Machine states solely from `outboundCount === 0` mislabels newly created normal states as Final.
- **Fix / Rule:** Explicitly check `rec['UIHint']` alongside `readCaseField(rec, 'uiHint')` in `normalizeInputDefinitions`; project `isFinal` strictly from `Boolean(st.isFinal)`; and in `WorkflowExecuteDialog`, lazily fetch `workflowDefinitionByDefinitionIdQueryOptions` when `inputs` aren't supplied while synchronizing the `UI Form` and `JSON Payload` tabs via `workflow-io-helpers.ts`.
- **Where:** [flowchart-mapper.ts](../../src/modules/workflows/utils/flowchart-mapper.ts), [workflow-io-helpers.ts](../../src/modules/workflows/utils/workflow-io-helpers.ts), [workflow-input-output-panel.tsx](../../src/modules/workflows/components/workflow-input-output-panel.tsx), [workflow-execute-dialog.tsx](../../src/modules/workflows/components/workflow-execute-dialog.tsx)

### LRN-013: State Machine `isFinal` Persistence Across Elsa Round-Trips & Local Draft Clear Race
- **Symptom / Risk:** (1) When saving or publishing an `Elsa.StateMachine` definition, the Elsa backend can drop or default top-level `isFinal` on `states[]`, causing `modelToDraftState(savedModel)` to overwrite Final states back to Normal immediately on save. (2) Clicking Save Draft or Publish within the 400ms IndexedDB auto-save debounce (or while `saveLabelsMut` / `clearCurrentLocalDraft` is awaiting) allows the pending timer or an in-flight IndexedDB write to recreate the local draft after deletion and leave `Local draft` / `Local Drafts` stale.
- **Fix / Rule:** Persist `isFinal` redundantly across `st.isFinal`, `st.customProperties.isFinal`, `st.metadata.isFinal`, `root.customProperties.{finalStates,finalStateIds}`, `root.metadata.{finalStates,finalStateIds}`, and `model.customProperties.{finalStates,finalStateIds}` in `buildSaveWorkflowRequest`, and hydrate from all sources in `normalizeStateMachineData` while stripping shadow keys from clean Studio state. For local drafts, serialize per-key IndexedDB mutations in `workflow-local-drafts.ts`, cancel pending timers and bump `localDraftEpochRef` on `saveMut.onMutate` / `onSuccess` while gating auto-save on `!isSavingWorkflow`, and synchronously clear both `workflowLocalDraftEntryQueryKey` and `workflowLocalDraftsQueryKey` caches before invalidating.
- **Where:** [flowchart-mapper.ts](../../src/modules/workflows/utils/flowchart-mapper.ts), [workflow-local-drafts.ts](../../src/modules/workflows/utils/workflow-local-drafts.ts), [workflow-editor-page.tsx](../../src/modules/workflows/pages/workflow-editor-page.tsx), [definitions-page.tsx](../../src/modules/workflows/pages/definitions-page.tsx)

### LRN-014: Elsa 3.9 Execute Response Wrapper (`workflowState`), Input Persistence (`StorageDriverType`), `versionOptions` & `Input` Expression Format
- **Symptom / Risk:** (1) `POST /api/v1/elsa/workflow-definitions/{definitionId}/execute` returns `{ workflowState: { id, status, subStatus, incidents, bookmarks, input, output } }`, so reading top-level `workflowInstanceId`/`status`/`output` produced `undefined`/`null` in the immediate Run result card. (2) Omitting `versionOptions` defaults Elsa's `/execute` and `/dispatch` endpoints to `VersionOptions.Published`, executing stale versions without newly saved draft `inputs[]`. (3) `WorkflowStateExtractor.GetPersistableInput` only persists inputs into `workflowState.input` when declared in `workflow.Inputs` with `WorkflowInstanceStorageDriver` (or legacy `WorkflowStorageDriver`), and `TypeJsonConverter.Write` returns the short alias `'WorkflowInstanceStorageDriver'` while `/descriptors/storage-drivers` emits the assembly-qualified name. (4) Elsa 3.9 `DefaultExpressionDescriptorProvider.CreateInputDescriptor` deserializes `{ type: 'Input', value }` as an `InputDefinition` object (`name`, `displayName`, `type`, `storageDriverType`, ...), causing bare name strings to fail silently and evaluate to `null` at runtime.
- **Fix / Rule:** Normalize `/execute` (`{ workflowState }` and flat envelopes), `/dispatch`, and `/workflow-instances/{id}` responses in `elsa-api.ts`; expose `versionOptions` on `WorkflowExecuteDialog` (defaulting `'Published'` when published, `'Latest'` in unpublished Editor drafts, or `'LatestOrPublished'`); match storage-driver aliases (`WorkflowInstanceStorageDriver`, `WorkflowStorageDriver`, `MemoryStorageDriver`) in `workflow-io-helpers.ts`; serialize `{ type: 'Input', value }` via `buildInputExpressionValue` / `syncActivitiesInputRefs` across Studio property forms and `buildSaveWorkflowRequest`; and display both persisted inputs and returned outputs in the Execute result card.
- **Where:** [elsa-api.ts](../../src/modules/workflows/api/elsa-api.ts), [elsa.types.ts](../../src/modules/workflows/types/elsa.types.ts), [workflow-io-helpers.ts](../../src/modules/workflows/utils/workflow-io-helpers.ts), [flowchart-mapper.ts](../../src/modules/workflows/utils/flowchart-mapper.ts), [workflow-execute-dialog.tsx](../../src/modules/workflows/components/workflow-execute-dialog.tsx), [activity-property-form.tsx](../../src/modules/workflows/components/activity-property-form.tsx), [transition-property-form.tsx](../../src/modules/workflows/components/transition-property-form.tsx), [instance-execution-viewer.tsx](../../src/modules/workflows/components/instance-execution-viewer.tsx)

### LRN-015: Monaco Vite 8 Bundling & Elsa Type-Definitions OpenAPI Spec Quirk
- **Symptom / Risk:** (1) Importing `monaco-editor/esm/vs/.../*.worker?worker` directly in Vite 8 / Rolldown fails because `monaco-editor`'s `exports` map does not expose `?worker` subpaths, whereas `loader.config({ monaco })` already bundles Monaco workers via `new URL(...)`. (2) In `monaco-editor@0.57.0`, `monaco.languages.typescript` is deprecated/undefined at runtime (`TypeError: can't access property "javascriptDefaults", monaco.languages.typescript is undefined`); the live API is `monaco.typescript.javascriptDefaults`. (3) `POST /api/v1/elsa/scripting/javascript/type-definitions/{workflowDefinitionId}` in `openapi/v1.json` omits the `{workflowDefinitionId}` path parameter and declares `204` despite streaming raw `text/plain` `.d.ts` declarations.
- **Fix / Rule:** Configure `@monaco-editor/react` with `loader.config({ monaco: monacoEditor })` without manual `?worker` imports, read `javascriptDefaults` from `monaco.typescript ?? monacoEditor.typescript`, and call `elsaJsTypeDefinitionsQueryOptions` via `client` with `path: { workflowDefinitionId }`, `responseType: 'text'`, and `headers: { Accept: 'text/plain' }`.
- **Where:** [code-editor.tsx](../../src/core/components/code-editor/code-editor.tsx), [elsa-api.ts](../../src/modules/workflows/api/elsa-api.ts), [use-elsa-js-types.ts](../../src/modules/workflows/hooks/use-elsa-js-types.ts)

### LRN-016: Base UI `Combobox`/`Select` Inside Radix `Dialog`/`Sheet` (`FloatingPortal` `null` & Capture-Phase `Escape`)
- **Symptom / Risk:** (1) Passing `container={null}` (instead of `undefined`) to Base UI's `FloatingPortal` suppresses rendering the popup outside dialogs. (2) Portaling a searchable `Combobox` to `document.body` while inside a Radix `Dialog`/`Sheet` triggers Radix `FocusScope` focus-stealing and `react-remove-scroll` pointer blocking; additionally, Base UI `ComboboxPopup` sets `role="dialog"`, so `.closest('[role="dialog"]')` cannot safely distinguish Radix modals. (3) Radix `DismissableLayer` registers `keydown` (`Escape`) in capture phase (`{ capture: true }`), dismissing the parent `Dialog`/`Sheet` before Base UI's `useDismiss` can close the open dropdown.
- **Fix / Rule:** Always pass `undefined` (never `null`) when no custom portal container is needed; tag `DialogContent`/`SheetContent` with `data-slot="dialog-content"` / `data-slot="sheet-content"` so `useModalPortalContainer` resolves the enclosing modal accurately; and guard `onEscapeKeyDown` in `dialog.tsx` / `sheet.tsx` with `hasOpenFloatingPopup()` (`src/core/components/ui/floating-layer.ts`). Note also that `ComboboxTrigger` sets `tabIndex={-1}` when no `ComboboxInput` is mounted, so non-searchable compact mode (`<= 5` options) delegates to `@base-ui/react/select`.
- **Where:** [floating-layer.ts](../../src/core/components/ui/floating-layer.ts), [combobox.tsx](../../src/core/components/ui/combobox.tsx), [select.tsx](../../src/core/components/ui/select.tsx), [dialog.tsx](../../src/core/components/ui/dialog.tsx), [sheet.tsx](../../src/core/components/ui/sheet.tsx)

### LRN-017: Radix `ScrollArea` Inside Bottom `SheetContent` & `TabsContent` Flex Containment
- **Symptom / Risk:** (1) A bottom `SheetContent` styled only with `max-h-[88dvh]` (without an explicit `height` or `overflow-hidden`) causes Radix `<ScrollArea className="min-h-0 flex-1">` (`Viewport` `size-full`) to resolve `height: 100%` against an indefinite flex box, expanding or clipping modules below the fold without scrolling. (2) Adding unconditional `flex` onto Radix `<TabsContent>` overrides HTML `[hidden] { display: none; }` on inactive tabs. (3) Radix `ScrollAreaViewport`'s internal `display: table` wrapper can defeat `min-w-0` grid truncation on narrow mobile viewports.
- **Fix / Rule:** Keep `overflow-hidden` on `sheetVariants` (`side="bottom"`), give `MobileMoreSheet` a bounded steady height (`h-[82dvh] max-h-[88dvh]`), gate flex layout on `<TabsContent>` via `data-[state=active]:flex data-[state=inactive]:hidden`, and pass `viewportClassName="overscroll-contain [&>div]:!block"` to `ScrollArea`.
- **Where:** [sheet.tsx](../../src/core/components/ui/sheet.tsx), [mobile-more-sheet.tsx](../../src/core/components/shell/mobile/mobile-more-sheet.tsx)
