import * as React from "react"
import { cn } from "@/lib/utils"

export interface PageTransitionProps {
  transitionKey: string
  children: React.ReactNode
  className?: string
}

export function PageTransition({
  transitionKey,
  children,
  className,
}: PageTransitionProps) {
  return (
    <div
      key={transitionKey}
      className={cn(
        "flex min-h-0 min-w-0 flex-1 flex-col animate-in fade-in-0 slide-in-from-bottom-1 duration-200 ease-out",
        className
      )}
    >
      {children}
    </div>
  )
}
