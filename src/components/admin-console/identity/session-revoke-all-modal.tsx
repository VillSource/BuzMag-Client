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
        Every active session for{" "}
        <span className="font-medium text-foreground">{target.userLabel}</span>{" "}
        will be terminated immediately. They will need to sign in again.
      </p>
      <Field>
        <FieldLabel htmlFor="revoke-all-reason">Reason (optional)</FieldLabel>
        <Textarea
          id="revoke-all-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g., Security review or suspected compromise"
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
  return (
    <AdminResponsiveModal
      open={Boolean(target)}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title="Revoke all user sessions?"
      description={target?.userLabel}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            form="identity-revoke-all-sessions-form"
            disabled={isPending}
          >
            {isPending && <Spinner className="size-3.5" />}
            Revoke all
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
