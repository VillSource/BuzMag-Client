import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { ChevronRightIcon } from "lucide-react"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useWorkflowDefinitionDetail,
  useWorkflowDefinitionsList,
  type useWorkflowDefinitionMutations,
} from "@/hooks/use-workflow-definitions"
import { cloneIntoWorkflow } from "@/lib/workflows/clone-workflow-model"
import { formatWorkflowError } from "@/lib/workflows/elsa-api-parsers"

interface DestinationProps {
  sourceId?: string
  getSource: () => WorkflowDefinitionModel
  saveDefinition: ReturnType<typeof useWorkflowDefinitionMutations>["saveDefinition"]
  openStudio: (id: string) => void
  busy: boolean
  setBusy: (busy: boolean) => void
}

const pageSize = 10

function DestinationList({
  sourceId,
  onSelect,
}: Readonly<{
  sourceId: string
  onSelect: (id: string) => void
}>) {
  const { t } = useTranslation()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const searchTerm = useDebouncedValue(search, 280)
  const list = useWorkflowDefinitionsList({
    page,
    pageSize,
    searchTerm,
    statusFilter: "all",
    labelId: "all",
  })
  const choices = list.paged.items.filter(
    (item) => item.definitionId && item.definitionId !== sourceId && !item.isReadonly
  )
  const pages = Math.max(1, Math.ceil(list.paged.totalCount / pageSize))
  const loading = list.isLoading || search !== searchTerm
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Input
        type="search"
        autoFocus
        aria-label={t("workflows.text.clone_search")}
        placeholder={t("workflows.text.clone_search")}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          setPage(1)
        }}
      />
      {list.isError && (
        <Button variant="outline" onClick={() => void list.refetch()}>
          {t("workflows.text.retry")}
        </Button>
      )}
      {loading && (
        <p role="status" className="text-sm">
          {t("workflows.text.loading_workflows")}
        </p>
      )}
      {!list.isError && !loading && (
        <div className="max-h-[35dvh] divide-y overflow-y-auto rounded-lg border">
          {choices.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">{t("workflows.text.clone_empty")}</p>
          )}
          {choices.map((item) => (
            <button
              key={item.definitionId}
              type="button"
              onClick={() => onSelect(item.definitionId!)}
              className="flex w-full items-center gap-2 p-3 text-left hover:bg-muted focus-visible:bg-muted"
            >
              <span className="min-w-0 flex-1 text-sm font-medium wrap-anywhere">
                {item.name || item.definitionId}
                <span className="block font-mono text-xs text-muted-foreground">
                  {item.definitionId} · v{item.version}
                </span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0" />
            </button>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t("workflows.text.prev")}
          </Button>
          {page} / {pages}
          <Button
            size="sm"
            variant="outline"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            {t("workflows.text.next")}
          </Button>
        </div>
      )}
    </div>
  )
}

function isEditableDestination(
  target: WorkflowDefinitionModel | null | undefined,
  id: string
): target is WorkflowDefinitionModel & { id: string } {
  return Boolean(target?.definitionId === id && target.id && !target.isReadonly && !target.isSystem)
}

function DestinationReview(props: Readonly<DestinationProps & { id: string; back: () => void }>) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const detail = useWorkflowDefinitionDetail(props.id)
  const target = detail.data
  const [error, setError] = useState("")
  const ready = isEditableDestination(target, props.id) && !detail.isError

  const replace = async () => {
    if (!ready || props.busy) return
    props.setBusy(true)
    setError("")
    try {
      const latest = (await detail.refetch({ throwOnError: true })).data
      if (
        latest?.id !== target.id ||
        latest?.definitionId !== props.id ||
        latest.version !== target.version
      ) {
        setError(t("workflows.text.clone_changed"))
        return
      }
      const model = cloneIntoWorkflow(props.getSource(), latest)
      if (!model) {
        setError(t("workflows.text.clone_unavailable"))
        return
      }
      await props.saveDefinition({ model, publish: false })
      client.removeQueries({ queryKey: ["elsa-workflow-definition-detail", props.id, "Latest"] })
      props.openStudio(props.id)
    } catch (err) {
      setError(formatWorkflowError(err, t("workflowsUi.definitions.toasts.saveFailedDesc")))
    } finally {
      props.setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      {detail.isLoading && <p role="status">{t("workflows.text.loading_workflows")}</p>}
      {!detail.isLoading && !ready && <p role="alert">{t("workflows.text.clone_unavailable")}</p>}
      {ready && (
        <div className="rounded-lg border bg-muted/40 p-3 wrap-anywhere">
          <p className="font-semibold">{target.name || props.id}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {props.id} · v{target.version}
          </p>
          <p className="mt-3">{t("workflows.text.clone_warning")}</p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive wrap-anywhere">
          {error}
        </p>
      )}
      <Button variant="outline" disabled={props.busy} onClick={props.back}>
        {t("workflows.text.clone_change")}
      </Button>
      <Button
        variant="destructive"
        className="h-auto min-h-9 whitespace-normal"
        disabled={!ready || props.busy || detail.isFetching}
        onClick={() => void replace()}
      >
        {t("workflows.text.clone_replace")}
      </Button>
    </div>
  )
}

export function ExistingWorkflowDestination(props: Readonly<DestinationProps>) {
  const { t } = useTranslation()
  const [id, setId] = useState("")
  if (!props.sourceId) return <p role="alert">{t("workflows.text.clone_unavailable")}</p>
  if (id) return <DestinationReview {...props} id={id} back={() => setId("")} />
  return <DestinationList sourceId={props.sourceId} onSelect={setId} />
}
