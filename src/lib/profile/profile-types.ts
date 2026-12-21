import type { UserProfile } from "@/adapters/types"
import type { TenantStatusDto } from "@/api/generated/types/TenantStatusDto"
import type { UserDto } from "@/api/generated/types/UserDto"
import type { UserSessionDto } from "@/api/generated/types/UserSessionDto"

export interface ErpManagerSummary {
  name: string
  title: string
  email: string
  initials: string
}

export interface ErpEmploymentMock {
  employeeCode: string
  jobTitle: string
  department: string
  division: string
  legalEntity: string
  costCenter: string
  workLocation: string
  employmentType: string
  workStatus: "Active" | "On Leave" | "Probation"
  hireDate: string
  tenureLabel: string
  directReportsCount: number
  manager: ErpManagerSummary
}

export interface ErpSnapshotMock {
  leaveBalanceDays: number
  pendingApprovalsCount: number
  activeTasksCount: number
  shiftSchedule: string
}

export interface ErpPreferencesMock {
  timezone: string
  language: string
  dateFormat: string
  currency: string
  workingHours: string
}

export interface ErpPayrollSummaryMock {
  payGroup: string
  payFrequency: string
  bankAccountMasked: string
  taxIdMasked: string
}

export interface ErpEmergencyContactMock {
  name: string
  relationship: string
  phone: string
}

/**
 * ERP-specific profile data mocked for Phase 1.
 * Will be replaced by dedicated self-service worker/HR APIs in the next phase.
 */
export interface ErpProfileMockData {
  employment: ErpEmploymentMock
  snapshot: ErpSnapshotMock
  preferences: ErpPreferencesMock
  payroll: ErpPayrollSummaryMock
  emergencyContact: ErpEmergencyContactMock
}

export interface ProfileIdentityData {
  id: string
  userName: string
  firstName: string
  lastName: string
  fullName: string
  initials: string
  email: string
  phoneNumber: string
  imageUrl: string | null
  isActive: boolean
  emailConfirmed: boolean
  twoFactorEnabled: boolean
  roleLabel: string
}

export interface ProfileViewModel {
  identity: ProfileIdentityData
  rawUser: UserDto | undefined
  fallbackUser: UserProfile | null
  tenantStatus: TenantStatusDto | undefined
  sessions: UserSessionDto[]
  permissions: string[]
  erpMock: ErpProfileMockData
  isUsingFallbackIdentity: boolean
}
