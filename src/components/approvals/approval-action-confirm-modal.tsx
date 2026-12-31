import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field"
import { Item, ItemContent, ItemTitle, ItemDescription } from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  formatActionDisplayLabel,
  inferActionButtonVariant,
} from "@/lib/approvals/approval-api-parsers"
import type { EligibleApprovalAction } from "@/lib/approvals/approval-types"

export interface ApprovalActionConfirmModalProps {
  open: boolean
  action: EligibleApprovalAction | null
  documentTitle: string
  documentReference: string
  isSubmitting: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (comment?: string, input?: unknown) => void
}

function ConfirmBody({
  action,
  documentTitle,
  documentReference,
  comment,
  onCommentChange,
}: Readonly<{
  action: EligibleApprovalAction
  documentTitle: string
  documentReference: string
  comment: string
  onCommentChange: (value: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { uiMeta } = action
  const actionLabel = formatActionDisplayLabel(action)
  const confirmMessage =
    uiMeta.confirmMessage ?? workflowT("workflows.text.confirm_decision", { action: actionLabel })

  return (
    <FieldGroup>
      <FieldDescription>{confirmMessage}</FieldDescription>
      <Item variant="muted" size="sm">
        <ItemContent className="min-w-0">
          <ItemTitle className="line-clamp-none wrap-anywhere">{documentTitle}</ItemTitle>
          <ItemDescription className="wrap-anywhere">{documentReference}</ItemDescription>
        </ItemContent>
      </Item>
      {uiMeta.allowComment && (
        <Field>
          <FieldLabel htmlFor="approval-action-comment">
            {uiMeta.commentLabel ?? workflowT("workflows.text.comment")}
            {uiMeta.requireComment ? " *" : workflowT("workflows.text.optional")}
          </FieldLabel>
          <Textarea
            id="approval-action-comment"
            rows={3}
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
            placeholder={
              uiMeta.commentPlaceholder ?? workflowT("workflows.text.comment_placeholder")
            }
          />
        </Field>
      )}
    </FieldGroup>
  )
}

function ResponsiveConfirmFrame({
  isMobile,
  open,
  title,
  description,
  onOpenChange,
  footer,
  children,
}: Readonly<{
  isMobile: boolean
  open: boolean
  title: string
  description?: string
  onOpenChange: (open: boolean) => void
  footer: React.ReactNode
  children: React.ReactNode
}>) {
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
        <DrawerContent className="max-h-[86dvh]">
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
          <DrawerFooter className="border-t pt-3">{footer}</DrawerFooter>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ApprovalActionConfirmModal({
  open,
  action,
  documentTitle,
  documentReference,
  isSubmitting,
  onOpenChange,
  onConfirm,
}: Readonly<ApprovalActionConfirmModalProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const isMobile = useIsMobile()
  const [comment, setComment] = React.useState("")

  const [input, setInput] = React.useState("")
  const { parsed, invalid } = parseInput(input)
  if (!action) {
    return null
  }

  const actionLabel = formatActionDisplayLabel(action)
  const title =
    action.uiMeta.confirmTitle ??
    workflowT("workflows.text.confirm_action_title", { action: actionLabel })
  const variant = inferActionButtonVariant(action)
  const isMissingRequiredComment = action.uiMeta.requireComment && comment.trim().length === 0

  const handleOpenChange = (next: boolean) => {
    if (isSubmitting) {
      return
    }
    if (!next) {
      setComment("")
    }
    onOpenChange(next)
  }

  const handleConfirm = () => {
    if (isSubmitting || isMissingRequiredComment) {
      return
    }
    const submittedComment = action.uiMeta.allowComment ? comment.trim() : undefined
    if (invalid) return
    if (action.isCustom && input.trim()) onConfirm(submittedComment, parsed)
    else onConfirm(submittedComment)
  }

  const footer = (
    <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting}
        onClick={() => handleOpenChange(false)}
      >
        {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
      </Button>
      <Button
        type="button"
        variant={variant}
        disabled={isSubmitting || isMissingRequiredComment || invalid}
        onClick={handleConfirm}
      >
        {isSubmitting && <Spinner className="size-3.5" />}
        {actionLabel}
      </Button>
    </div>
  )

  return (
    <ResponsiveConfirmFrame
      isMobile={isMobile}
      open={open}
      title={title}
      description={action.uiMeta.description}
      onOpenChange={handleOpenChange}
      footer={footer}
    >
      <ConfirmBody
        action={action}
        documentTitle={documentTitle}
        documentReference={documentReference}
        comment={comment}
        onCommentChange={setComment}
      />
      {action.isCustom && (
        <Field className="mt-3" data-invalid={invalid}>
          <FieldLabel htmlFor="action-input">{workflowT("review.input")}</FieldLabel>
          <Textarea
            id="action-input"
            className="font-mono"
            aria-invalid={invalid}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          {invalid && <FieldError>{workflowT("review.invalid")}</FieldError>}
        </Field>
      )}
    </ResponsiveConfirmFrame>
  )
}
function parseInput(input: string) {
  try {
    return { parsed: input.trim() ? JSON.parse(input) : undefined, invalid: false }
  } catch {
    return { parsed: undefined, invalid: true }
  }
}
