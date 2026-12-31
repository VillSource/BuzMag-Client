import { useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Code2Icon,
  CopyIcon,
  DownloadIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  UndoDotIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import type { StudioTopBarProps } from "./studio-top-bar"

type MenuProps = Pick<
  StudioTopBarProps,
  "isMobile" | "onClone" | "onExportJson" | "onRetract" | "onOpenInspectorTab"
> & { canRetract: boolean }

export function StudioOverflowMenu(props: Readonly<MenuProps>) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const title = t("workflows.text.resume_9e4e8bc3e4", { defaultValue: "More studio actions" })
  const actions = [
    { label: t("workflows.text.clone_workflow"), Icon: CopyIcon, run: props.onClone },
    {
      label: t("workflows.text.resume_5c24acb7c2"),
      Icon: Code2Icon,
      run: () => props.onOpenInspectorTab("json"),
    },
    {
      label: t("workflows.text.resume_6974ab729b"),
      Icon: HistoryIcon,
      run: () => props.onOpenInspectorTab("versions"),
    },
    { label: t("workflows.text.resume_e01761a026"), Icon: DownloadIcon, run: props.onExportJson },
  ]
  const retract = {
    label: t("workflows.text.resume_080032daa6"),
    Icon: UndoDotIcon,
    run: props.onRetract,
  }
  const trigger = (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={title}
      onClick={props.isMobile ? () => setOpen(true) : undefined}
    >
      <MoreHorizontalIcon className="size-4" />
    </Button>
  )
  if (props.isMobile) {
    return (
      <>
        {trigger}
        <WorkflowResponsiveModal open={open} onOpenChange={setOpen} title={title}>
          {(props.canRetract ? [...actions, retract] : actions).map(({ label, Icon, run }) => (
            <Button
              key={label}
              variant="ghost"
              className="h-11 justify-start"
              onClick={() => {
                setOpen(false)
                run()
              }}
            >
              <Icon className="size-4" />
              {label}
            </Button>
          ))}
        </WorkflowResponsiveModal>
      </>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align="end" className="w-48">
        {actions.map(({ label, Icon, run }) => (
          <DropdownMenuItem key={label} onClick={run}>
            <Icon className="size-4" />
            {label}
          </DropdownMenuItem>
        ))}
        {props.canRetract && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={retract.run}>
              <UndoDotIcon className="size-4" />
              {retract.label}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
