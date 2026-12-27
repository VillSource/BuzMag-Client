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

export interface ChatResponsiveModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  desktopMaxWidthClass?: string
  footer?: React.ReactNode
  children: React.ReactNode
}

export function ChatResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  desktopMaxWidthClass = "sm:max-w-md",
  footer,
  children,
}: Readonly<ChatResponsiveModalProps>) {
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
          <DrawerHeader className="min-w-0 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle className="truncate">{title}</DrawerTitle>
            {description && (
              <DrawerDescription className="truncate">
                {description}
              </DrawerDescription>
            )}
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            {children}
          </div>
          {footer && <DrawerFooter>{footer}</DrawerFooter>}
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
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {children}
        </div>
        {footer && <DialogFooter className="shrink-0">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}
