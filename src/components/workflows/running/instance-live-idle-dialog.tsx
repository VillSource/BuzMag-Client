import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PauseCircleIcon, PlayIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import { useIdleLivePause } from "@/hooks/use-idle-live-pause"

export interface InstanceLiveIdleGuardProps {
  autoPoll: boolean
  status?: string | null
  onPause: () => void
  onResume: () => void
}

export function InstanceLiveIdleGuard({
  autoPoll,
  status,
  onPause,
  onResume,
}: Readonly<InstanceLiveIdleGuardProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [open, setOpen] = React.useState(false)

  useIdleLivePause({
    enabled: autoPoll && status === "Running",
    onIdle: () => {
      onPause()
      setOpen(true)
    },
  })

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={workflowT("workflows.text.still_monitoring_live_execution", {
        defaultValue: "Still monitoring live execution?",
      })}
      description={workflowT("workflows.text.live_updates_paused_after_5_minutes_of_inactivity", {
        defaultValue: "Live updates paused after 5 minutes of inactivity.",
      })}
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            {workflowT("workflows.text.keep_paused", { defaultValue: "Keep paused" })}
          </Button>
          <Button
            type="button"
            onClick={() => {
              setOpen(false)
              onResume()
            }}
          >
            <PlayIcon className="size-3.5" />
            {workflowT("workflows.text.continue_monitoring", {
              defaultValue: "Continue monitoring",
            })}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
        <PauseCircleIcon className="mt-0.5 size-5 shrink-0 text-amber-500" />
        <p className="text-muted-foreground">
          {workflowT(
            "workflows.text.no_interaction_was_detected_for_5_minutes_live_polling_has_been_stoppe",
            {
              defaultValue:
                "No interaction was detected for 5 minutes. Live polling has been stopped to avoid making unnecessary API requests while you are away. Confirm to resume live monitoring.",
            }
          )}
        </p>
      </div>
    </WorkflowResponsiveModal>
  )
}
