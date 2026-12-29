import { localizePeopleMessage } from "@/lib/people/people-message"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getPersonByRefIdQueryKey } from "@/api/generated/hooks/people/useGetPersonByRefId"
import {
  getPersonWithSensitiveProfileQueryKey,
  useGetPersonWithSensitiveProfile,
} from "@/api/generated/hooks/people/useGetPersonWithSensitiveProfile"
import { useRemovePersonEmergencyContact } from "@/api/generated/hooks/people/useRemovePersonEmergencyContact"
import { useRemovePersonIdentification } from "@/api/generated/hooks/people/useRemovePersonIdentification"
import { searchWorkforceTransactionsQueryKey } from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import { useUpdatePersonSensitiveProfile } from "@/api/generated/hooks/people/useUpdatePersonSensitiveProfile"
import { useUpsertPersonEmergencyContact } from "@/api/generated/hooks/people/useUpsertPersonEmergencyContact"
import { useUpsertPersonIdentification } from "@/api/generated/hooks/people/useUpsertPersonIdentification"
import type { UpdatePersonSensitiveRequest } from "@/api/generated/types/UpdatePersonSensitiveRequest"
import type { UpsertEmergencyContactRequest } from "@/api/generated/types/UpsertEmergencyContactRequest"
import type { UpsertIdentificationRequest } from "@/api/generated/types/UpsertIdentificationRequest"
import { toast } from "@/components/ui/toast"
import { formatPeopleError } from "@/lib/people/people-api-parsers"

function sensitiveToastOpts(
  invalidate: () => void,
  successTitle: string,
  errorTitle: string,
  fallback: string
) {
  return {
    mutation: {
      onSuccess: () => {
        invalidate()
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

export function usePeoplePersonSensitiveQuery(personRefId: string | null, revealed: boolean) {
  return useGetPersonWithSensitiveProfile(
    { path: { personRefId: personRefId ?? "" } },
    { query: { enabled: Boolean(personRefId) && revealed } }
  )
}

export function usePeoplePersonSensitiveMutations(personRefId: string) {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: getPersonWithSensitiveProfileQueryKey({ path: { personRefId } }),
    })
    void queryClient.invalidateQueries({
      queryKey: getPersonByRefIdQueryKey({ path: { personRefId } }),
    })
    void queryClient.invalidateQueries({
      queryKey: searchWorkforceTransactionsQueryKey(),
    })
  }, [personRefId, queryClient])

  const updateMut = useUpdatePersonSensitiveProfile(
    sensitiveToastOpts(
      invalidate,
      "Sensitive profile updated",
      "Update failed",
      "Could not update sensitive profile."
    )
  )
  const upsertIdMut = useUpsertPersonIdentification(
    sensitiveToastOpts(
      invalidate,
      "Identification saved",
      "Save identification failed",
      "Could not save identification document."
    )
  )
  const removeIdMut = useRemovePersonIdentification(
    sensitiveToastOpts(
      invalidate,
      "Identification removed",
      "Remove failed",
      "Could not remove identification document."
    )
  )
  const upsertContactMut = useUpsertPersonEmergencyContact(
    sensitiveToastOpts(
      invalidate,
      "Emergency contact saved",
      "Save contact failed",
      "Could not save emergency contact."
    )
  )
  const removeContactMut = useRemovePersonEmergencyContact(
    sensitiveToastOpts(
      invalidate,
      "Emergency contact removed",
      "Remove failed",
      "Could not remove emergency contact."
    )
  )

  return {
    updateSensitiveProfile: (body: UpdatePersonSensitiveRequest) =>
      updateMut.mutateAsync({ path: { personRefId }, body }),
    isUpdatingSensitive: updateMut.isPending,
    upsertIdentification: (body: UpsertIdentificationRequest) =>
      upsertIdMut.mutateAsync({ path: { personRefId }, body }),
    isSavingIdentification: upsertIdMut.isPending,
    removeIdentification: (identificationRefId: string) =>
      removeIdMut.mutateAsync({ path: { personRefId, identificationRefId } }),
    isRemovingIdentification: removeIdMut.isPending,
    upsertEmergencyContact: (body: UpsertEmergencyContactRequest) =>
      upsertContactMut.mutateAsync({ path: { personRefId }, body }),
    isSavingEmergencyContact: upsertContactMut.isPending,
    removeEmergencyContact: (emergencyContactRefId: string) =>
      removeContactMut.mutateAsync({ path: { personRefId, emergencyContactRefId } }),
    isRemovingEmergencyContact: removeContactMut.isPending,
  }
}
