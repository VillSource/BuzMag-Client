import { Handle, Position } from "@xyflow/react"
import { cn } from "cn"
import type { ResolvedActivityPort } from "@/lib/workflows/workflow-types"

function resolvePortHandleClass(tone?: ResolvedActivityPort["tone"]): string {
  if (tone === "success") return "!border-emerald-500 !bg-emerald-500"
  if (tone === "danger") return "!border-rose-500 !bg-rose-500"
  if (tone === "warning") return "!border-amber-500 !bg-amber-500"
  return "!border-primary !bg-background hover:!bg-primary"
}

function PortSourceHandle({
  port,
  position,
}: Readonly<{
  port: ResolvedActivityPort
  position: Position
}>) {
  return (
    <Handle
      key={`${port.name}-${position}`}
      id={port.name}
      type="source"
      position={position}
      title={port.displayName}
      className={cn(
        "!size-3 !rounded-full !border-2 transition-transform hover:scale-125",
        resolvePortHandleClass(port.tone)
      )}
    />
  )
}

export function HorizontalMultiPortList({
  outputPorts,
}: Readonly<{
  outputPorts: ResolvedActivityPort[]
}>) {
  if (outputPorts.length <= 1) return null
  return (
    <div className="-mr-3 flex shrink-0 flex-col items-stretch gap-1.5 py-0.5">
      {outputPorts.map((port) => (
        <div
          key={port.name}
          className="relative flex items-center justify-end pr-3.5"
        >
          <span
            title={port.displayName}
            className="max-w-[96px] truncate rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground"
          >
            {port.displayName}
          </span>
          <PortSourceHandle port={port} position={Position.Right} />
        </div>
      ))}
    </div>
  )
}

export function ActivityBottomPorts({
  outputPorts,
  sourcePosition,
  isHorizontal,
}: Readonly<{
  outputPorts: ResolvedActivityPort[]
  sourcePosition: Position
  isHorizontal: boolean
}>) {
  if (outputPorts.length === 1) {
    return (
      <PortSourceHandle port={outputPorts[0]} position={sourcePosition} />
    )
  }
  if (isHorizontal || outputPorts.length === 0) return null

  return (
    <div className="flex items-stretch border-t bg-muted/20">
      {outputPorts.map((port) => (
        <div
          key={port.name}
          className="relative flex min-w-0 flex-1 items-center justify-center px-1.5 py-1.5"
        >
          <span
            title={port.displayName}
            className="min-w-0 truncate rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground"
          >
            {port.displayName}
          </span>
          <PortSourceHandle port={port} position={Position.Bottom} />
        </div>
      ))}
    </div>
  )
}
