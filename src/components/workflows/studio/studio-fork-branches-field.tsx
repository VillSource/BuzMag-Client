import { PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  extractForkBranches,
  writeForkBranches,
} from "@/lib/workflows/elsa-multi-kind"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

export interface StudioForkBranchesFieldProps {
  activity: ElsaActivityJson
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson) => void
}

export function StudioForkBranchesField({
  activity,
  readOnly,
  onChangeActivity,
}: Readonly<StudioForkBranchesFieldProps>) {
  const branches = extractForkBranches(activity)

  const commit = (next: string[]) => {
    onChangeActivity(writeForkBranches(activity, next))
  }

  const handleAdd = () => {
    commit([...branches, `Branch ${branches.length + 1}`])
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/25 p-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="min-w-0 truncate text-xs font-semibold">
          Parallel Fork Branches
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
          Add Branch
        </Button>
      </div>

      {branches.length === 0 && (
        <p className="text-xs text-muted-foreground">
          No parallel branches configured yet. Each branch creates an output
          port on this Fork node.
        </p>
      )}

      {branches.map((branch, index) => (
        <div key={branch || `branch-slot-${branches.length}`} className="flex items-center gap-1.5">
          <Input
            value={branch}
            disabled={readOnly}
            placeholder="Branch name"
            onChange={(e) =>
              commit(
                branches.map((item, idx) =>
                  idx === index ? e.target.value : item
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
            onClick={() =>
              commit(branches.filter((_, idx) => idx !== index))
            }
          >
            <Trash2Icon className="size-3.5 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  )
}
