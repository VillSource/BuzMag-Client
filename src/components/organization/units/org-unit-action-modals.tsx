import * as React from "react"
import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import {
  useOrgPositionLookupOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"
import { collectSubtreeIds } from "@/lib/organization/org-tree-helpers"

const EMPTY_TREE: OrganizationTreeNodeResponse[] = []

export interface OrgUnitMoveModalProps {
  open: boolean
  unitRefId: string | null
  unitLabel: string
  currentParentRefId: string | null
  legalEntityRefId: string
  treeNodes?: OrganizationTreeNodeResponse[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onMove: (refId: string, parentRefId: string | null) => Promise<unknown>
}

function OrgUnitMoveInner({
  unitRefId,
  unitLabel,
  currentParentRefId,
  legalEntityRefId,
  treeNodes = EMPTY_TREE,
  isPending,
  onOpenChange,
  onMove,
}: Readonly<Omit<OrgUnitMoveModalProps, "open">>) {
  const [parentRefId, setParentRefId] = React.useState(currentParentRefId ?? "")
  const unitOptions = useOrgUnitOptions(legalEntityRefId, true)

  const blockedIds = React.useMemo(
    () => (unitRefId ? collectSubtreeIds(treeNodes, unitRefId) : new Set<string>()),
    [treeNodes, unitRefId]
  )
  const eligibleOptions = React.useMemo(
    () => unitOptions.options.filter((opt) => !blockedIds.has(opt.value)),
    [blockedIds, unitOptions.options]
  )

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!unitRefId || isPending) {
      return
    }
    try {
      await onMove(unitRefId, parentRefId || null)
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => {
        if (!isPending) {
          onOpenChange(n)
        }
      }}
      title="Move organization unit"
      description={`Choose a new parent for ${unitLabel} or promote it to root.`}
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="org-unit-move-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Move unit
          </Button>
        </>
      }
    >
      <form id="org-unit-move-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
        <Field>
          <FieldLabel>New parent unit</FieldLabel>
          <OrgLookupSelect
            value={parentRefId}
            options={eligibleOptions}
            placeholder="Promote to root unit"
            emptyOptionValue=""
            emptyOptionLabel="Root unit (no parent)"
            onValueChange={setParentRefId}
          />
        </Field>
      </form>
    </OrgResponsiveModal>
  )
}

export function OrgUnitMoveModal({ open, ...rest }: Readonly<OrgUnitMoveModalProps>) {
  if (!open) {
    return null
  }
  return <OrgUnitMoveInner key={rest.unitRefId ?? "move"} {...rest} />
}

export interface OrgUnitManagerModalProps {
  open: boolean
  unitRefId: string | null
  unitLabel: string
  currentManagerRefId: string | null
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onAssign: (
    refId: string,
    managerRefId: string | null,
    allowExternalManager: boolean
  ) => Promise<unknown>
}

function OrgUnitManagerInner({
  unitRefId,
  unitLabel,
  currentManagerRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onAssign,
}: Readonly<Omit<OrgUnitManagerModalProps, "open">>) {
  const [managerRefId, setManagerRefId] = React.useState(currentManagerRefId ?? "")
  const [allowExternal, setAllowExternal] = React.useState(false)
  const positions = useOrgPositionLookupOptions(legalEntityRefId, true)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!unitRefId || isPending) {
      return
    }
    try {
      await onAssign(unitRefId, managerRefId || null, allowExternal)
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => {
        if (!isPending) {
          onOpenChange(n)
        }
      }}
      title="Assign manager position"
      description={`Select or clear the manager position for ${unitLabel}.`}
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="org-unit-manager-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Save manager
          </Button>
        </>
      }
    >
      <form id="org-unit-manager-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
        <Field>
          <FieldLabel>Manager position</FieldLabel>
          <OrgLookupSelect
            value={managerRefId}
            options={positions.options}
            placeholder="Vacant (clear manager)"
            emptyOptionValue=""
            emptyOptionLabel="Vacant (clear manager)"
            onValueChange={setManagerRefId}
          />
        </Field>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Checkbox
            checked={allowExternal}
            onCheckedChange={(checked) => setAllowExternal(Boolean(checked))}
          />
          Allow manager position from outside this unit
        </label>
      </form>
    </OrgResponsiveModal>
  )
}

export function OrgUnitManagerModal({ open, ...rest }: Readonly<OrgUnitManagerModalProps>) {
  if (!open) {
    return null
  }
  return <OrgUnitManagerInner key={rest.unitRefId ?? "mgr"} {...rest} />
}
