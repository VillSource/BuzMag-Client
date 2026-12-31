import "./studio-inspector.css"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  StudioSelectionInspector,
  StudioWorkflowLevelTabs,
} from "@/components/workflows/studio/studio-inspector-tabs"
import { StudioToolboxPanel } from "@/components/workflows/studio/studio-toolbox-panel"
import type { useWorkflowStudio } from "@/hooks/use-workflow-studio"
import type { ElsaWorkflowKind, StudioInspectorTab } from "@/lib/workflows/workflow-types"

type StudioState = ReturnType<typeof useWorkflowStudio>

function resolveFirstTabLabel(
  hasEdge: boolean,
  activeKind: ElsaWorkflowKind,
  t: (key: string) => string
): string {
  if (hasEdge) return t("workflowsUi.studio.inspector.tabs.edge")
  return activeKind === "statemachine" ? t("workflows.text.state") : t("workflows.text.step")
}

export function StudioInspectorBody({ studio }: Readonly<{ studio: StudioState }>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { draftModel, selectedNode, selectedEdge, inspectorTab, setInspectorTab } = studio
  if (!draftModel) return null

  const readOnly = Boolean(!studio.isEditableFlowchart || draftModel.isReadonly)
  const hasSelection = Boolean(selectedNode ?? selectedEdge)
  const activeTab: StudioInspectorTab =
    inspectorTab === "node" && !hasSelection ? "properties" : inspectorTab
  const displayTabLabel = resolveFirstTabLabel(Boolean(selectedEdge), studio.activeKind, workflowT)

  return (
    <div className="studio-inspector flex h-full min-h-0 w-full min-w-0 flex-col bg-background wrap-anywhere">
      <div className="border-b px-3 py-2">
        <Tabs value={activeTab} onValueChange={(val) => setInspectorTab(val as StudioInspectorTab)}>
          <TabsList className="grid h-auto w-full grid-cols-6 *:min-w-0 *:whitespace-normal">
            <TabsTrigger value="node" disabled={!hasSelection} className="px-1 text-[11px]">
              {displayTabLabel}
            </TabsTrigger>
            <TabsTrigger value="properties" className="px-1 text-[11px]">
              {workflowT("workflows.text.settings", { defaultValue: "Settings" })}
            </TabsTrigger>
            <TabsTrigger value="io" className="px-1 text-[11px]">
              {workflowT("workflowsUi.studio.inspector.tabs.io")}
            </TabsTrigger>
            <TabsTrigger value="variables" className="px-1 text-[11px]">
              {workflowT("workflowsUi.studio.inspector.tabs.vars")}
            </TabsTrigger>
            <TabsTrigger value="versions" className="px-1 text-[11px]">
              {workflowT("workflows.text.history", { defaultValue: "History" })}
            </TabsTrigger>
            <TabsTrigger value="json" className="px-1 text-[11px]">
              {workflowT("workflowsUi.studio.inspector.tabs.json")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {activeTab === "node" && hasSelection ? (
        <StudioSelectionInspector studio={studio} readOnly={readOnly} />
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
          <StudioWorkflowLevelTabs activeTab={activeTab} studio={studio} readOnly={readOnly} />
        </ScrollArea>
      )}
    </div>
  )
}

export function StudioMobileDrawers({
  studio,
  canEdit,
  toolboxOpen,
  inspectorOpen,
  onToolboxOpenChange,
  onInspectorOpenChange,
}: Readonly<{
  studio: StudioState
  canEdit: boolean
  toolboxOpen: boolean
  inspectorOpen: boolean
  onToolboxOpenChange: (open: boolean) => void
  onInspectorOpenChange: (open: boolean) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const drawerTitle =
    studio.selectedEdge?.data?.portLabel ||
    studio.selectedNode?.data.label ||
    workflowT("workflows.text.workflow_inspector")
  const insertAnchor = studio.seq.insertAfterNodeId
    ? studio.nodes.find((n) => n.id === studio.seq.insertAfterNodeId)
    : null

  return (
    <>
      <Drawer
        open={toolboxOpen}
        onOpenChange={onToolboxOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>
              {workflowT(
                studio.activeKind === "statemachine"
                  ? "workflows.text.add_state"
                  : "workflows.text.add_elsa_activity"
              )}
            </DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <StudioToolboxPanel
              activeKind={studio.activeKind}
              categorizedDescriptors={studio.catalog.categorizedDescriptors}
              isLoading={studio.catalog.isLoadingCatalog}
              readOnly={!canEdit}
              insertAfterLabel={insertAnchor?.data.label ?? null}
              onClearInsertAfter={() => studio.seq.setInsertAfterNodeId(null)}
              onAddState={() => {
                studio.sm.addStateNode()
                onToolboxOpenChange(false)
              }}
              onAddActivity={(desc) => {
                studio.addActivityNode(desc)
                onToolboxOpenChange(false)
              }}
            />
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer
        open={inspectorOpen}
        onOpenChange={onInspectorOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="min-w-0 border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle className="line-clamp-2 wrap-anywhere" title={drawerTitle}>
              {drawerTitle}
            </DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <StudioInspectorBody studio={studio} />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
