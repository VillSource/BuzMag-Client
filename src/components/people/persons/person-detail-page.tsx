import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import {
  OrgDeleteDialog,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { PersonDetailContent } from "@/components/people/persons/person-detail-content"
import {
  PersonBindUserModal,
  PersonContactModal,
  PersonLegalNameModal,
} from "@/components/people/persons/person-profile-modals"
import { Badge } from "@/components/ui/badge"
import { usePeoplePersonDetailQuery, usePeoplePersonMutations } from "@/hooks/use-people-persons"

function renderPersonBadges(
  item: PersonDetailDto | undefined,
  tPeople: ReturnType<typeof useTranslation>["t"]
) {
  if (!item) {
    return undefined
  }
  return (
    <>
      <OrgStatusBadge active={item.isActive} />
      <Badge variant={item.userId ? "secondary" : "outline"}>
        {item.userId
          ? tPeople("people.conditional.ka7ab824624")
          : tPeople("people.conditional.k6c9948ffd0")}
      </Badge>
    </>
  )
}

export function PersonDetailPage({ refId }: Readonly<{ refId: string }>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const detailQuery = usePeoplePersonDetailQuery(refId)
  const mutations = usePeoplePersonMutations()

  const [contactOpen, setContactOpen] = React.useState(false)
  const [nameOpen, setNameOpen] = React.useState(false)
  const [bindOpen, setBindOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)

  const item = detailQuery.data

  const handleDelete = async () => {
    try {
      await mutations.deletePerson(refId)
      setDeleteOpen(false)
      void navigate({ to: "/people/persons" })
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={tPeople("people.conditional.backToPersons")}
        onBack={() => void navigate({ to: "/people/persons" })}
        title={
          item ? `${item.title} ${item.fullName}` : tPeople("people.conditional.personProfileTitle")
        }
        subtitle={item ? `${item.internationalFullName} · ${item.primaryWorkEmail}` : undefined}
        badges={renderPersonBadges(item, tPeople)}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <PersonDetailContent
          item={item}
          isLoading={detailQuery.isLoading}
          isError={detailQuery.isError}
          onRetry={() => void detailQuery.refetch()}
          onEditContact={() => setContactOpen(true)}
          onChangeLegalName={() => setNameOpen(true)}
          onBindUser={() => setBindOpen(true)}
          onUnbindUser={(t) => void mutations.unbindUser(t.referenceId)}
          onToggleActive={(t) => {
            if (t.isActive) {
              void mutations.deactivatePerson(t.referenceId)
            } else {
              void mutations.activatePerson(t.referenceId)
            }
          }}
          onDelete={() => setDeleteOpen(true)}
        />
      </div>

      <PersonContactModal
        open={contactOpen}
        person={item ?? null}
        isPending={mutations.isUpdatingContact}
        onOpenChange={setContactOpen}
        onSave={mutations.updateContactProfile}
      />
      <PersonLegalNameModal
        open={nameOpen}
        person={item ?? null}
        isPending={mutations.isChangingName}
        onOpenChange={setNameOpen}
        onSave={mutations.changeLegalName}
      />
      <PersonBindUserModal
        open={bindOpen}
        person={item ?? null}
        isPending={mutations.isBindingUser}
        onOpenChange={setBindOpen}
        onBind={mutations.bindUser}
      />
      <OrgDeleteDialog
        open={deleteOpen}
        title={tPeople("people.text_d4d7207c7e")}
        targetName={item?.fullName ?? refId}
        description={tPeople("people.text_f9cfa001bd")}
        isPending={mutations.isDeleting}
        onOpenChange={setDeleteOpen}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
