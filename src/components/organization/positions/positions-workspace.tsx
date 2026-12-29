import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { PositionsDirectoryTab } from "@/components/organization/positions/positions-directory-tab"
import { PositionsVacancyTab } from "@/components/organization/positions/positions-vacancy-tab"
import { PositionsOverlays } from "@/components/organization/positions/positions-workspace-parts"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOrgLegalEntityOptions } from "@/hooks/use-org-lookups"
import { useOrgPositionDetailQuery, useOrgPositionMutations } from "@/hooks/use-org-positions"
import {
  resolveRequiredLegalEntityRefId,
  useOrganizationContext,
} from "@/lib/organization/org-legal-entity-context"

export type PositionsWorkspaceTab = "directory" | "vacancies"

function usePositionsWorkspaceState(initialTab: PositionsWorkspaceTab) {
  const navigate = useNavigate()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const leOptions = useOrgLegalEntityOptions()
  const [tab, setTab] = React.useState<PositionsWorkspaceTab>(initialTab)
  const [totalCount, setTotalCount] = React.useState<number | undefined>()
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [editRefId, setEditRefId] = React.useState<string | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<{
    refId: string
    label: string
  } | null>(null)

  const detailQuery = useOrgPositionDetailQuery(editRefId ?? inspectRefId)
  const mutations = useOrgPositionMutations()
  const defaultLeRefId = React.useMemo(
    () => resolveRequiredLegalEntityRefId(activeLegalEntityRefId, leOptions.options),
    [activeLegalEntityRefId, leOptions.options]
  )
  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/organization/positions/$refId", params: { refId } })
  }
  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deletePosition(deleteTarget.refId)
      setDeleteTarget(null)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }
  const closeForm = () => {
    setCreateOpen(false)
    setEditRefId(null)
  }

  return {
    tab,
    setTab,
    totalCount,
    setTotalCount,
    inspectRefId,
    setInspectRefId,
    editRefId,
    setEditRefId,
    createOpen,
    setCreateOpen,
    deleteTarget,
    setDeleteTarget,
    detailQuery,
    mutations,
    defaultLeRefId,
    openFullPage,
    handleConfirmDelete,
    closeForm,
  }
}

export function PositionsWorkspace({
  initialTab = "directory",
}: Readonly<{
  initialTab?: PositionsWorkspaceTab
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const s = usePositionsWorkspaceState(initialTab)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.kcd4683fadf", { defaultValue: "Positions" })}
        description={_adminOrgT("organization.text.k89fa44513e", {
          defaultValue:
            "Manage organizational seats, reporting hierarchies, approval limits, and headcount capacity.",
        })}
        count={s.tab === "directory" ? s.totalCount : undefined}
        action={
          <Button size="sm" onClick={() => s.setCreateOpen(true)}>
            <PlusIcon />
            {_adminOrgT("organization.text.ke1eb189e82", { defaultValue: "Add position" })}
          </Button>
        }
      />
      <Tabs
        value={s.tab}
        onValueChange={(v) => s.setTab(v as PositionsWorkspaceTab)}
        className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
          <TabsList>
            <TabsTrigger value="directory">
              {_adminOrgT("organization.text.k9cbd9b38d1", { defaultValue: "Positions Directory" })}
            </TabsTrigger>
            <TabsTrigger value="vacancies">
              {_adminOrgT("organization.text.k604f12c5b4", { defaultValue: "Vacancy & Capacity" })}
            </TabsTrigger>
          </TabsList>
          <Button
            type="button"
            size="sm"
            className="md:hidden"
            onClick={() => s.setCreateOpen(true)}
          >
            <PlusIcon />
            {_adminOrgT("organization.text.k61cc55aa04", { defaultValue: "Add" })}
          </Button>
        </div>
        <TabsContent value="directory" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <PositionsDirectoryTab
            onCountChange={s.setTotalCount}
            onInspect={s.setInspectRefId}
            onOpenFullPage={s.openFullPage}
            onEdit={s.setEditRefId}
            onOpenCreate={() => s.setCreateOpen(true)}
            onDelete={s.setDeleteTarget}
            mutations={s.mutations}
          />
        </TabsContent>
        <TabsContent value="vacancies" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <PositionsVacancyTab onInspectPosition={s.setInspectRefId} />
        </TabsContent>
      </Tabs>
      <PositionsOverlays
        inspectRefId={s.inspectRefId}
        editRefId={s.editRefId}
        createOpen={s.createOpen}
        deleteTarget={s.deleteTarget}
        defaultLeRefId={s.defaultLeRefId}
        detail={s.detailQuery.data}
        isLoadingDetail={s.detailQuery.isLoading}
        isDetailError={s.detailQuery.isError}
        mutations={s.mutations}
        onRefetchDetail={() => void s.detailQuery.refetch()}
        onCloseInspect={() => s.setInspectRefId(null)}
        onSelectInspect={s.setInspectRefId}
        onOpenFullPage={s.openFullPage}
        onEdit={s.setEditRefId}
        onCloseForm={s.closeForm}
        onSetDeleteTarget={s.setDeleteTarget}
        onConfirmDelete={() => void s.handleConfirmDelete()}
      />
    </div>
  )
}
