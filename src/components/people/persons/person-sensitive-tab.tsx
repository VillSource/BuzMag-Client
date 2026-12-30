import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { EmergencyContactDto } from "@/api/generated/types/EmergencyContactDto"
import type { PersonIdentificationDto } from "@/api/generated/types/PersonIdentificationDto"
import type { PersonSensitiveProfileDto } from "@/api/generated/types/PersonSensitiveProfileDto"
import {
  OrgDeleteDialog,
  OrgErrorState,
} from "@/components/organization/shared/org-list-primitives"
import {
  PersonDemographicsModal,
  PersonEmergencyContactModal,
  PersonIdentificationModal,
} from "@/components/people/persons/person-sensitive-modals"
import {
  DemographicsSection,
  EmergencyContactsSection,
  IdentificationsSection,
  SensitivePrivacyGate,
} from "@/components/people/persons/person-sensitive-sections"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  usePeoplePersonSensitiveMutations,
  usePeoplePersonSensitiveQuery,
} from "@/hooks/use-people-sensitive"

function RevealedSensitiveBody({
  personRefId,
  profile,
}: Readonly<{
  personRefId: string
  profile: PersonSensitiveProfileDto | null
}>) {
  const { t: tPeople } = useTranslation()

  const mutations = usePeoplePersonSensitiveMutations(personRefId)
  const [editDemoOpen, setEditDemoOpen] = React.useState(false)
  const [idModalOpen, setIdModalOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<PersonIdentificationDto | null>(null)
  const [deleteId, setDeleteId] = React.useState<PersonIdentificationDto | null>(null)
  const [ecModalOpen, setEcModalOpen] = React.useState(false)
  const [editingEc, setEditingEc] = React.useState<EmergencyContactDto | null>(null)
  const [deleteEc, setDeleteEc] = React.useState<EmergencyContactDto | null>(null)

  const handleRemoveId = () => {
    if (deleteId) {
      void mutations
        .removeIdentification(deleteId.referenceId)
        .then(() => setDeleteId(null))
        .catch(() => undefined)
    }
  }
  const handleRemoveEc = () => {
    if (deleteEc) {
      void mutations
        .removeEmergencyContact(deleteEc.referenceId)
        .then(() => setDeleteEc(null))
        .catch(() => undefined)
    }
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-4">
        <DemographicsSection profile={profile} onEdit={() => setEditDemoOpen(true)} />
        <IdentificationsSection
          items={profile?.identifications ?? []}
          onAdd={() => {
            setEditingId(null)
            setIdModalOpen(true)
          }}
          onEdit={(doc) => {
            setEditingId(doc)
            setIdModalOpen(true)
          }}
          onDelete={setDeleteId}
        />
        <EmergencyContactsSection
          items={profile?.emergencyContacts ?? []}
          onAdd={() => {
            setEditingEc(null)
            setEcModalOpen(true)
          }}
          onEdit={(ec) => {
            setEditingEc(ec)
            setEcModalOpen(true)
          }}
          onDelete={setDeleteEc}
        />
      </div>

      <PersonDemographicsModal
        open={editDemoOpen}
        profile={profile}
        isPending={mutations.isUpdatingSensitive}
        onOpenChange={setEditDemoOpen}
        onSave={mutations.updateSensitiveProfile}
      />
      <PersonIdentificationModal
        open={idModalOpen}
        item={editingId}
        isPending={mutations.isSavingIdentification}
        onOpenChange={setIdModalOpen}
        onSave={mutations.upsertIdentification}
      />
      <PersonEmergencyContactModal
        open={ecModalOpen}
        item={editingEc}
        isPending={mutations.isSavingEmergencyContact}
        onOpenChange={setEcModalOpen}
        onSave={mutations.upsertEmergencyContact}
      />
      <OrgDeleteDialog
        open={Boolean(deleteId)}
        title={tPeople("people.text_2382e10e3f")}
        targetName={deleteId?.documentNumber ?? ""}
        description={tPeople("people.text_303742ce65")}
        confirmLabel={tPeople("people.text_e963907dac")}
        isPending={mutations.isRemovingIdentification}
        onOpenChange={(n) => !n && setDeleteId(null)}
        onConfirm={handleRemoveId}
      />
      <OrgDeleteDialog
        open={Boolean(deleteEc)}
        title={tPeople("people.text_e01df853df")}
        targetName={deleteEc?.contactName ?? ""}
        description={tPeople("people.text_54aff3c2e1")}
        confirmLabel={tPeople("people.text_e963907dac")}
        isPending={mutations.isRemovingEmergencyContact}
        onOpenChange={(n) => !n && setDeleteEc(null)}
        onConfirm={handleRemoveEc}
      />
    </ScrollArea>
  )
}

export function PersonSensitiveTab({ personRefId }: Readonly<{ personRefId: string }>) {
  const { t: tPeople } = useTranslation()

  const [revealed, setRevealed] = React.useState(false)
  const query = usePeoplePersonSensitiveQuery(personRefId, revealed)

  if (!revealed) {
    return <SensitivePrivacyGate onReveal={() => setRevealed(true)} />
  }
  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-5 p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-16 rounded-md" />
          </div>
          <div className="divide-y rounded-lg border px-3">
            {["d1", "d2", "d3", "d4"].map((key) => (
              <div key={key} className="flex items-center justify-between gap-4 py-2.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
          <div className="divide-y rounded-lg border">
            {["i1", "i2"].map((key) => (
              <div key={key} className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <Skeleton className="h-7 w-16 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }
  if (query.isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_28bb3aab2a")}
        description={tPeople("people.text_6e80c2f877")}
        onRetry={() => void query.refetch()}
      />
    )
  }

  return (
    <RevealedSensitiveBody
      personRefId={personRefId}
      profile={query.data?.sensitiveProfile ?? null}
    />
  )
}
