import {
  translateDeleteAction,
  translateDeleteDescription,
} from "@/components/admin-console/shared/admin-delete-copy"
import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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

export interface AdminDeleteDialogProps {
  open: boolean
  title: string
  targetName: string
  description: string
  confirmLabel?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function AdminDeleteDialog({
  open,
  title,
  targetName,
  description,
  confirmLabel = "Delete",
  isPending,
  onOpenChange,
  onConfirm,
}: Readonly<AdminDeleteDialogProps>) {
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
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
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
