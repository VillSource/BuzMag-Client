import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
import { RefreshCwIcon } from "lucide-react"
import { PROFILE_NAV_GROUPS, type ProfileSectionId } from "@/components/profile/profile-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import type { ProfileViewModel } from "@/lib/profile/profile-types"
import { cn } from "@/lib/utils"

export function ProfileSettingsTopBar({
  viewModel,
  isRefreshing,
  onRefresh,
}: Readonly<{
  viewModel: ProfileViewModel
  isRefreshing: boolean
  onRefresh: () => void
}>) {
  const { t: _profileT } = useProfileTranslation()
  const { identity, erpMock } = viewModel

  return (
    <div className="flex items-center justify-between gap-4 pb-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <Avatar size="lg" className="size-12 shrink-0">
          {identity.imageUrl && <AvatarImage src={identity.imageUrl} alt={identity.fullName} />}
          <AvatarFallback className="text-sm font-semibold">{identity.initials}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight">{identity.fullName}</h1>
            <span className="truncate text-sm text-muted-foreground">(@{identity.userName})</span>
            <Badge variant="outline" className="font-mono text-[10px]">
              {erpMock.employment.employeeCode}
            </Badge>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {erpMock.employment.jobTitle} · {erpMock.employment.department}
          </p>
        </div>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="shrink-0"
      >
        <RefreshCwIcon className={isRefreshing ? "animate-spin" : ""} />
        <span className="hidden sm:inline">
          {_profileT("profile.text.k56e3badc4e", { defaultValue: "Refresh" })}
        </span>
      </Button>
    </div>
  )
}

export function ProfileSettingsSidebar({
  activeSection,
  onSelectSection,
}: Readonly<{
  activeSection: ProfileSectionId
  onSelectSection: (id: ProfileSectionId) => void
}>) {
  const { t: _profileT } = useProfileTranslation()
  return (
    <>
      <nav
        aria-label={_profileT("profile.text.kee5fea8f52", {
          defaultValue: "Profile settings navigation",
        })}
        className="flex gap-1 overflow-x-auto pb-2 md:hidden"
      >
        {PROFILE_NAV_GROUPS.flatMap((group) => group.items).map((item) => {
          const Icon = item.icon
          const active = item.id === activeSection
          return (
            <Button
              key={item.id}
              variant={active ? "secondary" : "ghost"}
              size="sm"
              onClick={() => onSelectSection(item.id)}
              className="shrink-0"
            >
              <Icon className="size-3.5" />
              {_profileT(`profile.dynamic.navigation.${item.id}`, { defaultValue: item.label })}
            </Button>
          )
        })}
      </nav>

      <aside
        aria-label={_profileT("profile.text.kee5fea8f52", {
          defaultValue: "Profile settings navigation",
        })}
        className="hidden w-56 shrink-0 flex-col gap-1 md:flex"
      >
        {PROFILE_NAV_GROUPS.map((group, idx) => (
          <div key={group.label ?? `group-${idx}`} className="flex flex-col">
            {idx > 0 && <Separator className="my-2" />}
            {group.label && (
              <span className="px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {_profileT("profile.dynamic.navigation.accessGroup")}
              </span>
            )}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = item.id === activeSection
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                      active
                        ? "bg-muted font-medium text-foreground before:absolute before:top-1.5 before:bottom-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">
                      {_profileT(`profile.dynamic.navigation.${item.id}`, {
                        defaultValue: item.label,
                      })}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </aside>
    </>
  )
}
