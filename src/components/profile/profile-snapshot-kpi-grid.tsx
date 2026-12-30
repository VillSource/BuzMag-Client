import { useTranslation as useProfileTranslation } from "react-i18next"
import { BriefcaseIcon, CalendarClockIcon, ClipboardCheckIcon, ClockIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

export function SnapshotKpiGrid({ viewModel }: Readonly<{ viewModel: ProfileViewModel }>) {
  const { t: _profileT } = useProfileTranslation()
  const { snapshot } = viewModel.erpMock
  const items = [
    {
      label: _profileT("profile.dynamic.leaveBalance"),
      value: _profileT("profile.dynamic.days", { count: snapshot.leaveBalanceDays }),
      icon: CalendarClockIcon,
    },
    {
      label: _profileT("profile.dynamic.pendingApprovals"),
      value: String(snapshot.pendingApprovalsCount),
      icon: ClipboardCheckIcon,
    },
    {
      label: _profileT("profile.dynamic.activeTasks"),
      value: String(snapshot.activeTasksCount),
      icon: BriefcaseIcon,
    },
    {
      label: _profileT("profile.dynamic.workSchedule"),
      value: snapshot.shiftSchedule,
      icon: ClockIcon,
    },
  ]

  return (
    <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.label}>
            <CardContent className="flex items-center gap-3 p-3.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Icon className="size-4" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-[11px] text-muted-foreground">{item.label}</span>
                <span className="truncate text-sm font-semibold">{item.value}</span>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
