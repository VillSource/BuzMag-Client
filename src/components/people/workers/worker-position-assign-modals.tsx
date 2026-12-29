import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { AssignWorkerPositionCommand } from "@/api/generated/types/AssignWorkerPositionCommand"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useOrgPositionLookupOptions } from "@/hooks/use-org-lookups"
import {
  usePeopleAssignmentTypeOptions,
  usePeopleTaxBranchOptions,
} from "@/hooks/use-people-lookups"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export { WorkerTransferPrimaryModal } from "@/components/people/workers/worker-transfer-primary-modal"

interface AssignSeatState {
  positionRefId: string
  assignmentType: string
  isPrimary: boolean
  fte: string
  branchRefId: string
  effectiveFrom: string
  effectiveTo: string
  reason: string
}

function AssignSeatFormFields({
  legalEntityRefId,
  state,
  onPatch,
}: Readonly<{
  legalEntityRefId: string
  state: AssignSeatState
  onPatch: (patch: Partial<AssignSeatState>) => void
}>) {
  const { t: tPeople } = useTranslation()

  const posOpts = useOrgPositionLookupOptions(legalEntityRefId)
  const assignTypes = usePeopleAssignmentTypeOptions()
  const branchOpts = usePeopleTaxBranchOptions(legalEntityRefId)

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label>{tPeople("people.text_213153c8e5")}</Label>
        <OrgLookupSelect
          value={state.positionRefId}
          onValueChange={(positionRefId) => onPatch({ positionRefId })}
          options={posOpts.options}
          placeholder={tPeople("people.text_7a0abbbd89")}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_a88dbfe543")}</Label>
          <OrgLookupSelect
            value={state.assignmentType}
            onValueChange={(assignmentType) =>
              onPatch({
                assignmentType,
                ...(assignmentType === "Primary" ? { isPrimary: true } : {}),
              })
            }
            options={assignTypes.options}
            placeholder={tPeople("people.text_3deb745651")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_3c575193c0")}</Label>
          <Input
            type="number"
            min={1}
            max={100}
            value={state.fte}
            onChange={(e) => onPatch({ fte: e.target.value })}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_d0e71fd981")}</Label>
          <PeopleDatePicker
            value={state.effectiveFrom}
            onChange={(effectiveFrom) => onPatch({ effectiveFrom })}
            clearable={false}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_07f1b26975")}</Label>
          <PeopleDatePicker
            value={state.effectiveTo}
            onChange={(effectiveTo) => onPatch({ effectiveTo })}
            placeholder={tPeople("people.text_ea72403842")}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>{tPeople("people.text_c37c56a037")}</Label>
        <OrgLookupSelect
          value={state.branchRefId}
          onValueChange={(branchRefId) => onPatch({ branchRefId })}
          options={branchOpts.options}
          placeholder={tPeople("people.text_80f8aa6ac7")}
          emptyOptionValue=""
          emptyOptionLabel={tPeople("people.text_80f8aa6ac7")}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={state.isPrimary}
          onCheckedChange={(c) => onPatch({ isPrimary: Boolean(c) })}
        />
        {tPeople("people.text_cbbe7e568d")}
      </label>
      <div className="flex flex-col gap-1.5">
        <Label>{tPeople("people.text_f219cc0614")}</Label>
        <Input value={state.reason} onChange={(e) => onPatch({ reason: e.target.value })} />
      </div>
    </>
  )
}

export function WorkerAssignSeatModal({
  open,
  workRelationshipRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onAssign,
}: Readonly<{
  open: boolean
  workRelationshipRefId: string
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onAssign: (body: AssignWorkerPositionCommand) => Promise<unknown>
}>) {
  if (!open) {
    return null
  }
  return (
    <AssignSeatInner
      workRelationshipRefId={workRelationshipRefId}
      legalEntityRefId={legalEntityRefId}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onAssign={onAssign}
    />
  )
}

function AssignSeatInner({
  workRelationshipRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onAssign,
}: Readonly<{
  workRelationshipRefId: string
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onAssign: (body: AssignWorkerPositionCommand) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [state, setState] = React.useState<AssignSeatState>(() => ({
    positionRefId: "",
    assignmentType: "Secondary",
    isPrimary: false,
    fte: "100",
    branchRefId: "",
    effectiveFrom: todayDateInputValue(),
    effectiveTo: "",
    reason: "",
  }))

  const canSubmit = Boolean(state.positionRefId && state.assignmentType && state.effectiveFrom)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effFromUtc = fromDateInputValue(state.effectiveFrom)
    if (!canSubmit || !effFromUtc || isPending) {
      return
    }
    try {
      await onAssign({
        workRelationshipRefId,
        positionRefId: state.positionRefId,
        assignmentType: state.assignmentType,
        isPrimary: state.isPrimary,
        ftePercentage: toSafeNumber(state.fte, 100),
        workLocationTaxBranchRefId: normalizeNullableText(state.branchRefId),
        effectiveFromUtc: effFromUtc,
        effectiveToUtc: fromDateInputValue(state.effectiveTo),
        reason: normalizeNullableText(state.reason),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title={tPeople("people.text_4b540399ba")}
      description={tPeople("people.text_b3d5d5cf4b")}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="assign-seat-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_a3c630e8e0")}
          </Button>
        </>
      }
    >
      <form
        id="assign-seat-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <AssignSeatFormFields
          legalEntityRefId={legalEntityRefId}
          state={state}
          onPatch={(p) => setState((prev) => ({ ...prev, ...p }))}
        />
      </form>
    </OrgResponsiveModal>
  )
}
