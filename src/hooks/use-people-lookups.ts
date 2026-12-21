import * as React from "react"
import { useGetLegalEntity } from "@/api/generated/hooks/organizations/useGetLegalEntity"
import { useGetPeopleEngagementCategoryEnumOptions } from "@/api/generated/hooks/people/useGetPeopleEngagementCategoryEnumOptions"
import { useGetPeopleGenderEnumOptions } from "@/api/generated/hooks/people/useGetPeopleGenderEnumOptions"
import { useGetPeopleIdentificationTypeEnumOptions } from "@/api/generated/hooks/people/useGetPeopleIdentificationTypeEnumOptions"
import { useGetPeoplePersonLookupOptions } from "@/api/generated/hooks/people/useGetPeoplePersonLookupOptions"
import { useGetPeoplePositionAssignmentTypeEnumOptions } from "@/api/generated/hooks/people/useGetPeoplePositionAssignmentTypeEnumOptions"
import { useGetPeopleTerminationCategoryEnumOptions } from "@/api/generated/hooks/people/useGetPeopleTerminationCategoryEnumOptions"
import { useGetPeopleWorkerLookupOptions } from "@/api/generated/hooks/people/useGetPeopleWorkerLookupOptions"
import { useGetPeopleWorkerTypeEnumOptions } from "@/api/generated/hooks/people/useGetPeopleWorkerTypeEnumOptions"
import { useGetPeopleWorkforceActionTypeEnumOptions } from "@/api/generated/hooks/people/useGetPeopleWorkforceActionTypeEnumOptions"
import { useGetPeopleWorkRelationshipStatusEnumOptions } from "@/api/generated/hooks/people/useGetPeopleWorkRelationshipStatusEnumOptions"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { parseUnifiedOptions } from "@/lib/people/people-api-parsers"
import {
  FALLBACK_ACTION_TYPES,
  FALLBACK_ASSIGNMENT_TYPES,
  FALLBACK_ENGAGEMENT_CATEGORIES,
  FALLBACK_GENDERS,
  FALLBACK_ID_TYPES,
  FALLBACK_RELATIONSHIP_STATUSES,
  FALLBACK_TERMINATION_CATEGORIES,
  FALLBACK_WORKER_TYPES,
} from "@/lib/people/people-enum-fallbacks"

const LOOKUP_PAGE_SIZE = 100
const ENUM_STALE_TIME = 300_000

export function usePeoplePersonOptions(keyword?: string, enabled = true) {
  const query = useGetPeoplePersonLookupOptions(
    {
      query: {
        PageNumber: 1,
        PageSize: LOOKUP_PAGE_SIZE,
        Keyword: keyword?.trim() || undefined,
        IsActive: true,
      },
    },
    { query: { enabled, staleTime: 30_000 } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleWorkerOptions(
  filters?: { legalEntityRefId?: string; keyword?: string },
  enabled = true
) {
  const leId = filters?.legalEntityRefId
  const query = useGetPeopleWorkerLookupOptions(
    {
      query: {
        PageNumber: 1,
        PageSize: LOOKUP_PAGE_SIZE,
        Keyword: filters?.keyword?.trim() || undefined,
        LegalEntityRefId: leId && leId !== "all" ? leId : undefined,
        IsActive: true,
      },
    },
    { query: { enabled, staleTime: 30_000 } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleTaxBranchOptions(
  legalEntityRefId?: string,
  enabled = true
) {
  const validLeId =
    legalEntityRefId && legalEntityRefId !== "all" ? legalEntityRefId : ""
  const query = useGetLegalEntity(
    { path: { refId: validLeId } },
    { query: { enabled: enabled && Boolean(validLeId), staleTime: 60_000 } }
  )
  const options: UnifiedOptionItemDto[] = React.useMemo(
    () =>
      (query.data?.branches ?? [])
        .filter((branch) => branch.isActive)
        .map((branch) => ({
          value: branch.refId,
          label: `${branch.branchCode} — ${branch.name}`,
          description: branch.intlName || null,
          disable: false,
          metadata: {},
        })),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleGenderOptions(enabled = true) {
  const query = useGetPeopleGenderEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_GENDERS),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleIdentificationTypeOptions(enabled = true) {
  const query = useGetPeopleIdentificationTypeEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_ID_TYPES),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleWorkerTypeOptions(enabled = true) {
  const query = useGetPeopleWorkerTypeEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_WORKER_TYPES),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleEngagementCategoryOptions(enabled = true) {
  const query = useGetPeopleEngagementCategoryEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_ENGAGEMENT_CATEGORIES),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleRelationshipStatusOptions(enabled = true) {
  const query = useGetPeopleWorkRelationshipStatusEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_RELATIONSHIP_STATUSES),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleAssignmentTypeOptions(enabled = true) {
  const query = useGetPeoplePositionAssignmentTypeEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_ASSIGNMENT_TYPES),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleTerminationCategoryOptions(enabled = true) {
  const query = useGetPeopleTerminationCategoryEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_TERMINATION_CATEGORIES),
    [query.data]
  )
  return { ...query, options }
}

export function usePeopleWorkforceActionTypeOptions(enabled = true) {
  const query = useGetPeopleWorkforceActionTypeEnumOptions(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data, FALLBACK_ACTION_TYPES),
    [query.data]
  )
  return { ...query, options }
}
