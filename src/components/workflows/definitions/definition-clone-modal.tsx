import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { Button } from "@/components/ui/button"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import {
  useWorkflowDefinitionDetail,
  type useWorkflowDefinitionMutations,
} from "@/hooks/use-workflow-definitions"
import { cloneWorkflowModel } from "@/lib/workflows/clone-workflow-model"
import { detectWorkflowKind } from "@/lib/workflows/elsa-multi-kind"
import { DefinitionCreateModal } from "./definition-create-modal"

interface CloneActions {
  saveDefinition: ReturnType<typeof useWorkflowDefinitionMutations>["saveDefinition"]
  onClose: () => void
}

export function ListCloneModal({
  item,
  published,
  saveDefinition,
  onClose,
}: Readonly<CloneActions & { item: LinkedWorkflowDefinitionSummary; published: boolean }>) {
  const { t } = useTranslation()
  const detail = useWorkflowDefinitionDetail(
    item.definitionId ?? item.id ?? null,
    published ? "Published" : "Latest"
  )
  if (detail.data?.root && !detail.isError) {
    return (
      <DefinitionCloneModal draft={detail.data} saveDefinition={saveDefinition} onClose={onClose} />
    )
  }
  return (
    <WorkflowResponsiveModal
      open
      title={t("workflows.text.clone_workflow")}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {detail.isFetching ? (
        <p role="status">{t("workflows.text.loading_workflows")}</p>
      ) : (
        <>
          <p role="alert">
            {t("workflows.dynamic.definitionLoadFailed", { definitionId: item.definitionId })}
          </p>
          <Button variant="outline" onClick={() => void detail.refetch()}>
            {t("workflows.text.retry")}
          </Button>
        </>
      )}
    </WorkflowResponsiveModal>
  )
}

export function DefinitionCloneModal({
  draft,
  serialize,
  saveDefinition,
  onClose,
}: Readonly<
  CloneActions & {
    draft: WorkflowDefinitionModel
    serialize?: () => WorkflowDefinitionModel | null
  }
>) {
  const navigate = useNavigate()
  return (
    <DefinitionCreateModal
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      cloneSource={{
        kind: detectWorkflowKind(draft.root?.type),
        name: draft.name || draft.definitionId || "Workflow",
        description: draft.description ?? undefined,
      }}
      onCreate={async (input) => {
        const saved = await saveDefinition({
          model: cloneWorkflowModel(serialize?.() ?? draft, input),
          publish: false,
        })
        const definitionId =
          (saved as { definitionId?: string } | null)?.definitionId ?? input.definitionId
        onClose()
        void navigate({ to: "/workflows/definitions/$definitionId", params: { definitionId } })
      }}
    />
  )
}
