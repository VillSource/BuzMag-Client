import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { PersonsWorkspaceOverlays } from "@/components/people/persons/persons-workspace-overlays"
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
      <PersonsWorkspaceOverlays
        inspectRefId={s.inspectRefId}
        setInspectRefId={s.setInspectRefId}
        detailData={s.detailQuery.data}
        detailLoading={s.detailQuery.isLoading}
        detailError={s.detailQuery.isError}
        onRetryDetail={() => void s.detailQuery.refetch()}
        openFullPage={s.openFullPage}
        createOpen={s.createOpen}
        setCreateOpen={s.setCreateOpen}
        contactOpen={s.contactOpen}
        setContactOpen={s.setContactOpen}
        nameOpen={s.nameOpen}
        setNameOpen={s.setNameOpen}
        bindOpen={s.bindOpen}
        setBindOpen={s.setBindOpen}
        deleteTarget={s.deleteTarget}
        setDeleteTarget={s.setDeleteTarget}
        onToggleActive={s.toggleActive}
        onConfirmDelete={() => void s.handleConfirmDelete()}
        mutations={s.mutations}
      />
    </div>
  )
}
