import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { WorkerDetailContent } from "@/components/people/workers/worker-detail-content"
import { WorkerHireModal } from "@/components/people/workers/worker-hire-modal"
import { WorkerLifecycleModal } from "@/components/people/workers/worker-lifecycle-modal"
import { WorkerTermsModal } from "@/components/people/workers/worker-terms-modal"
import {
  WorkersListBody,
  WorkersToolbar,
  type WorkersToolbarState,
} from "@/components/people/workers/workers-workspace-parts"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  usePeopleWorkerDetailQuery,
  usePeopleWorkerMutations,
  usePeopleWorkersQuery,
} from "@/hooks/use-people-workers"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import type { WorkerLifecycleKind } from "@/lib/people/people-api-parsers"

const INITIAL_TOOLBAR: WorkersToolbarState = {
  keyword: "",
  workerType: "all",
  status: "all",
  asOfDate: "",
}

function useWorkersWorkspaceState(initialHirePersonRefId?: string) {
  const navigate = useNavigate()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const [pageNumber, setPageNumber] = React.useState(1)
  const [toolbar, setToolbar] = React.useState(INITIAL_TOOLBAR)
  const [hireOpen, setHireOpen] = React.useState(Boolean(initialHirePersonRefId))
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [termsOpen, setTermsOpen] = React.useState(false)
  const [lifecycleKind, setLifecycleKind] = React.useState<WorkerLifecycleKind | null>(null)

  const listQuery = usePeopleWorkersQuery({
    pageNumber,
    pageSize: 12,
    keyword: useDebouncedValue(toolbar.keyword, 250),
    legalEntityRefId: activeLegalEntityRefId,
    workerType: toolbar.workerType,
    engagementCategory: "all",
    status: toolbar.status,
    asOfDate: toolbar.asOfDate,
  })
  const detailQuery = usePeopleWorkerDetailQuery(inspectRefId)
  const mutations = usePeopleWorkerMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/people/workers/$refId", params: { refId } })
  }

  return {
    navigate,
    activeLegalEntityRefId,
    pageNumber,
    setPageNumber,
    toolbar,
    setToolbar,
    hireOpen,
    setHireOpen,
    inspectRefId,
    setInspectRefId,
    termsOpen,
    setTermsOpen,
    lifecycleKind,
    setLifecycleKind,
    listQuery,
    detailQuery,
    mutations,
    openFullPage,
  }
}

function WorkersDetailPanel({
  state: s,
  title,
}: Readonly<{
  state: ReturnType<typeof useWorkersWorkspaceState>
  title: string
}>) {
  return (
    <OrgResponsivePanel
      open={Boolean(s.inspectRefId)}
      onOpenChange={(open) => !open && s.setInspectRefId(null)}
      title={title}
      description={s.detailQuery.data?.primaryWorkEmail}
      onOpenFullPage={s.inspectRefId ? () => s.openFullPage(s.inspectRefId!) : undefined}
      desktopMaxWidthClass="sm:max-w-2xl"
    >
      <WorkerDetailContent
        item={s.detailQuery.data}
        isLoading={s.detailQuery.isLoading}
        isError={s.detailQuery.isError}
        onRetry={() => void s.detailQuery.refetch()}
        onEditTerms={() => s.setTermsOpen(true)}
        onTriggerLifecycle={(_, kind) => s.setLifecycleKind(kind)}
      />
    </OrgResponsivePanel>
  )
}

export function WorkersWorkspace({
  initialHirePersonRefId,
}: Readonly<{
  initialHirePersonRefId?: string
}>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  const s = useWorkersWorkspaceState(initialHirePersonRefId)
  const paged = s.listQuery.paged
  const panelTitle = s.detailQuery.data
    ? `${s.detailQuery.data.workerCode} — ${s.detailQuery.data.fullName}`
    : tPeople("people.conditional.workRelationshipTitle")

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_b6ef3acd0f")}
        description={tPeople("people.text_bced8032e8")}
        count={paged.totalCount}
        action={
          <Button size="sm" onClick={() => s.setHireOpen(true)}>
            <PlusIcon />
            {tPeople("people.text_25a4defd37")}
          </Button>
        }
      />
      <WorkersToolbar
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
        onOpenHire={() => s.setHireOpen(true)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <WorkersListBody
          isLoading={s.listQuery.isLoading}
          isError={s.listQuery.isError}
          items={paged.items}
          onRetry={() => void s.listQuery.refetch()}
          onOpenHire={() => s.setHireOpen(true)}
          onInspect={s.setInspectRefId}
          onOpenFullPage={s.openFullPage}
          onOpenPerson={(personRefId) =>
            void s.navigate({ to: "/people/persons/$refId", params: { refId: personRefId } })
          }
        />
      </div>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={tPeople("people.text_f74e09031a")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={s.setPageNumber}
      />
      <WorkersDetailPanel state={s} title={panelTitle} />
      <WorkerHireModal
        open={s.hireOpen}
        defaultPersonRefId={initialHirePersonRefId}
        defaultLegalEntityRefId={s.activeLegalEntityRefId}
        isPending={s.mutations.isHiring}
        onOpenChange={(next) => {
          s.setHireOpen(next)
          if (!next && initialHirePersonRefId) {
            void s.navigate({ to: "/people/workers", replace: true })
          }
        }}
        onHire={s.mutations.hireWorker}
      />
      <WorkerTermsModal
        open={s.termsOpen}
        worker={s.detailQuery.data ?? null}
        isPending={s.mutations.isUpdatingTerms}
        onOpenChange={s.setTermsOpen}
        onSave={s.mutations.updateTerms}
      />
      <WorkerLifecycleModal
        kind={s.lifecycleKind}
        worker={s.detailQuery.data ?? null}
        mutations={s.mutations}
        onClose={() => s.setLifecycleKind(null)}
      />
    </div>
  )
}
