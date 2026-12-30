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
import { Label } from "@/components/ui/label"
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
  onConfirm: (comment?: string) => void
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
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{confirmMessage}</p>

      <div className="rounded-md border bg-muted/40 px-3 py-2 text-xs">
        <p className="truncate font-medium text-foreground">{documentTitle}</p>
        <p className="truncate font-mono text-muted-foreground">{documentReference}</p>
      </div>

      {uiMeta.allowComment && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="approval-action-comment">
            {uiMeta.commentLabel ?? workflowT("workflows.text.comment")}
            {uiMeta.requireComment ? " *" : workflowT("workflows.text.optional")}
          </Label>
          <Textarea
            id="approval-action-comment"
            rows={3}
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
            placeholder={
              uiMeta.commentPlaceholder ?? workflowT("workflows.text.comment_placeholder")
            }
          />
        </div>
      )}
    </div>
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
    setComment("")
    onConfirm(submittedComment)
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
        disabled={isSubmitting || isMissingRequiredComment}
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
    </ResponsiveConfirmFrame>
  )
}
