import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { useOrgPositionLookupOptions, useOrgUnitOptions } from "@/hooks/use-org-lookups"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
      title={_adminOrgT("organization.text.kc59b9563c5", {
        defaultValue: "Move organization unit",
      })}
      description={_adminOrgT("orgUi.units.moveModal.description", { unitLabel })}
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("organization.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="org-unit-move-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("organization.text.k98e0743dcf", { defaultValue: "Move unit" })}
          </Button>
        </>
      }
    >
      <form
        id="org-unit-move-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k9831027f1e", { defaultValue: "New parent unit" })}
          </FieldLabel>
          <OrgLookupSelect
            value={parentRefId}
            options={eligibleOptions}
            placeholder={_adminOrgT("organization.text.kd620cdd50f", {
              defaultValue: "Promote to root unit",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.units.form.rootUnitOption")}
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
      title={_adminOrgT("organization.text.k6857216713", {
        defaultValue: "Assign manager position",
      })}
      description={_adminOrgT("orgUi.units.managerModal.description", { unitLabel })}
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("organization.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="org-unit-manager-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("organization.text.k0b7b43c917", { defaultValue: "Save manager" })}
          </Button>
        </>
      }
    >
      <form
        id="org-unit-manager-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kc82db935de", { defaultValue: "Manager position" })}
          </FieldLabel>
          <OrgLookupSelect
            value={managerRefId}
            options={positions.options}
            placeholder={_adminOrgT("organization.text.k8f885e4dc9", {
              defaultValue: "Vacant (clear manager)",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.units.managerModal.vacantOption")}
            onValueChange={setManagerRefId}
          />
        </Field>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Checkbox
            checked={allowExternal}
            onCheckedChange={(checked) => setAllowExternal(Boolean(checked))}
          />
          {_adminOrgT("organization.text.k5704ad07bd", {
            defaultValue: "Allow manager position from outside this unit",
          })}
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
