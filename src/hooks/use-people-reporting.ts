import { useGetPersonDirectReports } from "@/api/generated/hooks/people/useGetPersonDirectReports"
import { useGetPositionIncumbents } from "@/api/generated/hooks/people/useGetPositionIncumbents"
import { useResolvePersonEffectiveManager } from "@/api/generated/hooks/people/useResolvePersonEffectiveManager"

export function usePeoplePersonReportingQueries(
  personRefId: string | null,
  legalEntityRefId?: string,
  enabled = true
) {
  const active = enabled && Boolean(personRefId)
  const leParam =
    legalEntityRefId && legalEntityRefId !== "all"
      ? legalEntityRefId
      : undefined

  const managerQuery = useResolvePersonEffectiveManager(
    {
      path: { personRefId: personRefId ?? "" },
      query: {
        legalEntityRefId: leParam,
        fallbackToOuManager: true,
        climbToFirstActive: true,
      },
    },
    { query: { enabled: active, retry: false } }
  )

  const directReportsQuery = useGetPersonDirectReports(
    {
      path: { personRefId: personRefId ?? "" },
      query: {
        legalEntityRefId: leParam,
        includeActing: true,
      },
    },
    { query: { enabled: active } }
  )

  return {
    effectiveManager: managerQuery.data,
    isLoadingManager: managerQuery.isLoading,
    isManagerError: managerQuery.isError,
    refetchManager: () => void managerQuery.refetch(),
    directReports: directReportsQuery.data ?? [],
    isLoadingDirectReports: directReportsQuery.isLoading,
    isDirectReportsError: directReportsQuery.isError,
    refetchDirectReports: () => void directReportsQuery.refetch(),
  }
}

export function usePeoplePositionIncumbentsQuery(
  positionRefId: string | null,
  includeActing = true,
  enabled = true
) {
  return useGetPositionIncumbents(
    {
      path: { positionRefId: positionRefId ?? "" },
      query: { includeActing },
    },
    { query: { enabled: enabled && Boolean(positionRefId) } }
  )
}
