import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export interface ProfileRevokeAllDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isRevoking: boolean
  onConfirm: () => void
}

export function ProfileRevokeAllDialog({
  open,
  onOpenChange,
  isRevoking,
  onConfirm,
}: Readonly<ProfileRevokeAllDialogProps>) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke all other sessions?</AlertDialogTitle>
          <AlertDialogDescription>
            This will sign you out from every other device and browser. Your
            current session will remain active.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isRevoking}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {isRevoking ? "Revoking..." : "Revoke other sessions"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
