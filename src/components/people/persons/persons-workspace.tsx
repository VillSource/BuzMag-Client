import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import {
  OrgDeleteDialog,
  OrgPagination,
} from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { PersonCreateModal } from "@/components/people/persons/person-create-modal"
import { PersonDetailContent } from "@/components/people/persons/person-detail-content"
import {
  PersonBindUserModal,
  PersonContactModal,
  PersonLegalNameModal,
} from "@/components/people/persons/person-profile-modals"
import {
  PersonsListBody,
  PersonsToolbar,
  type PersonsToolbarState,
} from "@/components/people/persons/persons-workspace-parts"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  usePeoplePersonDetailQuery,
  usePeoplePersonMutations,
  usePeoplePersonsQuery,
} from "@/hooks/use-people-persons"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"

const INITIAL_TOOLBAR: PersonsToolbarState = {
  keyword: "",
  boundFilter: "all",
  statusFilter: "all",
}

function usePersonsWorkspaceState() {
  const navigate = useNavigate()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const [pageNumber, setPageNumber] = React.useState(1)
  const [toolbar, setToolbar] = React.useState(INITIAL_TOOLBAR)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [contactOpen, setContactOpen] = React.useState(false)
  const [nameOpen, setNameOpen] = React.useState(false)
  const [bindOpen, setBindOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<{
    refId: string
    label: string
  } | null>(null)

  const listQuery = usePeoplePersonsQuery({
    pageNumber,
    pageSize: 12,
    keyword: useDebouncedValue(toolbar.keyword, 250),
    legalEntityRefId: activeLegalEntityRefId,
    boundFilter: toolbar.boundFilter,
    statusFilter: toolbar.statusFilter,
  })
  const detailQuery = usePeoplePersonDetailQuery(inspectRefId)
  const mutations = usePeoplePersonMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/people/persons/$refId", params: { refId } })
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deletePerson(deleteTarget.refId)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
      setDeleteTarget(null)
    } catch {
      // Handled by toast.
    }
  }

  const toggleActive = (person: { referenceId: string; isActive: boolean }) => {
    if (person.isActive) {
      void mutations.deactivatePerson(person.referenceId)
    } else {
      void mutations.activatePerson(person.referenceId)
    }
  }

  return {
    navigate,
    pageNumber,
    setPageNumber,
    toolbar,
    setToolbar,
    createOpen,
    setCreateOpen,
    inspectRefId,
    setInspectRefId,
    contactOpen,
    setContactOpen,
    nameOpen,
    setNameOpen,
    bindOpen,
    setBindOpen,
    deleteTarget,
    setDeleteTarget,
    listQuery,
    detailQuery,
    mutations,
    openFullPage,
    handleConfirmDelete,
    toggleActive,
  }
}

export function PersonsWorkspace() {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  const s = usePersonsWorkspaceState()
  const paged = s.listQuery.paged

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_f3cf96e919")}
        description={tPeople("people.text_03b3423315")}
        count={paged.totalCount}
        action={
          <Button size="sm" onClick={() => s.setCreateOpen(true)}>
            <PlusIcon />
            {tPeople("people.text_3b10561bca")}
          </Button>
        }
      />
      <PersonsToolbar
        isMobile={isMobile}
        state={s.toolbar}
        onPatch={(p) => {
          s.setToolbar((prev) => ({ ...prev, ...p }))
          s.setPageNumber(1)
        }}
        onReset={() => {
          s.setToolbar(INITIAL_TOOLBAR)
          s.setPageNumber(1)
        }}
        onOpenCreate={() => s.setCreateOpen(true)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <PersonsListBody
          isLoading={s.listQuery.isLoading}
          isError={s.listQuery.isError}
          items={paged.items}
          onRetry={() => void s.listQuery.refetch()}
          onCreate={() => s.setCreateOpen(true)}
          onInspect={s.setInspectRefId}
          onOpenFullPage={s.openFullPage}
          onHire={(personRefId) =>
            void s.navigate({ to: "/people/workers", search: { hirePersonRefId: personRefId } })
          }
          onToggleActive={s.toggleActive}
          onDelete={(p) => s.setDeleteTarget({ refId: p.referenceId, label: p.fullName })}
        />
      </div>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={tPeople("people.text_123349a8c9")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={s.setPageNumber}
      />
      <OrgResponsivePanel
        open={Boolean(s.inspectRefId)}
        onOpenChange={(open) => !open && s.setInspectRefId(null)}
        title={s.detailQuery.data?.fullName ?? tPeople("people.conditional.personProfileTitle")}
        description={s.detailQuery.data?.primaryWorkEmail}
        onOpenFullPage={s.inspectRefId ? () => s.openFullPage(s.inspectRefId!) : undefined}
        desktopMaxWidthClass="sm:max-w-2xl"
      >
        <PersonDetailContent
          item={s.detailQuery.data}
          isLoading={s.detailQuery.isLoading}
          isError={s.detailQuery.isError}
          onRetry={() => void s.detailQuery.refetch()}
          onEditContact={() => s.setContactOpen(true)}
          onChangeLegalName={() => s.setNameOpen(true)}
          onBindUser={() => s.setBindOpen(true)}
          onUnbindUser={(t) => void s.mutations.unbindUser(t.referenceId)}
          onToggleActive={s.toggleActive}
          onDelete={(t) => s.setDeleteTarget({ refId: t.referenceId, label: t.fullName })}
        />
      </OrgResponsivePanel>
      <PersonCreateModal
        open={s.createOpen}
        isPending={s.mutations.isCreating}
        onOpenChange={s.setCreateOpen}
        onCreate={s.mutations.createPerson}
      />
      <PersonContactModal
        open={s.contactOpen}
        person={s.detailQuery.data ?? null}
        isPending={s.mutations.isUpdatingContact}
        onOpenChange={s.setContactOpen}
        onSave={s.mutations.updateContactProfile}
      />
      <PersonLegalNameModal
        open={s.nameOpen}
        person={s.detailQuery.data ?? null}
        isPending={s.mutations.isChangingName}
        onOpenChange={s.setNameOpen}
        onSave={s.mutations.changeLegalName}
      />
      <PersonBindUserModal
        open={s.bindOpen}
        person={s.detailQuery.data ?? null}
        isPending={s.mutations.isBindingUser}
        onOpenChange={s.setBindOpen}
        onBind={s.mutations.bindUser}
      />
      <OrgDeleteDialog
        open={Boolean(s.deleteTarget)}
        title={tPeople("people.text_d4d7207c7e")}
        targetName={s.deleteTarget?.label ?? ""}
        description={tPeople("people.text_f9cfa001bd")}
        isPending={s.mutations.isDeleting}
        onOpenChange={(n) => !n && s.setDeleteTarget(null)}
        onConfirm={() => void s.handleConfirmDelete()}
      />
    </div>
  )
}
