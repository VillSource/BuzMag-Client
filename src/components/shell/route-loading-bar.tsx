import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

export interface RouteLoadingBarProps {
  visible: boolean
  progress: number
}

export function RouteLoadingBar({ visible, progress }: Readonly<RouteLoadingBarProps>) {
  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-40 transition-opacity duration-200 ease-out",
        visible ? "opacity-100" : "opacity-0"
      )}
    >
      <Progress value={progress} className="w-full gap-0" />
    </div>
  )
}
