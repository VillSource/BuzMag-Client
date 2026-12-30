import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _profileT } = useProfileTranslation()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {_profileT("profile.text.k944058d88c", { defaultValue: "Revoke all other sessions?" })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {_profileT("profile.text.k64a93b827f", {
              defaultValue:
                "This will sign you out from every other device and browser. Your current session will remain active.",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {_profileT("profile.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isRevoking}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {_profileT(isRevoking ? "profile.dynamic.revoking" : "profile.dynamic.revokeOthers")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
