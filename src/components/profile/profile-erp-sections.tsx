import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  BriefcaseIcon,
  CalendarClockIcon,
  ClipboardCheckIcon,
  ClockIcon,
  MailIcon,
} from "lucide-react"
import {
  ProfileSettingsRow,
  ProfileSettingsSectionHeader,
} from "@/components/profile/profile-section-header"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { formatProfileDate } from "@/lib/profile/profile-parsers"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function SnapshotKpiGrid({ viewModel }: Readonly<{ viewModel: ProfileViewModel }>) {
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

export function ProfileEmploymentSection({
  viewModel,
}: Readonly<{
  viewModel: ProfileViewModel
}>) {
  const { t: _profileT } = useProfileTranslation()
  const { employment } = viewModel.erpMock

  return (
    <div>
      <ProfileSettingsSectionHeader
        title={_profileT("profile.text.k60ac5cb907", { defaultValue: "Employment & organization" })}
        description={_profileT("profile.text.k9db5fae948", {
          defaultValue:
            "ERP worker assignment, reporting line, and workload snapshot (mocked for next phase).",
        })}
        dataSource="mock"
      />

      <SnapshotKpiGrid viewModel={viewModel} />

      <div className="rounded-lg border px-4">
        <div className="flex flex-col divide-y">
          <ProfileSettingsRow
            label={_profileT("profile.text.k23bd7dfc67", { defaultValue: "Employee ID" })}
            value={employment.employeeCode}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.kd429779251", { defaultValue: "Job Title" })}
            value={employment.jobTitle}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.kdb40106a40", { defaultValue: "Department" })}
            value={employment.department}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.kbbbec44416", { defaultValue: "Division" })}
            value={employment.division}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.k676b9f8436", { defaultValue: "Legal Entity" })}
            value={employment.legalEntity}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.k0bb51c57ed", { defaultValue: "Cost Center" })}
            value={employment.costCenter}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.kdca2864dee", { defaultValue: "Work Location" })}
            value={employment.workLocation}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.kb903ff2e26", { defaultValue: "Employment Type" })}
            value={employment.employmentType}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.ka8d919de05", { defaultValue: "Hire Date" })}
            value={`${formatProfileDate(employment.hireDate)} (${employment.tenureLabel})`}
          />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="default">
            <AvatarFallback>{employment.manager.initials}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <span className="text-[11px] text-muted-foreground">
              {_profileT("profile.text.k655fe3daa8", { defaultValue: "Reports to" })}
            </span>
            <span className="truncate text-sm font-medium">{employment.manager.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {employment.manager.title}
            </span>
          </div>
        </div>
        <a
          href={`mailto:${employment.manager.email}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
        >
          <MailIcon className="size-3.5" />
          <span>{_profileT("profile.text.k84add5b295", { defaultValue: "Email" })}</span>
        </a>
      </div>
    </div>
  )
}

export function ProfilePreferencesSection({
  viewModel,
}: Readonly<{
  viewModel: ProfileViewModel
}>) {
  const { t: _profileT } = useProfileTranslation()
  const { preferences, emergencyContact } = viewModel.erpMock

  return (
    <div className="flex flex-col gap-8">
      <div>
        <ProfileSettingsSectionHeader
          title={_profileT("profile.text.k881d7a1942", {
            defaultValue: "Work & regional preferences",
          })}
          description={_profileT("profile.text.k3cccbeabfa", {
            defaultValue:
              "Locale, timezone, and working schedule defaults (mocked for next phase).",
          })}
          dataSource="mock"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label={_profileT("profile.text.kd1f7dc891b", { defaultValue: "Timezone" })}
              value={preferences.timezone}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.k42727fc326", { defaultValue: "Display Language" })}
              value={preferences.language}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.k4827931e55", { defaultValue: "Date Format" })}
              value={preferences.dateFormat}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.kbcfc9303c5", { defaultValue: "Default Currency" })}
              value={preferences.currency}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.kf99b7bf90c", {
                defaultValue: "Standard Working Hours",
              })}
              value={preferences.workingHours}
            />
          </div>
        </div>
      </div>

      <div>
        <ProfileSettingsSectionHeader
          title={_profileT("profile.text.k9349f6a8c8", { defaultValue: "Emergency contact" })}
          description={_profileT("profile.text.kf3fcbe9582", {
            defaultValue: "Primary HR emergency contact on file.",
          })}
          dataSource="mock"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label={_profileT("profile.text.k8a42a57da0", { defaultValue: "Contact Name" })}
              value={emergencyContact.name}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.k9b4a86cba4", { defaultValue: "Relationship" })}
              value={emergencyContact.relationship}
            />
            <ProfileSettingsRow
              label={_profileT("profile.text.kab25d61bb1", { defaultValue: "Phone Number" })}
              value={emergencyContact.phone}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProfilePayrollSection({
  viewModel,
}: Readonly<{
  viewModel: ProfileViewModel
}>) {
  const { t: _profileT } = useProfileTranslation()
  const { payroll } = viewModel.erpMock

  return (
    <div>
      <ProfileSettingsSectionHeader
        title={_profileT("profile.text.kbb1e4ea4d0", { defaultValue: "Payroll & tax summary" })}
        description={_profileT("profile.text.kae0378c363", {
          defaultValue: "Masked compensation & disbursement details (mocked for next phase).",
        })}
        dataSource="mock"
      />
      <div className="rounded-lg border px-4">
        <div className="flex flex-col divide-y">
          <ProfileSettingsRow
            label={_profileT("profile.text.k314ab9a7b2", { defaultValue: "Pay Group" })}
            value={payroll.payGroup}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.k9f5a370f9d", { defaultValue: "Pay Frequency" })}
            value={payroll.payFrequency}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.k23adca4376", { defaultValue: "Primary Bank Account" })}
            value={payroll.bankAccountMasked}
          />
          <ProfileSettingsRow
            label={_profileT("profile.text.k6088df9733", { defaultValue: "Tax Identifier" })}
            value={payroll.taxIdMasked}
          />
        </div>
      </div>
    </div>
  )
}
