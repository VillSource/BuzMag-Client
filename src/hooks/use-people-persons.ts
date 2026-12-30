import { localizePeopleMessage } from "@/lib/people/people-message"
import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivatePerson } from "@/api/generated/hooks/people/useActivatePerson"
import { useBindPersonUser } from "@/api/generated/hooks/people/useBindPersonUser"
import { useChangePersonLegalName } from "@/api/generated/hooks/people/useChangePersonLegalName"
import { useCreatePerson } from "@/api/generated/hooks/people/useCreatePerson"
import { useDeactivatePerson } from "@/api/generated/hooks/people/useDeactivatePerson"
import { useDeletePerson } from "@/api/generated/hooks/people/useDeletePerson"
import { getPeoplePersonLookupOptionsQueryKey } from "@/api/generated/hooks/people/useGetPeoplePersonLookupOptions"
import {
  getPersonByRefIdQueryKey,
  useGetPersonByRefId,
} from "@/api/generated/hooks/people/useGetPersonByRefId"
import {
  getPersonNameHistoryQueryKey,
  useGetPersonNameHistory,
} from "@/api/generated/hooks/people/useGetPersonNameHistory"
import {
  searchPersonsQueryKey,
  useSearchPersons,
} from "@/api/generated/hooks/people/useSearchPersons"
import { searchWorkforceTransactionsQueryKey } from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import { useUnbindPersonUser } from "@/api/generated/hooks/people/useUnbindPersonUser"
import { useUpdatePersonContactProfile } from "@/api/generated/hooks/people/useUpdatePersonContactProfile"
import type { BindUserRequest } from "@/api/generated/types/BindUserRequest"
import type { ChangePersonLegalNameRequest } from "@/api/generated/types/ChangePersonLegalNameRequest"
import type { CreatePersonCommand } from "@/api/generated/types/CreatePersonCommand"
import type { UpdatePersonContactRequest } from "@/api/generated/types/UpdatePersonContactRequest"
import { toast } from "@/components/ui/toast"
import {
  formatPeopleError,
  optionalFilterParam,
  parsePeoplePaged,
} from "@/lib/people/people-api-parsers"

export interface PersonSearchFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  boundFilter: "all" | "bound" | "unbound"
  statusFilter: "all" | "active" | "inactive"
}

function personToastOpts<TVars extends { path: { personRefId: string } }>(
  invalidate: (personRefId?: string) => void,
  successTitle: string,
  errorTitle: string,
  fallback: string
) {
  return {
    mutation: {
      onSuccess: (_: unknown, vars: TVars) => {
        invalidate(vars.path.personRefId)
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

export function usePeoplePersonsQuery(filters: PersonSearchFilters) {
  const query = useSearchPersons({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: optionalFilterParam(filters.keyword),
      LegalEntityRefId: optionalFilterParam(filters.legalEntityRefId),
      HasBoundUser: filters.boundFilter === "all" ? undefined : filters.boundFilter === "bound",
      IsActive: filters.statusFilter === "all" ? undefined : filters.statusFilter === "active",
    },
  })
  const paged = React.useMemo(
    () => parsePeoplePaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function usePeoplePersonDetailQuery(personRefId: string | null) {
  return useGetPersonByRefId(
    { path: { personRefId: personRefId ?? "" } },
    { query: { enabled: Boolean(personRefId) } }
  )
}

export function usePeoplePersonNameHistoryQuery(personRefId: string | null, enabled = true) {
  return useGetPersonNameHistory(
    { path: { personRefId: personRefId ?? "" } },
    { query: { enabled: enabled && Boolean(personRefId) } }
  )
}

function usePersonLifecycleAndBindMutations(invalidate: (personRefId?: string) => void) {
  const activateMut = useActivatePerson(
    personToastOpts(invalidate, "Person activated", "Activate failed", "Could not activate person.")
  )
  const deactivateMut = useDeactivatePerson(
    personToastOpts(
      invalidate,
      "Person deactivated",
      "Deactivate failed",
      "Could not deactivate person."
    )
  )
  const deleteMut = useDeletePerson(
    personToastOpts(invalidate, "Person deleted", "Delete failed", "Could not delete person.")
  )
  const bindMut = useBindPersonUser(
    personToastOpts(
      invalidate,
      "Identity user bound",
      "Bind user failed",
      "Could not bind user account."
    )
  )
  const unbindMut = useUnbindPersonUser(
    personToastOpts(
      invalidate,
      "Identity user unbound",
      "Unbind failed",
      "Could not unbind user account."
    )
  )

  return {
    activatePerson: (personRefId: string) => activateMut.mutateAsync({ path: { personRefId } }),
    deactivatePerson: (personRefId: string) => deactivateMut.mutateAsync({ path: { personRefId } }),
    deletePerson: (personRefId: string) => deleteMut.mutateAsync({ path: { personRefId } }),
    isDeleting: deleteMut.isPending,
    bindUser: (personRefId: string, body: BindUserRequest) =>
      bindMut.mutateAsync({ path: { personRefId }, body }),
    isBindingUser: bindMut.isPending,
    unbindUser: (personRefId: string) => unbindMut.mutateAsync({ path: { personRefId } }),
    isUnbindingUser: unbindMut.isPending,
  }
}

export function usePeoplePersonMutations() {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(
    (personRefId?: string) => {
      void queryClient.invalidateQueries({ queryKey: searchPersonsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: getPeoplePersonLookupOptionsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: searchWorkforceTransactionsQueryKey() })
      if (personRefId) {
        void queryClient.invalidateQueries({
          queryKey: getPersonByRefIdQueryKey({ path: { personRefId } }),
        })
        void queryClient.invalidateQueries({
          queryKey: getPersonNameHistoryQueryKey({ path: { personRefId } }),
        })
      }
    },
    [queryClient]
  )

  const createMut = useCreatePerson({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.kab3d80797d") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.kaac8c9cce6"),
          description: formatPeopleError(err, i18n.t("peopleUi.persons.toast.createErrorFallback")),
        }),
    },
  })
  const contactMut = useUpdatePersonContactProfile(
    personToastOpts(
      invalidate,
      "Contact profile updated",
      "Update failed",
      "Could not update contact profile."
    )
  )
  const nameMut = useChangePersonLegalName(
    personToastOpts(
      invalidate,
      "Legal name change recorded",
      "Name change failed",
      "Could not record legal name."
    )
  )
  const rest = usePersonLifecycleAndBindMutations(invalidate)

  return {
    createPerson: (body: CreatePersonCommand) => createMut.mutateAsync({ body }),
    isCreating: createMut.isPending,
    updateContactProfile: (personRefId: string, body: UpdatePersonContactRequest) =>
      contactMut.mutateAsync({ path: { personRefId }, body }),
    isUpdatingContact: contactMut.isPending,
    changeLegalName: (personRefId: string, body: ChangePersonLegalNameRequest) =>
      nameMut.mutateAsync({ path: { personRefId }, body }),
    isChangingName: nameMut.isPending,
    ...rest,
  }
}
