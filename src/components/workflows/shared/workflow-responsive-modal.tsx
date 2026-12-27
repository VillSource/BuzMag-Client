import type * as React from "react"
import { cn } from "cn"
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
import { useIsMobile } from "@/hooks/use-mobile"

export interface WorkflowResponsiveModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  desktopMaxWidthClass?: string
  footer?: React.ReactNode
  children: React.ReactNode
}

export function WorkflowResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  desktopMaxWidthClass = "sm:max-w-lg",
  footer,
  children,
}: Readonly<WorkflowResponsiveModalProps>) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="max-h-[90dvh]">
          <DrawerHeader className="min-w-0 border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle className="truncate">{title}</DrawerTitle>
            {description && (
              <DrawerDescription className="truncate">
                {description}
              </DrawerDescription>
            )}
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
            {children}
          </div>
          {footer && (
            <DrawerFooter className="border-t pt-3">{footer}</DrawerFooter>
          )}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[90dvh] flex-col overflow-hidden",
          desktopMaxWidthClass
        )}
      >
        <DialogHeader className="min-w-0 shrink-0">
          <DialogTitle className="truncate pr-6">{title}</DialogTitle>
          {description && (
            <DialogDescription className="truncate">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto py-1">
          {children}
        </div>
        {footer && <DialogFooter className="shrink-0">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}
