import { localizePeopleMessage } from "@/lib/people/people-message"
import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useCancelPreHire } from "@/api/generated/hooks/people/useCancelPreHire"
import { useConfirmWorkerProbation } from "@/api/generated/hooks/people/useConfirmWorkerProbation"
import { useExtendWorkerProbation } from "@/api/generated/hooks/people/useExtendWorkerProbation"
import { getPeopleWorkerLookupOptionsQueryKey } from "@/api/generated/hooks/people/useGetPeopleWorkerLookupOptions"
import {
  getWorkRelationshipByRefIdQueryKey,
  useGetWorkRelationshipByRefId,
} from "@/api/generated/hooks/people/useGetWorkRelationshipByRefId"
import { useGetWorkRelationshipsByPerson } from "@/api/generated/hooks/people/useGetWorkRelationshipsByPerson"
import { useHireWorker } from "@/api/generated/hooks/people/useHireWorker"
import { useRehireWorker } from "@/api/generated/hooks/people/useRehireWorker"
import { useReinstateWorker } from "@/api/generated/hooks/people/useReinstateWorker"
import { useReturnWorkerFromLeave } from "@/api/generated/hooks/people/useReturnWorkerFromLeave"
import { searchPersonsQueryKey } from "@/api/generated/hooks/people/useSearchPersons"
import { searchWorkforceTransactionsQueryKey } from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import {
  searchWorkRelationshipsQueryKey,
  useSearchWorkRelationships,
} from "@/api/generated/hooks/people/useSearchWorkRelationships"
import { useStartWorkerLeaveOfAbsence } from "@/api/generated/hooks/people/useStartWorkerLeaveOfAbsence"
import { useSuspendWorker } from "@/api/generated/hooks/people/useSuspendWorker"
import { useTerminateWorker } from "@/api/generated/hooks/people/useTerminateWorker"
import { useUpdateWorkRelationshipTerms } from "@/api/generated/hooks/people/useUpdateWorkRelationshipTerms"
import type { EffectiveTransitionBody } from "@/api/generated/types/EffectiveTransitionBody"
import type { ExtendProbationBody } from "@/api/generated/types/ExtendProbationBody"
import type { HireWorkerCommand } from "@/api/generated/types/HireWorkerCommand"
import type { ReasonOnlyRequest } from "@/api/generated/types/ReasonOnlyRequest"
import type { RehireBody } from "@/api/generated/types/RehireBody"
import type { TerminateBody } from "@/api/generated/types/TerminateBody"
import type { UpdateTermsBody } from "@/api/generated/types/UpdateTermsBody"
import { toast } from "@/components/ui/toast"
import {
  formatPeopleError,
  fromDateInputValue,
  optionalFilterParam,
  parsePeoplePaged,
} from "@/lib/people/people-api-parsers"

export interface WorkerSearchFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  workerType: string
  engagementCategory: string
  status: string
  asOfDate: string
}

function wrToastOpts<TVars extends { path: { workRelationshipRefId: string } }>(
  invalidate: (refId?: string) => void,
  successTitle: string,
  errorTitle: string,
  fallback: string
) {
  return {
    mutation: {
      onSuccess: (_: unknown, vars: TVars) => {
        invalidate(vars.path.workRelationshipRefId)
        toast.add({ type: "success" as const, title: localizePeopleMessage(successTitle) })
      },
      onError: (err: unknown) =>
        toast.add({
          type: "error" as const,
          title: localizePeopleMessage(errorTitle),
          description: formatPeopleError(err, localizePeopleMessage(fallback)),
        }),
    },
  }
}

