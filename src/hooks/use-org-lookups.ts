import * as React from "react"
import { useGetCostCenterFunctionTypes } from "@/api/generated/hooks/organizations/useGetCostCenterFunctionTypes"
import { useGetDelegationTypes } from "@/api/generated/hooks/organizations/useGetDelegationTypes"
import { useGetDocumentTypes } from "@/api/generated/hooks/masterData/useGetDocumentTypes"
import { useGetJobLevelCategories } from "@/api/generated/hooks/organizations/useGetJobLevelCategories"
import { useGetPositionLookups } from "@/api/generated/hooks/organizations/useGetPositionLookups"
import { useLookupCostCenters } from "@/api/generated/hooks/organizations/useLookupCostCenters"
import { useLookupJobFamilies } from "@/api/generated/hooks/organizations/useLookupJobFamilies"
import { useLookupJobGrades } from "@/api/generated/hooks/organizations/useLookupJobGrades"
import { useLookupJobs } from "@/api/generated/hooks/organizations/useLookupJobs"
import { useLookupLegalEntities } from "@/api/generated/hooks/organizations/useLookupLegalEntities"
import { useLookupOrgUnitTypes } from "@/api/generated/hooks/organizations/useLookupOrgUnitTypes"
import { useLookupOrgUnits } from "@/api/generated/hooks/organizations/useLookupOrgUnits"
import { useLookupPositions } from "@/api/generated/hooks/organizations/useLookupPositions"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"

const LOOKUP_PAGE_SIZE = 100

export function useOrgLegalEntityOptions(enabled = true) {
  const query = useLookupLegalEntities(
    { query: { PageNumber: 1, PageSize: LOOKUP_PAGE_SIZE } },
    { query: { enabled, staleTime: 60_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgUnitTypeOptions(enabled = true) {
  const query = useLookupOrgUnitTypes(
    { query: { PageNumber: 1, PageSize: LOOKUP_PAGE_SIZE, IsActive: true } },
    { query: { enabled, staleTime: 60_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgUnitOptions(legalEntityRefId?: string, enabled = true) {
  const query = useLookupOrgUnits(
    {
      query: {
        PageNumber: 1,
        PageSize: LOOKUP_PAGE_SIZE,
        LegalEntityRefId:
          legalEntityRefId && legalEntityRefId !== "all"
            ? legalEntityRefId
            : undefined,
        IsActive: true,
      },
    },
    { query: { enabled, staleTime: 30_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgCostCenterOptions(
  legalEntityRefId?: string,
  enabled = true
) {
  const query = useLookupCostCenters(
    {
      query: {
        PageNumber: 1,
        PageSize: LOOKUP_PAGE_SIZE,
        LegalEntityRefId:
          legalEntityRefId && legalEntityRefId !== "all"
            ? legalEntityRefId
            : undefined,
        IsActive: true,
      },
    },
    { query: { enabled, staleTime: 30_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgJobFamilyOptions(enabled = true) {
  const query = useLookupJobFamilies(
    { query: { PageNumber: 1, PageSize: LOOKUP_PAGE_SIZE, IsActive: true } },
    { query: { enabled, staleTime: 60_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgJobGradeOptions(enabled = true) {
  const query = useLookupJobGrades(
    { query: { PageNumber: 1, PageSize: LOOKUP_PAGE_SIZE, IsActive: true } },
    { query: { enabled, staleTime: 60_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgJobOptions(enabled = true) {
  const query = useLookupJobs(
    { query: { PageNumber: 1, PageSize: LOOKUP_PAGE_SIZE, IsActive: true } },
    { query: { enabled, staleTime: 60_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgPositionOptions(orgUnitRefId?: string, enabled = true) {
  const query = useLookupPositions(
    {
      query: {
        PageNumber: 1,
        PageSize: LOOKUP_PAGE_SIZE,
        OrgUnitRefId: orgUnitRefId || undefined,
        IsActive: true,
      },
    },
    { query: { enabled, staleTime: 30_000 } }
  )
  const options = React.useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, options }
}

export function useOrgPositionLookupOptions(
  legalEntityRefId?: string,
  enabled = true
) {
  const query = useGetPositionLookups(
    {
      query: {
        LegalEntityRefId:
          legalEntityRefId && legalEntityRefId !== "all"
            ? legalEntityRefId
            : undefined,
        ActiveOnly: true,
      },
    },
    { query: { enabled, staleTime: 30_000 } }
  )
  const options: UnifiedOptionItemDto[] = React.useMemo(
    () =>
      (query.data ?? []).map((item) => ({
        value: item.refId,
        label: `${item.code} — ${item.title}`,
        description: item.intlTitle || null,
        disable: false,
        metadata: {},
      })),
    [query.data]
  )
  return { ...query, options }
}

export function useOrgCostCenterFunctionTypes(enabled = true) {
  const query = useGetCostCenterFunctionTypes({
    query: { enabled, staleTime: 300_000 },
  })
  const items = React.useMemo(() => query.data ?? [], [query.data])
  return { ...query, items }
}

export function useOrgJobLevelCategories(enabled = true) {
  const query = useGetJobLevelCategories({
    query: { enabled, staleTime: 300_000 },
  })
  const items = React.useMemo(() => query.data ?? [], [query.data])
  return { ...query, items }
}

export function useOrgDocumentTypes(
  filters?: { keyword?: string; module?: string },
  enabled = true
) {
  const query = useGetDocumentTypes(
    {
      query: {
        keyword: filters?.keyword?.trim() || undefined,
        moduleName:
          filters?.module && filters.module !== "all"
            ? filters.module
            : undefined,
      },
    },
    { query: { enabled, staleTime: 300_000 } }
  )
  const items = React.useMemo(() => query.data ?? [], [query.data])
  return { ...query, items }
}

export function useOrgDelegationTypes(enabled = true) {
  const query = useGetDelegationTypes({
    query: { enabled, staleTime: 300_000 },
  })
  const items = React.useMemo(() => query.data ?? [], [query.data])
  return { ...query, items }
}
