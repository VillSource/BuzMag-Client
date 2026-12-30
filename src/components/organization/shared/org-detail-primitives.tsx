import { translateAdminOrgLabel } from "@/components/admin-console/shared/admin-org-labels"
import {
  translateDeleteAction,
  translateDeleteDescription,
} from "@/components/admin-console/shared/admin-delete-copy"
import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { Trash2Icon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Spinner } from "@/components/ui/spinner"

export function OrgDeleteDialog({
  open,
  title,
  targetName,
  description,
  confirmLabel = "Delete",
  isPending,
  onOpenChange,
  onConfirm,
}: Readonly<{
  open: boolean
  title: string
  targetName: string
  description: string
  confirmLabel?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Trash2Icon className="text-destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium break-all text-foreground">{targetName}</span>{" "}
            {translateDeleteDescription(_adminOrgT, description)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {_adminOrgT("organization.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner className="size-3.5" />}
            {translateDeleteAction(_adminOrgT, confirmLabel)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function OrgDetailRow({
  label,
  value,
}: Readonly<{
  label: string
  value: React.ReactNode
}>) {
  const { t } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="text-xs text-muted-foreground">{translateAdminOrgLabel(t, label)}</span>
      <span className="text-sm font-medium break-words sm:text-right">{value ?? "—"}</span>
    </div>
  )
}
