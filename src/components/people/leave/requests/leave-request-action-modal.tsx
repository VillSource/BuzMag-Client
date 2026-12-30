import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

export type LeaveActionKind = "approve" | "reject" | "return" | "cancel"

const ACTION_META: Record<
  LeaveActionKind,
  { title: string; label: string; buttonLabel: string; destructive: boolean }
> = {
  approve: {
    title: "Approve Leave Request",
    label: "Remark (optional)",
    buttonLabel: "Approve",
    destructive: false,
  },
  return: {
    title: "Return Leave Request for Revision",
    label: "Reason",
    buttonLabel: "Return",
    destructive: false,
  },
  reject: {
    title: "Reject Leave Request",
    label: "Rejection Reason",
    buttonLabel: "Reject",
    destructive: true,
  },
  cancel: {
    title: "Cancel Leave Request",
    label: "Cancellation Reason",
    buttonLabel: "Cancel Request",
    destructive: true,
  },
}

export interface LeaveRequestActionModalProps {
  open: boolean
  kind: LeaveActionKind
  requestNo: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (note: string | null) => Promise<unknown>
}

function ActionFormBody({
  label,
  onOpenChange,
  onConfirm,
}: Readonly<{
  label: string
  onOpenChange: (open: boolean) => void
  onConfirm: (note: string | null) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [note, setNote] = React.useState("")
  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    try {
      await onConfirm(note.trim() || null)
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }
  return (
    <form
      id="leave-action-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3"
    >
      <Field>
        <FieldLabel>{label}</FieldLabel>
        <Textarea
          rows={3}
          value={note}
          placeholder={tPeople("people.text_6b1ccb8983")}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </form>
  )
}

export function LeaveRequestActionModal(props: Readonly<LeaveRequestActionModalProps>) {
  const { t: tPeople } = useTranslation()

  const meta = ACTION_META[props.kind]
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={tPeople(`people.review.${props.kind === "return" ? "returnTitle" : props.kind}`)}
      description={tPeople("people.review.request", { number: props.requestNo })}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_bbfa773e5a")}
          </Button>
          <Button
            type="submit"
            form="leave-action-form"
            variant={meta.destructive ? "destructive" : "default"}
            disabled={props.isPending}
          >
            {props.isPending && <Spinner className="size-3.5" />}
            {tPeople(`people.review.${props.kind}Button`)}
          </Button>
        </>
      }
    >
      {props.open && (
        <ActionFormBody
          key={`${props.requestNo}-${props.kind}`}
          label={tPeople(`people.review.${props.kind}Label`)}
          onOpenChange={props.onOpenChange}
          onConfirm={props.onConfirm}
        />
      )}
    </OrgResponsiveModal>
  )
}
