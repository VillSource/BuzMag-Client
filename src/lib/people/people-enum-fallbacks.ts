import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import i18n from "@/lib/i18n"

function opt(value: string, labelKey: string): UnifiedOptionItemDto {
  return {
    value,
    get label() {
      return i18n.t(labelKey)
    },
    description: null,
    disable: false,
    metadata: {},
  }
}

export const FALLBACK_GENDERS: UnifiedOptionItemDto[] = [
  opt("Male", "peopleUi.shared.enums.gender.Male"),
  opt("Female", "peopleUi.shared.enums.gender.Female"),
  opt("NonBinary", "peopleUi.shared.enums.gender.NonBinary"),
  opt("Unspecified", "peopleUi.shared.enums.gender.Unspecified"),
]

export const FALLBACK_ID_TYPES: UnifiedOptionItemDto[] = [
  opt("NationalId", "peopleUi.shared.enums.identificationType.NationalId"),
  opt("Passport", "peopleUi.shared.enums.identificationType.Passport"),
  opt("TaxId", "peopleUi.shared.enums.identificationType.TaxId"),
  opt("WorkPermit", "peopleUi.shared.enums.identificationType.WorkPermit"),
  opt("DriverLicense", "peopleUi.shared.enums.identificationType.DriverLicense"),
  opt("Other", "peopleUi.shared.enums.identificationType.Other"),
]

export const FALLBACK_WORKER_TYPES: UnifiedOptionItemDto[] = [
  opt("Employee", "peopleUi.shared.enums.workerType.Employee"),
  opt("ContingentWorker", "peopleUi.shared.enums.workerType.ContingentWorker"),
  opt("Contractor", "peopleUi.shared.enums.workerType.Contractor"),
  opt("NonWorker", "peopleUi.shared.enums.workerType.NonWorker"),
]

export const FALLBACK_ENGAGEMENT_CATEGORIES: UnifiedOptionItemDto[] = [
  opt("FullTimePermanent", "peopleUi.shared.enums.engagementCategory.FullTimePermanent"),
  opt("PartTimePermanent", "peopleUi.shared.enums.engagementCategory.PartTimePermanent"),
  opt("FixedTerm", "peopleUi.shared.enums.engagementCategory.FixedTerm"),
  opt("Contractor", "peopleUi.shared.enums.engagementCategory.Contractor"),
  opt("Intern", "peopleUi.shared.enums.engagementCategory.Intern"),
  opt("Temporary", "peopleUi.shared.enums.engagementCategory.Temporary"),
]

export const FALLBACK_RELATIONSHIP_STATUSES: UnifiedOptionItemDto[] = [
  opt("PreHire", "peopleUi.shared.enums.relationshipStatus.PreHire"),
  opt("Probation", "peopleUi.shared.enums.relationshipStatus.Probation"),
  opt("Active", "peopleUi.shared.enums.relationshipStatus.Active"),
  opt("OnLeave", "peopleUi.shared.enums.relationshipStatus.OnLeave"),
  opt("Suspended", "peopleUi.shared.enums.relationshipStatus.Suspended"),
  opt("Terminated", "peopleUi.shared.enums.relationshipStatus.Terminated"),
  opt("Cancelled", "peopleUi.shared.enums.relationshipStatus.Cancelled"),
]

export const FALLBACK_ASSIGNMENT_TYPES: UnifiedOptionItemDto[] = [
  opt("Primary", "peopleUi.shared.enums.assignmentType.Primary"),
  opt("Secondary", "peopleUi.shared.enums.assignmentType.Secondary"),
  opt("Acting", "peopleUi.shared.enums.assignmentType.Acting"),
  opt("Secondment", "peopleUi.shared.enums.assignmentType.Secondment"),
]

export const FALLBACK_TERMINATION_CATEGORIES: UnifiedOptionItemDto[] = [
  opt("Voluntary", "peopleUi.shared.enums.terminationCategory.Voluntary"),
  opt("Involuntary", "peopleUi.shared.enums.terminationCategory.Involuntary"),
  opt("EndOfContract", "peopleUi.shared.enums.terminationCategory.EndOfContract"),
  opt("Retirement", "peopleUi.shared.enums.terminationCategory.Retirement"),
  opt("MutualAgreement", "peopleUi.shared.enums.terminationCategory.MutualAgreement"),
]

export const FALLBACK_ACTION_TYPES: UnifiedOptionItemDto[] = [
  opt("CreatePerson", "peopleUi.shared.enums.workforceActionType.CreatePerson"),
  opt("ChangeLegalName", "peopleUi.shared.enums.workforceActionType.ChangeLegalName"),
  opt("Hire", "peopleUi.shared.enums.workforceActionType.Hire"),
  opt("Rehire", "peopleUi.shared.enums.workforceActionType.Rehire"),
  opt("ConfirmProbation", "peopleUi.shared.enums.workforceActionType.ConfirmProbation"),
  opt("ExtendProbation", "peopleUi.shared.enums.workforceActionType.ExtendProbation"),
  opt("TransferPosition", "peopleUi.shared.enums.workforceActionType.TransferPosition"),
  opt("AssignPosition", "peopleUi.shared.enums.workforceActionType.AssignPosition"),
  opt("EndPositionAssignment", "peopleUi.shared.enums.workforceActionType.EndPositionAssignment"),
  opt("ScheduleCostAllocation", "peopleUi.shared.enums.workforceActionType.ScheduleCostAllocation"),
  opt("LeaveOfAbsence", "peopleUi.shared.enums.workforceActionType.LeaveOfAbsence"),
  opt("ReturnFromLeave", "peopleUi.shared.enums.workforceActionType.ReturnFromLeave"),
  opt("Suspend", "peopleUi.shared.enums.workforceActionType.Suspend"),
  opt("Reinstate", "peopleUi.shared.enums.workforceActionType.Reinstate"),
  opt("Terminate", "peopleUi.shared.enums.workforceActionType.Terminate"),
]
