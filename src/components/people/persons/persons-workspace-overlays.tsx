import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { PersonCreateModal } from "@/components/people/persons/person-create-modal"
import { PersonDetailContent } from "@/components/people/persons/person-detail-content"
import {
  PersonBindUserModal,
  PersonContactModal,
  PersonLegalNameModal,
} from "@/components/people/persons/person-profile-modals"
import type { usePeoplePersonMutations } from "@/hooks/use-people-persons"

export interface PersonsWorkspaceOverlaysProps {
  inspectRefId: string | null
  setInspectRefId: (refId: string | null) => void
  detailData: PersonDetailDto | undefined
  detailLoading: boolean
  detailError: boolean
  onRetryDetail: () => void
  openFullPage: (refId: string) => void
  createOpen: boolean
  setCreateOpen: (open: boolean) => void
  contactOpen: boolean
  setContactOpen: (open: boolean) => void
  nameOpen: boolean
  setNameOpen: (open: boolean) => void
  bindOpen: boolean
  setBindOpen: (open: boolean) => void
  deleteTarget: { refId: string; label: string } | null
  setDeleteTarget: (target: { refId: string; label: string } | null) => void
  onToggleActive: (person: { referenceId: string; isActive: boolean }) => void
  onConfirmDelete: () => void
  mutations: ReturnType<typeof usePeoplePersonMutations>
}

export function PersonsWorkspaceOverlays(p: Readonly<PersonsWorkspaceOverlaysProps>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <OrgResponsivePanel
        open={Boolean(p.inspectRefId)}
        onOpenChange={(open) => !open && p.setInspectRefId(null)}
        title={p.detailData?.fullName ?? tPeople("people.conditional.personProfileTitle")}
        description={p.detailData?.primaryWorkEmail}
        onOpenFullPage={p.inspectRefId ? () => p.openFullPage(p.inspectRefId!) : undefined}
        desktopMaxWidthClass="sm:max-w-2xl"
      >
        <PersonDetailContent
          item={p.detailData}
          isLoading={p.detailLoading}
          isError={p.detailError}
          onRetry={p.onRetryDetail}
          onEditContact={() => p.setContactOpen(true)}
          onChangeLegalName={() => p.setNameOpen(true)}
          onBindUser={() => p.setBindOpen(true)}
          onUnbindUser={(t) => void p.mutations.unbindUser(t.referenceId)}
          onToggleActive={p.onToggleActive}
          onDelete={(t) => p.setDeleteTarget({ refId: t.referenceId, label: t.fullName })}
        />
      </OrgResponsivePanel>
      <PersonCreateModal
        open={p.createOpen}
        isPending={p.mutations.isCreating}
        onOpenChange={p.setCreateOpen}
        onCreate={p.mutations.createPerson}
      />
      <PersonContactModal
        open={p.contactOpen}
        person={p.detailData ?? null}
        isPending={p.mutations.isUpdatingContact}
        onOpenChange={p.setContactOpen}
        onSave={p.mutations.updateContactProfile}
      />
      <PersonLegalNameModal
        open={p.nameOpen}
        person={p.detailData ?? null}
        isPending={p.mutations.isChangingName}
        onOpenChange={p.setNameOpen}
        onSave={p.mutations.changeLegalName}
      />
      <PersonBindUserModal
        open={p.bindOpen}
        person={p.detailData ?? null}
        isPending={p.mutations.isBindingUser}
        onOpenChange={p.setBindOpen}
        onBind={p.mutations.bindUser}
      />
      <OrgDeleteDialog
        open={Boolean(p.deleteTarget)}
        title={tPeople("people.text_d4d7207c7e")}
        targetName={p.deleteTarget?.label ?? ""}
        description={tPeople("people.text_f9cfa001bd")}
        isPending={p.mutations.isDeleting}
        onOpenChange={(n) => !n && p.setDeleteTarget(null)}
        onConfirm={p.onConfirmDelete}
      />
    </>
  )
}
