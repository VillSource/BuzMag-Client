import type { ErpProfileMockData } from "@/lib/profile/profile-types"

/**
 * TODO(next-phase): Replace this mock builder with live ERP self-service APIs
 * (worker engagement, organization unit, leave balance, payroll summary, and
 * emergency contacts) once backend endpoints are provided.
 */
export function buildMockErpProfile(options: {
  legalEntityName?: string | null
  roleLabel?: string | null
}): ErpProfileMockData {
  const legalEntity = options.legalEntityName?.trim() || "Northwind Retail HQ"
  const jobTitle = options.roleLabel?.trim() || "Operations Director"

  return {
    employment: {
      employeeCode: "EMP-2048",
      jobTitle,
      department: "Enterprise Operations",
      division: "Commercial & Supply Chain",
      legalEntity,
      costCenter: "CC-4100 · Operations HQ",
      workLocation: "Bangkok Central Tower · Floor 14",
      employmentType: "Full-time · Permanent",
      workStatus: "Active",
      hireDate: "2022-03-14",
      tenureLabel: "4 yrs 9 mos",
      directReportsCount: 12,
      manager: {
        name: "Elena Vance",
        title: "VP of Global Operations",
        email: "elena.vance@northwind.example",
        initials: "EV",
      },
    },
    snapshot: {
      leaveBalanceDays: 14.5,
      pendingApprovalsCount: 6,
      activeTasksCount: 9,
      shiftSchedule: "Mon–Fri · 09:00–18:00",
    },
    preferences: {
      timezone: "Asia/Bangkok (UTC+07:00)",
      language: "English (US)",
      dateFormat: "DD MMM YYYY",
      currency: "USD ($)",
      workingHours: "09:00 – 18:00",
    },
    payroll: {
      payGroup: "Executive & Salaried Monthly",
      payFrequency: "Monthly (28th)",
      bankAccountMasked: "•••• •••• 4829 (KBANK)",
      taxIdMasked: "•••-••-9142",
    },
    emergencyContact: {
      name: "Jordan Lee",
      relationship: "Spouse",
      phone: "+66 81 555 0194",
    },
  }
}
