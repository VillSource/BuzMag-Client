import type * as React from "react"
import { cn } from "cn"
import { Maximize2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"

export interface WorkflowResponsivePanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  onOpenFullPage?: () => void
  fullPageLabel?: string
  desktopMaxWidthClass?: string
  children: React.ReactNode
}

export function WorkflowResponsivePanel({
  open,
  onOpenChange,
  title,
  description,
  onOpenFullPage,
  fullPageLabel = "Open Studio",
  desktopMaxWidthClass = "sm:max-w-xl",
  children,
}: Readonly<WorkflowResponsivePanelProps>) {
  const isMobile = useIsMobile()

  const actionButton = onOpenFullPage ? (
    <Button
      type="button"
      variant="default"
      size="sm"
      className="shrink-0"
      onClick={onOpenFullPage}
    >
      <Maximize2Icon className="size-3.5" />
      {fullPageLabel}
    </Button>
  ) : null

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="min-w-0 border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <DrawerTitle className="truncate">{title}</DrawerTitle>
                {description && (
                  <DrawerDescription className="truncate">
                    {description}
                  </DrawerDescription>
                )}
              </div>
              {actionButton}
            </div>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={cn("flex w-full flex-col gap-0 p-0", desktopMaxWidthClass)}
      >
        <SheetHeader className="min-w-0 border-b p-4 pr-12">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate">{title}</SheetTitle>
              {description && (
                <SheetDescription className="truncate">
                  {description}
                </SheetDescription>
              )}
            </div>
            {actionButton}
          </div>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}
