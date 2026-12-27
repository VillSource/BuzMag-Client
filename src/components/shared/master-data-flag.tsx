import type * as React from "react"
import { cn } from "cn"
import * as FlagIcons from "country-flag-icons/react/3x2"
import { CoinsIcon, GlobeIcon, LanguagesIcon } from "lucide-react"
import {
  resolveMasterDataFlagCode,
  type MasterDataFlagKind,
} from "@/lib/master-data/flag-codes"

type FlagSvgComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>
const FLAG_MAP = FlagIcons as Record<string, FlagSvgComponent | undefined>

export interface MasterDataFlagProps {
  kind: MasterDataFlagKind
  code: string | null | undefined
  className?: string
  showFallbackIcon?: boolean
}

function FallbackIcon({
  kind,
  className,
}: Readonly<{
  kind: MasterDataFlagKind
  className?: string
}>) {
  if (kind === "currency") {
    return <CoinsIcon className={cn("size-3.5 shrink-0 text-muted-foreground", className)} />
  }
  if (kind === "language") {
    return <LanguagesIcon className={cn("size-3.5 shrink-0 text-muted-foreground", className)} />
  }
  return <GlobeIcon className={cn("size-3.5 shrink-0 text-muted-foreground", className)} />
}

export function MasterDataFlag({
  kind,
  code,
  className,
  showFallbackIcon = true,
}: Readonly<MasterDataFlagProps>) {
  const flagCode = resolveMasterDataFlagCode(kind, code)
  const FlagComponent = flagCode ? FLAG_MAP[flagCode] : undefined

  if (!FlagComponent) {
    return showFallbackIcon ? (
      <FallbackIcon kind={kind} className={className} />
    ) : null
  }

  return (
    <FlagComponent
      aria-hidden="true"
      className={cn(
        "inline-block h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-border/60",
        className
      )}
    />
  )
}
