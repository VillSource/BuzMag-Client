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
import { useState } from "react"
import { CopyIcon } from "lucide-react"
import { CreateDefinitionFormBody } from "./definition-create-modal"
import { ExistingWorkflowDestination } from "./existing-workflow-destination"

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
  const { t } = useTranslation()
  const [existing, setExisting] = useState(false)
  const [busy, setBusy] = useState(false)
  const sourceName = draft.name || draft.definitionId || "Workflow"
  const getSource = () => serialize?.() ?? draft
  const openStudio = (definitionId: string) => {
    onClose()
    void navigate({ to: "/workflows/definitions/$definitionId", params: { definitionId } })
  }

  return (
    <WorkflowResponsiveModal
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
      title={t("workflows.text.clone_workflow")}
      description={t("workflows.text.clone_from", { name: sourceName })}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t("workflows.text.cancel")}
          </Button>
          {!existing && (
            <Button type="submit" form="create-workflow-definition-form" disabled={busy}>
              <CopyIcon className="size-3.5" />
              {t(busy ? "workflows.text.creating" : "workflows.text.clone_open")}
            </Button>
          )}
        </>
      }
    >
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {[false, true].map((useExisting) => (
          <Button
            key={String(useExisting)}
            type="button"
            disabled={busy}
            aria-pressed={existing === useExisting}
            variant={existing === useExisting ? "outline" : "ghost"}
            className="h-auto min-h-9 px-2 text-xs whitespace-normal"
            onClick={() => setExisting(useExisting)}
          >
            {t(useExisting ? "workflows.text.clone_existing" : "workflows.text.clone_new")}
          </Button>
        ))}
      </div>
      <div hidden={existing}>
        <CreateDefinitionFormBody
          kind={detectWorkflowKind(draft.root?.type)}
          cloneSource={{ name: sourceName, description: draft.description ?? undefined }}
          onCheckingChange={setBusy}
          onCreate={async (input) => {
            const saved = await saveDefinition({
              model: cloneWorkflowModel(getSource(), input),
              publish: false,
            })
            openStudio(
              (saved as { definitionId?: string } | null)?.definitionId ?? input.definitionId
            )
          }}
        />
      </div>
      {existing && (
        <ExistingWorkflowDestination
          sourceId={draft.definitionId}
          getSource={getSource}
          saveDefinition={saveDefinition}
          openStudio={openStudio}
          busy={busy}
          setBusy={setBusy}
        />
      )}
    </WorkflowResponsiveModal>
  )
}
