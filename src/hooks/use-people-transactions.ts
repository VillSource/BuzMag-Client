import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useCancelScheduledWorkforceTransaction } from "@/api/generated/hooks/people/useCancelScheduledWorkforceTransaction"
import { useGetPersonTransactionTimeline } from "@/api/generated/hooks/people/useGetPersonTransactionTimeline"
import {
  getWorkforceTransactionByRefIdQueryKey,
  useGetWorkforceTransactionByRefId,
} from "@/api/generated/hooks/people/useGetWorkforceTransactionByRefId"
import { searchPersonsQueryKey } from "@/api/generated/hooks/people/useSearchPersons"
import {
  searchWorkforceTransactionsQueryKey,
  useSearchWorkforceTransactions,
} from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import { searchWorkRelationshipsQueryKey } from "@/api/generated/hooks/people/useSearchWorkRelationships"
import type { ReasonOnlyRequest } from "@/api/generated/types/ReasonOnlyRequest"
import { toast } from "@/components/ui/toast"
import {
  formatPeopleError,
  fromDateInputValue,
  optionalFilterParam,
  parsePeoplePaged,
} from "@/lib/people/people-api-parsers"

export interface TransactionSearchFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  actionType: string
  lifecycleState: string
  effectiveFrom: string
  effectiveTo: string
  personRefId?: string
  workRelationshipRefId?: string
}

export function usePeopleTransactionsQuery(filters: TransactionSearchFilters) {
  const query = useSearchWorkforceTransactions({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: optionalFilterParam(filters.keyword),
      LegalEntityRefId: optionalFilterParam(filters.legalEntityRefId),
      ActionType: optionalFilterParam(filters.actionType),
      LifecycleState: optionalFilterParam(filters.lifecycleState),
      EffectiveFromUtc: fromDateInputValue(filters.effectiveFrom) ?? undefined,
      EffectiveToUtc: fromDateInputValue(filters.effectiveTo) ?? undefined,
      PersonRefId: optionalFilterParam(filters.personRefId),
      WorkRelationshipRefId: optionalFilterParam(filters.workRelationshipRefId),
    },
  })
  const paged = React.useMemo(
    () => parsePeoplePaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function usePeopleTransactionDetailQuery(transactionRefId: string | null) {
  return useGetWorkforceTransactionByRefId(
    { path: { transactionRefId: transactionRefId ?? "" } },
    { query: { enabled: Boolean(transactionRefId) } }
  )
}

export function usePeoplePersonTimelineQuery(personRefId: string | null, enabled = true) {
  return useGetPersonTransactionTimeline(
    { path: { personRefId: personRefId ?? "" } },
    { query: { enabled: enabled && Boolean(personRefId) } }
  )
}

export function usePeopleTransactionMutations() {
  const queryClient = useQueryClient()

  const cancelMut = useCancelScheduledWorkforceTransaction({
    mutation: {
      onSuccess: (_, vars) => {
        void queryClient.invalidateQueries({
          queryKey: searchWorkforceTransactionsQueryKey(),
        })
        void queryClient.invalidateQueries({
          queryKey: getWorkforceTransactionByRefIdQueryKey({
            path: { transactionRefId: vars.path.transactionRefId },
          }),
        })
        void queryClient.invalidateQueries({ queryKey: searchPersonsQueryKey() })
        void queryClient.invalidateQueries({
          queryKey: searchWorkRelationshipsQueryKey(),
        })
        toast.add({ type: "success", title: i18n.t("people.toast.k3a5202f34f") })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k63378e3240"),
          description: formatPeopleError(
            err,
            i18n.t("peopleUi.transactions.toast.cancelErrorFallback")
          ),
        })
      },
    },
  })

  return {
    cancelScheduledTransaction: (transactionRefId: string, body: ReasonOnlyRequest) =>
      cancelMut.mutateAsync({ path: { transactionRefId }, body }),
    isCancelling: cancelMut.isPending,
  }
}