export function usePeopleWorkersQuery(filters: WorkerSearchFilters) {
  const query = useSearchWorkRelationships({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: optionalFilterParam(filters.keyword),
      LegalEntityRefId: optionalFilterParam(filters.legalEntityRefId),
      WorkerType: optionalFilterParam(filters.workerType),
      EngagementCategory: optionalFilterParam(filters.engagementCategory),
      Status: optionalFilterParam(filters.status),
      AsOfUtc: fromDateInputValue(filters.asOfDate) ?? undefined,
    },
  })
  const paged = React.useMemo(
    () => parsePeoplePaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function usePeopleWorkerDetailQuery(workRelationshipRefId: string | null) {
  return useGetWorkRelationshipByRefId(
    { path: { workRelationshipRefId: workRelationshipRefId ?? "" } },
    { query: { enabled: Boolean(workRelationshipRefId) } }
  )
}

export function usePeoplePersonWorkersQuery(personRefId: string | null, enabled = true) {
  return useGetWorkRelationshipsByPerson(
    { path: { personRefId: personRefId ?? "" } },
    { query: { enabled: enabled && Boolean(personRefId) } }
  )
}

function useWorkerTransitionMutations(invalidate: (refId?: string) => void) {
  const confirmProbMut = useConfirmWorkerProbation(
    wrToastOpts(invalidate, "Probation confirmed", "Confirm failed", "Could not confirm probation.")
  )
  const extendProbMut = useExtendWorkerProbation(
    wrToastOpts(invalidate, "Probation extended", "Extend failed", "Could not extend probation.")
  )
  const leaveMut = useStartWorkerLeaveOfAbsence(
    wrToastOpts(
      invalidate,
      "Placed on leave of absence",
      "Leave failed",
      "Could not start leave of absence."
    )
  )
  const returnMut = useReturnWorkerFromLeave(
    wrToastOpts(
      invalidate,
      "Returned from leave",
      "Return failed",
      "Could not return worker from leave."
    )
  )
  const suspendMut = useSuspendWorker(
    wrToastOpts(invalidate, "Worker suspended", "Suspend failed", "Could not suspend worker.")
  )
  const reinstateMut = useReinstateWorker(
    wrToastOpts(invalidate, "Worker reinstated", "Reinstate failed", "Could not reinstate worker.")
  )
  const terminateMut = useTerminateWorker(
    wrToastOpts(invalidate, "Worker terminated", "Terminate failed", "Could not terminate worker.")
  )
  const rehireMut = useRehireWorker(
    wrToastOpts(invalidate, "Worker rehired", "Rehire failed", "Could not rehire worker.")
  )
  const cancelPreHireMut = useCancelPreHire(
    wrToastOpts(invalidate, "Pre-hire cancelled", "Cancel failed", "Could not cancel pre-hire.")
  )

  const pendingList = [
    confirmProbMut,
    extendProbMut,
    leaveMut,
    returnMut,
    suspendMut,
    reinstateMut,
    terminateMut,
    rehireMut,
    cancelPreHireMut,
  ]

  return {
    confirmProbation: (workRelationshipRefId: string, body: EffectiveTransitionBody) =>
      confirmProbMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    extendProbation: (workRelationshipRefId: string, body: ExtendProbationBody) =>
      extendProbMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    startLeave: (workRelationshipRefId: string, body: EffectiveTransitionBody) =>
      leaveMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    returnFromLeave: (workRelationshipRefId: string, body: EffectiveTransitionBody) =>
      returnMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    suspendWorker: (workRelationshipRefId: string, body: EffectiveTransitionBody) =>
      suspendMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    reinstateWorker: (workRelationshipRefId: string, body: EffectiveTransitionBody) =>
      reinstateMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    terminateWorker: (workRelationshipRefId: string, body: TerminateBody) =>
      terminateMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    rehireWorker: (workRelationshipRefId: string, body: RehireBody) =>
      rehireMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    cancelPreHire: (workRelationshipRefId: string, body: ReasonOnlyRequest) =>
      cancelPreHireMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    isTransitionPending: pendingList.some((m) => m.isPending),
  }
}

export function usePeopleWorkerMutations() {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(
    (workRelationshipRefId?: string) => {
      void queryClient.invalidateQueries({ queryKey: searchWorkRelationshipsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: getPeopleWorkerLookupOptionsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: searchPersonsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: searchWorkforceTransactionsQueryKey() })
      void queryClient.invalidateQueries({
        predicate: (q) => {
          const first = q.queryKey[0]
          const url =
            typeof first === "object" && first !== null && "url" in first ? String(first.url) : ""
          return (
            url.includes("/work-relationships/by-person/") ||
            url.includes("/position-assignments/") ||
            url.includes("/cost-allocations/")
          )
        },
      })
      if (workRelationshipRefId) {
        void queryClient.invalidateQueries({
          queryKey: getWorkRelationshipByRefIdQueryKey({ path: { workRelationshipRefId } }),
        })
      }
    },
    [queryClient]
  )

  const hireMut = useHireWorker({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.k679c5d2486") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k24d923c888"),
          description: formatPeopleError(
            err,
            i18n.t("peopleUi.workers.hire.toast.hireErrorFallback")
          ),
        }),
    },
  })
  const termsMut = useUpdateWorkRelationshipTerms(
    wrToastOpts(
      invalidate,
      "Engagement terms updated",
      "Update failed",
      "Could not update engagement terms."
    )
  )
  const transitions = useWorkerTransitionMutations(invalidate)

  return {
    hireWorker: (body: HireWorkerCommand) => hireMut.mutateAsync({ body }),
    isHiring: hireMut.isPending,
    updateTerms: (workRelationshipRefId: string, body: UpdateTermsBody) =>
      termsMut.mutateAsync({ path: { workRelationshipRefId }, body }),
    isUpdatingTerms: termsMut.isPending,
    ...transitions,
  }
}
