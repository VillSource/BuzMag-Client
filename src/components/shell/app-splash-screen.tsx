import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { BrandLogo } from "@/components/brand/brand-logo"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const splashStatusKeys: Record<string, string> = {
  "Initializing workspace...": "shell.splashInitializing",
  "Workspace ready": "shell.splashReady",
  "Loading authorized modules...": "shell.splashModules",
  "Preparing navigation shell...": "shell.splashNavigation",
}

export interface AppSplashScreenProps {
  visible: boolean
  progress: number
  statusText: string
  tenantId?: string
  title?: string
  subtitle?: string
}

export function AppSplashScreen({
  visible,
  progress,
  statusText,
  tenantId,
  title = "BuzMag",
  subtitle,
}: Readonly<AppSplashScreenProps>) {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={visible}
      className={cn(
        "fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6 transition-opacity duration-300 ease-out",
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <div className="flex w-full max-w-xs flex-col items-center gap-6 animate-in fade-in-0 zoom-in-95 duration-300">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo
            variant="icon"
            surface="filled"
            size="xl"
            tenantId={tenantId}
            alt={title}
            className="rounded-2xl shadow-sm"
          />

          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>
            <p className="text-xs text-muted-foreground">{subtitle ?? t("auth.subtitle")}</p>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5">
          <Progress value={progress} className="w-full gap-0" />
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Spinner className="size-3.5" />
            <span>
              {splashStatusKeys[statusText] ? t(splashStatusKeys[statusText]) : statusText}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
