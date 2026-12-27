import type * as React from "react"
import { cn } from "cn"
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

export interface AdminResponsivePanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  desktopMaxWidthClass?: string
  children: React.ReactNode
}

export function AdminResponsivePanel({
  open,
  onOpenChange,
  title,
  description,
  desktopMaxWidthClass = "sm:max-w-lg",
  children,
}: Readonly<AdminResponsivePanelProps>) {
  const isMobile = useIsMobile()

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
            <DrawerTitle className="truncate">{title}</DrawerTitle>
            {description && (
              <DrawerDescription className="truncate">
                {description}
              </DrawerDescription>
            )}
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
        className={cn(
          "flex w-full flex-col gap-0 p-0",
          desktopMaxWidthClass
        )}
      >
        <SheetHeader className="min-w-0 border-b p-4 pr-10">
          <SheetTitle className="truncate">{title}</SheetTitle>
          {description && (
            <SheetDescription className="truncate">
              {description}
            </SheetDescription>
          )}
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}
