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
  const { snapshot } = viewModel.erpMock
  const items = [
    {
      label: "Leave Balance",
      value: `${snapshot.leaveBalanceDays} days`,
      icon: CalendarClockIcon,
    },
    {
      label: "Pending Approvals",
      value: String(snapshot.pendingApprovalsCount),
      icon: ClipboardCheckIcon,
    },
    {
      label: "Active Tasks",
      value: String(snapshot.activeTasksCount),
      icon: BriefcaseIcon,
    },
    {
      label: "Work Schedule",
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
                <span className="text-[11px] text-muted-foreground">
                  {item.label}
                </span>
                <span className="truncate text-sm font-semibold">
                  {item.value}
                </span>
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
  const { employment } = viewModel.erpMock

  return (
    <div>
      <ProfileSettingsSectionHeader
        title="Employment & organization"
        description="ERP worker assignment, reporting line, and workload snapshot (mocked for next phase)."
        dataSource="mock"
      />

      <SnapshotKpiGrid viewModel={viewModel} />

      <div className="rounded-lg border px-4">
        <div className="flex flex-col divide-y">
          <ProfileSettingsRow
            label="Employee ID"
            value={employment.employeeCode}
          />
          <ProfileSettingsRow label="Job Title" value={employment.jobTitle} />
          <ProfileSettingsRow
            label="Department"
            value={employment.department}
          />
          <ProfileSettingsRow label="Division" value={employment.division} />
          <ProfileSettingsRow
            label="Legal Entity"
            value={employment.legalEntity}
          />
          <ProfileSettingsRow
            label="Cost Center"
            value={employment.costCenter}
          />
          <ProfileSettingsRow
            label="Work Location"
            value={employment.workLocation}
          />
          <ProfileSettingsRow
            label="Employment Type"
            value={employment.employmentType}
          />
          <ProfileSettingsRow
            label="Hire Date"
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
              Reports to
            </span>
            <span className="truncate text-sm font-medium">
              {employment.manager.name}
            </span>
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
          <span>Email</span>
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
  const { preferences, emergencyContact } = viewModel.erpMock

  return (
    <div className="flex flex-col gap-8">
      <div>
        <ProfileSettingsSectionHeader
          title="Work & regional preferences"
          description="Locale, timezone, and working schedule defaults (mocked for next phase)."
          dataSource="mock"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label="Timezone"
              value={preferences.timezone}
            />
            <ProfileSettingsRow
              label="Display Language"
              value={preferences.language}
            />
            <ProfileSettingsRow
              label="Date Format"
              value={preferences.dateFormat}
            />
            <ProfileSettingsRow
              label="Default Currency"
              value={preferences.currency}
            />
            <ProfileSettingsRow
              label="Standard Working Hours"
              value={preferences.workingHours}
            />
          </div>
        </div>
      </div>

      <div>
        <ProfileSettingsSectionHeader
          title="Emergency contact"
          description="Primary HR emergency contact on file."
          dataSource="mock"
        />
        <div className="rounded-lg border px-4">
          <div className="flex flex-col divide-y">
            <ProfileSettingsRow
              label="Contact Name"
              value={emergencyContact.name}
            />
            <ProfileSettingsRow
              label="Relationship"
              value={emergencyContact.relationship}
            />
            <ProfileSettingsRow
              label="Phone Number"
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
  const { payroll } = viewModel.erpMock

  return (
    <div>
      <ProfileSettingsSectionHeader
        title="Payroll & tax summary"
        description="Masked compensation & disbursement details (mocked for next phase)."
        dataSource="mock"
      />
      <div className="rounded-lg border px-4">
        <div className="flex flex-col divide-y">
          <ProfileSettingsRow label="Pay Group" value={payroll.payGroup} />
          <ProfileSettingsRow
            label="Pay Frequency"
            value={payroll.payFrequency}
          />
          <ProfileSettingsRow
            label="Primary Bank Account"
            value={payroll.bankAccountMasked}
          />
          <ProfileSettingsRow
            label="Tax Identifier"
            value={payroll.taxIdMasked}
          />
        </div>
      </div>
    </div>
  )
}
