import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { LeaveTypeFormModal } from "@/components/people/leave/setup/leave-type-form-modal"
import { LeaveTypesContent } from "@/components/people/leave/setup/leave-types-tab-parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useLeaveTypeMutations, useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"

export function LeaveTypesTab() {
  const { t: tPeople } = useTranslation()

  const [keyword, setKeyword] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LeaveTypeDto | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LeaveTypeDto | null>(null)

  const query = useLeaveTypesQuery({ keyword: useDebouncedValue(keyword, 250) })
  const mutations = useLeaveTypeMutations()
  const items = query.paged.items
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <Input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={tPeople("people.text_80c41a7487")}
          className="max-w-xs"
        />
        <Button size="sm" onClick={openCreate}>
          <PlusIcon />
          {tPeople("people.text_9c321f4add")}
        </Button>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          <LeaveTypesContent
            isLoading={query.isLoading}
            isError={query.isError}
            items={items}
            onRetry={() => void query.refetch()}
            onCreate={openCreate}
            onEdit={(lt) => {
              setEditing(lt)
              setFormOpen(true)
            }}
            onToggle={(lt) => {
              if (lt.isActive) {
                void mutations.deactivate(lt.refId)
              } else {
                void mutations.activate(lt.refId)
              }
            }}
            onDelete={setDeleteTarget}
          />
        </div>
      </ScrollArea>
      <LeaveTypeFormModal
        open={formOpen}
        leaveType={editing}
        isPending={mutations.isSaving}
        onOpenChange={setFormOpen}
        onCreate={mutations.create}
        onUpdate={mutations.update}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={tPeople("people.text_f7898bf10d")}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description={tPeople("people.text_4fcc0b44e3")}
        isPending={mutations.isDeleting}
        onOpenChange={(n) => !n && setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return
          await mutations.remove(deleteTarget.refId)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
