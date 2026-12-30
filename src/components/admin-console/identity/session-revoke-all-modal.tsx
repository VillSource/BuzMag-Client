import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

export interface SessionRevokeAllTarget {
  userId: string
  userLabel: string
}

export interface SessionRevokeAllModalProps {
  target: SessionRevokeAllTarget | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (userId: string, reason: string | null) => Promise<void>
}

function RevokeAllFormBody({
  target,
  isPending,
  onClose,
  onConfirm,
}: Readonly<{
  target: SessionRevokeAllTarget
  isPending: boolean
  onClose: () => void
  onConfirm: (userId: string, reason: string | null) => Promise<void>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [reason, setReason] = React.useState("")

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault()
    try {
      await onConfirm(target.userId, reason.trim() || null)
      onClose()
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <form
      id="identity-revoke-all-sessions-form"
      onSubmit={handleSubmit}
      className="flex flex-col gap-3.5"
    >
      <p className="text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.confirmations.sessionPrefix")}{" "}
        <span className="font-medium text-foreground">{target.userLabel}</span>{" "}
        {_adminOrgT("adminConsole.confirmations.sessionSuffix")}
      </p>
      <Field>
        <FieldLabel htmlFor="revoke-all-reason">
          {_adminOrgT("adminConsole.text.kf6826f8fc9", { defaultValue: "Reason (optional)" })}
        </FieldLabel>
        <Textarea
          id="revoke-all-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={_adminOrgT("adminConsole.text.kbd2c8b8b2e", {
            defaultValue: "e.g., Security review or suspected compromise",
          })}
          rows={2}
          disabled={isPending}
        />
      </Field>
    </form>
  )
}

export function SessionRevokeAllModal({
  target,
  isPending,
  onOpenChange,
  onConfirm,
}: Readonly<SessionRevokeAllModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsiveModal
      open={Boolean(target)}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={_adminOrgT("adminConsole.text.kda593817d1", {
        defaultValue: "Revoke all user sessions?",
      })}
      description={target?.userLabel}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button
            type="submit"
            variant="destructive"
            form="identity-revoke-all-sessions-form"
            disabled={isPending}
          >
            {isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("adminConsole.text.k04dca2a621", { defaultValue: "Revoke all" })}
          </Button>
        </>
      }
    >
      {target && (
        <RevokeAllFormBody
          key={target.userId}
          target={target}
          isPending={isPending}
          onClose={() => onOpenChange(false)}
          onConfirm={onConfirm}
        />
      )}
    </AdminResponsiveModal>
  )
}
