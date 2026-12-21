import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"

function opt(value: string, label: string): UnifiedOptionItemDto {
  return { value, label, description: null, disable: false, metadata: {} }
}

export const FALLBACK_GENDERS: UnifiedOptionItemDto[] = [
  opt("Male", "Male"),
  opt("Female", "Female"),
  opt("NonBinary", "Non-Binary"),
  opt("Unspecified", "Unspecified"),
]

export const FALLBACK_ID_TYPES: UnifiedOptionItemDto[] = [
  opt("NationalId", "National ID"),
  opt("Passport", "Passport"),
  opt("TaxId", "Tax ID"),
  opt("WorkPermit", "Work Permit"),
  opt("DriverLicense", "Driver License"),
  opt("Other", "Other"),
]

export const FALLBACK_WORKER_TYPES: UnifiedOptionItemDto[] = [
  opt("Employee", "Employee"),
  opt("ContingentWorker", "Contingent Worker"),
  opt("Contractor", "Contractor"),
  opt("NonWorker", "Non-Worker"),
]

export const FALLBACK_ENGAGEMENT_CATEGORIES: UnifiedOptionItemDto[] = [
  opt("FullTimePermanent", "Full-Time Permanent"),
  opt("PartTimePermanent", "Part-Time Permanent"),
  opt("FixedTerm", "Fixed Term"),
  opt("Contractor", "Contractor"),
  opt("Intern", "Intern"),
  opt("Temporary", "Temporary"),
]

export const FALLBACK_RELATIONSHIP_STATUSES: UnifiedOptionItemDto[] = [
  opt("PreHire", "Pre-Hire"),
  opt("Probation", "Probation"),
  opt("Active", "Active"),
  opt("OnLeave", "On Leave"),
  opt("Suspended", "Suspended"),
  opt("Terminated", "Terminated"),
  opt("Cancelled", "Cancelled"),
]

export const FALLBACK_ASSIGNMENT_TYPES: UnifiedOptionItemDto[] = [
  opt("Primary", "Primary"),
  opt("Secondary", "Secondary"),
  opt("Acting", "Acting"),
  opt("Secondment", "Secondment"),
]

export const FALLBACK_TERMINATION_CATEGORIES: UnifiedOptionItemDto[] = [
  opt("Voluntary", "Voluntary"),
  opt("Involuntary", "Involuntary"),
  opt("EndOfContract", "End of Contract"),
  opt("Retirement", "Retirement"),
  opt("MutualAgreement", "Mutual Agreement"),
]

export const FALLBACK_ACTION_TYPES: UnifiedOptionItemDto[] = [
  opt("CreatePerson", "Create Person"),
  opt("ChangeLegalName", "Change Legal Name"),
  opt("Hire", "Hire"),
  opt("Rehire", "Rehire"),
  opt("ConfirmProbation", "Confirm Probation"),
  opt("ExtendProbation", "Extend Probation"),
  opt("TransferPosition", "Transfer Position"),
  opt("AssignPosition", "Assign Position"),
  opt("EndPositionAssignment", "End Position Assignment"),
  opt("ScheduleCostAllocation", "Schedule Cost Allocation"),
  opt("LeaveOfAbsence", "Leave of Absence"),
  opt("ReturnFromLeave", "Return from Leave"),
  opt("Suspend", "Suspend"),
  opt("Reinstate", "Reinstate"),
  opt("Terminate", "Terminate"),
]
