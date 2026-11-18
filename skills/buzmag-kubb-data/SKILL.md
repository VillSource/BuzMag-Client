---
name: buzmag-kubb-data
description: "Use when integrating OpenAPI endpoints, modifying kubb.config.ts, using generated TanStack Query hooks/Zod schemas, scoping multi-tenant query keys, invalidating caches, or working with BuzMag's dev mock backend vs live HTTP API switch."
compatibility: "Agent Skills open standard. Tailored for Kubb v5 + TanStack Query v5 + Zod v4 + Axios."
---

# BuzMag Kubb & Data-Driven API Skill

Use this skill for all OpenAPI codegen, server-state fetching, mutations, Zod validation, and mock-vs-live API behavior in BuzMag.

## 1. Anti-Crawl & Codegen Guardrails

- **Never hand-edit `src/core/api/generated/*`.** Regenerate from `./openapi/v1.json` with `npm run api:generate` (`kubb generate`).
- **Never bulk-scan `openapi/v1.json` or `src/core/api/generated/`.** List tag folders in `src/core/api/generated/hooks/` and read only the exact operation file needed (e.g., `hooks/legalEntities/useSearchLegalEntities.ts`).
- **Config (`kubb.config.ts`):** Uses `@kubb/adapter-oas` -> `pluginTs` (`types/`), `pluginZod` (`zod/`), `pluginClient` (`clients/`, `importPath: '@/core/utils/kubb-client'`), and `pluginReactQuery` (`hooks/`), grouped by OpenAPI `tag`.

## 2. Transport & Clean URL Context

All Kubb clients call `client` in `src/core/utils/kubb-client.ts`, which interpolates `{pathParam}` placeholders and forwards to `httpClient` (`src/core/utils/http-client.ts`).
`httpClient` automatically injects headers on every request:
- `Authorization: Bearer <token>` (OIDC sessionStorage)
- `Accept-Language` (`useShellConfigStore.language`)
- `X-Tenant-ID` (`useShellConfigStore.tenantId`)
- `X-Impersonate-User` (`useShellConfigStore.impersonatedUserId`)
- `X-Client: buzmag-shell`

Never put tenant, locale, or auth tokens in URL route segments or query strings.

## 3. Mandatory Tenant Query Isolation (`scopedQueryOptions`)

Kubb generates query keys shaped like `[{ url: '/api/v1/organizations/legal-entities' }, query]`, which **do not include** tenant, language, or effective user. Calling a raw Kubb `useSearch*` hook directly in a multi-tenant page risks serving another tenant's cache after switching tenant or impersonation.

**Required pattern:**
1. Obtain scope from `useOrgScope()` (or an equivalent core/module scope hook returning `{ tenantId, language, effectiveUserId }`).
2. Compose with Kubb `*QueryOptions` via `scopedQueryOptions`:

```ts
const scope = useOrgScope();
const listQuery = useQuery(
  scopedQueryOptions(
    scope,
    searchLegalEntitiesQueryOptions({
      query: { PageNumber: pageNumber, PageSize: clampGridPageSize(pageSize), Keyword: keyword || undefined },
    }),
  ),
);

const detailQuery = useQuery({
  ...scopedQueryOptions(scope, getLegalEntityQueryOptions({ path: { refId: inspectRefId } })),
  enabled: Boolean(inspectRefId),
});
```

3. **Invalidation (`useOrgInvalidate`):** Invalidate by matching the `{ url }` object inside `query.queryKey`:

```ts
const invalidate = useOrgInvalidate();
// inside mutation onSuccess:
void invalidate('/api/v1/organizations/legal-entities');
```

## 4. Mutations & Kubb Zod Validation

Use Kubb `*MutationOptions` with `useMutation` and validate payloads against Kubb-generated Zod v4 schemas (`src/core/api/generated/zod/<tag>/*Schema`):

```ts
const result = validateWithZod(createLegalEntityBodySchema, payload, [
  'code',
  'countryCode',
  'legalName',
  'intlName',
  'taxId',
  'baseCurrency',
]);
if (!result.success) {
  setErrors(result.errors);
  return;
}
createMutation.mutate({ body: result.data });
```

Use `emptyToNull(str)` for optional nullable string fields and `parseDateToUtcIso(dateStr)` for ISO calendar dates.

## 5. Dual-Mode Shell & Mock Architecture

Every UI surface is **data-driven from contracts**:
- **Dev mode (`VITE_USE_MOCK_API !== 'false'`):** `src/core/api/shell-queries.ts` routes bootstrap queries (`profile`, `tenant`, `modules`, `notifications`) to `mock-backend.ts` + `fixtures.ts` (`MODULE_BLUEPRINT`, `TENANT_FIXTURES`, `ROLE_PERMISSIONS`, `ROLE_FEATURE_FLAGS`, `IMPERSONATION_PERSONAS`).
- **Live mode (`VITE_USE_MOCK_API=false`):** `shell-queries.ts` calls `httpClient.get(...)` against `VITE_API_BASE_URL`.
- `shellQueryKeys` explicitly includes `tenantId`, `role`, `language`, and `impersonatedUserId ?? 'self'`.
- Unregistered menus automatically render `ContractViewPage` so backend contract changes never break the shell.

## 6. Verification

After changing API hooks, query scoping, or Kubb config:
1. Run `npm run typecheck` and `npm run build`.
2. Switch tenant & impersonation in the profile menu to confirm caches isolate and refetch without stale rows.
3. Update [Learnings](../../docs/memory/LEARNINGS.md) if you hit an OpenAPI schema or Kubb typing quirk.
