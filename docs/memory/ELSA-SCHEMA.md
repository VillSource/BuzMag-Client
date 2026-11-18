---
title: Elsa 3.9 JSON Schema & API Reference
aliases:
  - ELSA-SCHEMA
tags:
  - buzmag
  - elsa
  - workflows
  - memory
status: active
updated: 2026-11-19
---

# Elsa 3.9 JSON Schema & API Memory

Verified against `elsa-workflows/elsa-core@3.9.0` C# source. Code lives in `src/modules/workflows/adapters/`
(`elsa-schema.ts` constants+Zod, `io-adapter.ts` input/output, `workflow-adapter.ts` definition/import/export,
`ui-adapter.ts` React Flow, `api-adapter.ts` REST bodies; barrel `index.ts`). Heavy tree/React Flow logic stays in
`utils/flowchart-mapper.ts`; `utils/workflow-io-helpers.ts` is a re-export facade. See [DECISIONS](DECISIONS.md) ADR-013.

## 1. Serialization rules

- ASP.NET JSON is case-insensitive: read with `readCaseField`; write camelCase. Root `type` is `Elsa.Flowchart | Elsa.Sequence | Elsa.StateMachine`.
- `TypeJsonConverter`: `Type` fields are alias strings (`SerializationTypeOptions`): `Int16 Int32 Int64(Long legacy) Single Object String Boolean Decimal Double ByteArray Guid DateTime DateTimeOffset TimeSpan Stream JSON(ExpandoObject) JsonElement JsonNode JsonObject JsonArray StringDictionary ObjectDictionary StringMap ObjectMap`. Unregistered CLR types serialize as `UnregisteredClrType:...`.
- Storage drivers: wire alias `WorkflowInstanceStorageDriver` / legacy `WorkflowStorageDriver` / `MemoryStorageDriver`; `GET /descriptors/storage-drivers` returns assembly-qualified names (`Elsa.Workflows.WorkflowInstanceStorageDriver, Elsa.Workflows.Core`). Match by short name (`resolveMatchingStorageDriverTypeName`).
- `VersionOptionsJsonConverter`: string `AllVersions|Draft|Latest|Published|LatestOrPublished|LatestAndPublished` or integer. NEVER send `{ isLatest: true }`. Use `normalizeElsaVersionOptions`.
- `ExpandoObjectConverterFactory` is applied to `input` / `variables` dictionaries: send plain JSON objects.
- `PolymorphicObjectConverter` (state persistence) uses `_type`, `_items`, `_island`, `$id`, `$ref`, `$values`.

## 2. Definition model (`WorkflowDefinitionModel` / `SaveWorkflowDefinitionRequest { model, publish }`)

`id, definitionId, tenantId, name, description, version, toolVersion, variables[], inputs[], outputs[], outcomes[], customProperties, isReadonly, isSystem, isLatest, isPublished, options{activationStrategyType, incidentStrategyType, commitStrategyName, usableAsActivity, autoUpdateConsumingWorkflows, activityCategory}, usableAsActivity, root`.

- `InputDefinition`: `{ type, name, displayName, description, category, uiHint, storageDriverType }`. `OutputDefinition`: same minus `uiHint`/`storageDriverType`.
- `VariableDefinition`: `{ id, name, typeName, isArray, value(string|null), storageDriverTypeName }`.
- Activity input property = `ElsaWrappedInput { typeName, expression{type,value}, memoryReference? }`; activity output = `ElsaBoundOutput { typeName, memoryReference{id} }`.
- Connection: `{ source{activity,port}, target{activity,port}, vertices[] }` (default ports `Done` -> `In`).
- Designer metadata: `metadata.designer.position{x,y}`, `size{width,height}`.
- Sequence: ordered `activities[]` (edges derived, not stored). StateMachine: `initialState, states[{id,name,isInitial,isFinal,entry,exit}], transitions[{from,to,sourceState,targetState,order,trigger,condition,action}]`; final state persisted in state `isFinal` + `customProperties.isFinal` + `metadata.isFinal` + root `finalStates/finalStateIds`.

## 3. Expressions (`DefaultExpressionDescriptorProvider`)

`Literal` value=primitive/raw JSON; `Object`/`Json`; `Delegate` (not serializable); `JavaScript`, `Liquid`;
`Variable` value=`{id,name,typeName,value,storageDriverTypeName}`; `Input` value=`InputDefinition` OBJECT
(`{name,displayName,type,description,category,uiHint?,storageDriverType?}`). A bare string for `Input` deserializes to `null`
(use `buildInputExpressionValue`). Unknown syntax => `JsonException`.

## 4. Runtime APIs

| Endpoint | Request | Response |
| :-- | :-- | :-- |
| `POST /workflow-definitions/{id}/execute` | body parsed manually (OpenAPI says none): `{correlationId,name,triggerActivityId,activityHandle,versionOptions,input,variables}` | `{ workflowState }` + headers `x-elsa-workflow-instance-id`, `x-elsa-workflow-cannot-start`, `x-elsa-response`. HTTP 500 on Faulted STILL has `{workflowState}` |
| `GET .../execute` | `input`/`variables` as JSON strings | same |
| `POST .../dispatch` | `{instanceId,correlationId,triggerActivityId,versionOptions,input,channel}` (NO `variables`, NO `name`; default Published) | `{ workflowInstanceId }` |
| `POST /bookmarks/resume` | `{bookmarkId,activityTypeName,workflowInstanceId,correlationId,input}` | none |
| `GET /workflow-instances/{id}` | - | `WorkflowInstanceModel{workflowState}` |
| `PUT /workflow-definitions/import` | `WorkflowDefinitionModel` | `LinkedWorkflowDefinitionModel` |
| `GET .../{id}/export` | `VersionOptions` query | definition JSON |

`workflowState.input` keeps ONLY inputs whose definition has `storageDriverType` = `WorkflowInstanceStorageDriver` or `WorkflowStorageDriver`
(`WorkflowStateExtractor.GetPersistableInput`); others exist in memory only (`getInput`). `workflowState.output` holds declared outputs.
Status: `Running|Finished`; SubStatus: `Pending|Executing|Suspended|Finished|Cancelled|Faulted|Interrupted`.

## 5. Adapter cheat sheet

- Import/Paste JSON: `parseElsaWorkflowJson` (accepts model, `{model,publish}`, `{workflowDefinition}`, bare root) -> `{model, draft, warnings}`; `prepareWorkflowImportPayload` for `/import`.
- Export: `exportWorkflowToElsaJson(draft,{nodes,edges,wrapAsSaveRequest})`; save: `draftToSaveWorkflowRequest`.
- Run: `buildExecuteRequestBody`/`buildDispatchRequestBody`/`buildResumeBookmarkBody`; results: `parseExecuteResponse`, `extractWorkflowOutputs`, `buildOutputResultEntries`.
- UI: `elsaUiAdapter.draftToReactFlow`, `syncNodesToTree`, `syncStateNodesToDraft`, `layout.*`, `telemetry`.
