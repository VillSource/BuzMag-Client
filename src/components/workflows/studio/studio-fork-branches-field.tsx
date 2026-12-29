import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { extractForkBranches, writeForkBranches } from "@/lib/workflows/elsa-multi-kind"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

export interface StudioForkBranchesFieldProps {
  activity: ElsaActivityJson
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson) => void
}

interface BranchRow {
  id: number
  name: string
}

interface BranchDraft {
  activityId: ElsaActivityJson["id"]
  savedNames: string
  rows: BranchRow[]
  nextId: number
}

export function StudioForkBranchesField({
  activity,
  readOnly,
  onChangeActivity,
}: Readonly<StudioForkBranchesFieldProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const branches = extractForkBranches(activity)
  const [draft, setDraft] = useState<BranchDraft | null>(null)
  const currentDraft =
    draft?.activityId === activity.id && draft?.savedNames === JSON.stringify(branches)
      ? draft
      : null
  const rows = currentDraft?.rows ?? branches.map((name, id) => ({ id, name }))
  const nextId = currentDraft?.nextId ?? branches.length

  const commit = (next: BranchRow[], nextBranchId = nextId) => {
    const nextActivity = writeForkBranches(
      activity,
      next.map(({ name }) => name)
    )
    setDraft({
      activityId: activity.id,
      savedNames: JSON.stringify(nextActivity.branches),
      rows: next,
      nextId: nextBranchId,
    })
    onChangeActivity(nextActivity)
  }

  const handleAdd = () => {
    const name = `Branch ${rows.length + 1}`
    commit([...rows, { id: nextId, name }], nextId + 1)
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/25 p-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="min-w-0 truncate text-xs font-semibold">
          {workflowT("workflows.text.parallel_fork_branches", {
            defaultValue: "Parallel Fork Branches",
          })}
        </Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 shrink-0 text-xs"
          disabled={readOnly}
          onClick={handleAdd}
        >
          <PlusIcon className="size-3.5" />
          {workflowT("workflows.text.add_branch", { defaultValue: "Add Branch" })}
        </Button>
      </div>

      {rows.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {workflowT(
            "workflows.text.no_parallel_branches_configured_yet_each_branch_creates_an_output_port",
            {
              defaultValue:
                "No parallel branches configured yet. Each branch creates an output port on this Fork node.",
            }
          )}
        </p>
      )}

      {rows.map((branch) => (
        <div key={branch.id} className="flex items-center gap-1.5">
          <Input
            value={branch.name}
            disabled={readOnly}
            placeholder={workflowT("workflows.text.branch_name", { defaultValue: "Branch name" })}
            onChange={(e) =>
              commit(
                rows.map((item) =>
                  item.id === branch.id ? { ...item, name: e.target.value } : item
                )
              )
            }
            className="h-7 min-w-0 flex-1 text-xs font-medium"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0"
            disabled={readOnly}
            onClick={() => commit(rows.filter((item) => item.id !== branch.id))}
          >
            <Trash2Icon className="size-3.5 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  )
}
