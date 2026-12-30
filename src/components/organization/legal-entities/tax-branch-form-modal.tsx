import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { AddTaxBranchRequest } from "@/api/generated/types/AddTaxBranchRequest"
import type { TaxBranchResponse } from "@/api/generated/types/TaxBranchResponse"
import type { UpdateTaxBranchRequest } from "@/api/generated/types/UpdateTaxBranchRequest"
import {
  TaxBranchFields,
  type BranchFormState,
} from "@/components/organization/legal-entities/tax-branch-form-fields"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  fromDateInputValue,
  normalizeNullableText,
  safeStr,
  toDateInputValue,
} from "@/lib/organization/org-api-parsers"

const EMPTY_BRANCH: BranchFormState = {
  branchCode: "",
  name: "",
  intlName: "",
  taxSubId: "",
  registeredDate: "",
  rawAddress: "",
  district: "",
  province: "",
  postalCode: "",
  country: "",
}

function buildInitialBranch(branch: TaxBranchResponse | null): BranchFormState {
  if (!branch) {
    return EMPTY_BRANCH
  }
  const addr = branch.address
  return {
    branchCode: branch.branchCode,
    name: branch.name,
    intlName: branch.intlName,
    taxSubId: safeStr(branch.taxSubId),
    registeredDate: toDateInputValue(branch.registeredDate),
    rawAddress: safeStr(addr.rawAddress),
    district: safeStr(addr.district),
    province: safeStr(addr.province),
    postalCode: safeStr(addr.postalCode),
    country: safeStr(addr.country),
  }
}

export interface TaxBranchFormModalProps {
  open: boolean
  branch: TaxBranchResponse | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (body: AddTaxBranchRequest) => Promise<unknown>
  onUpdate: (refId: string, body: UpdateTaxBranchRequest) => Promise<unknown>
}

function TaxBranchFormInner({
  branch,
  isPending,
  onOpenChange,
  onAdd,
  onUpdate,
}: Readonly<Omit<TaxBranchFormModalProps, "open">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(branch)
  const [form, setForm] = React.useState(() => buildInitialBranch(branch))

  const setField = <K extends keyof BranchFormState>(key: K, val: BranchFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const canSubmit =
    Boolean(form.name.trim()) &&
    Boolean(form.intlName.trim()) &&
    (isEdit || Boolean(form.branchCode.trim()))

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    const base = {
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      taxSubId: normalizeNullableText(form.taxSubId),
      registeredDate: fromDateInputValue(form.registeredDate),
      address: {
        rawAddress: normalizeNullableText(form.rawAddress),
        district: normalizeNullableText(form.district),
        province: normalizeNullableText(form.province),
        postalCode: normalizeNullableText(form.postalCode),
        country: normalizeNullableText(form.country),
      },
    }
    try {
      if (branch) {
        await onUpdate(branch.refId, base)
      } else {
        await onAdd({ ...base, branchCode: form.branchCode.trim(), isActive: true })
      }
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
      title={
        isEdit
          ? _adminOrgT("organization.text.k5e3fcbb803", { defaultValue: "Edit tax branch" })
          : _adminOrgT("organization.text.keb00302f56", { defaultValue: "Add tax branch" })
      }
      description={
        branch
          ? _adminOrgT("orgUi.legalEntities.taxBranches.modal.editDescription", {
              branchCode: branch.branchCode,
            })
          : _adminOrgT("orgUi.legalEntities.taxBranches.modal.createDescription")
      }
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
          <Button type="submit" form="org-tax-branch-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("organization.text.k8e659110df", { defaultValue: "Save branch" })
              : _adminOrgT("organization.text.ke25a5e29f0", { defaultValue: "Add branch" })}
          </Button>
        </>
      }
    >
      <form
        id="org-tax-branch-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <TaxBranchFields form={form} isEdit={isEdit} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function TaxBranchFormModal({ open, ...rest }: Readonly<TaxBranchFormModalProps>) {
  if (!open) {
    return null
  }
  return <TaxBranchFormInner key={rest.branch?.refId ?? "new"} {...rest} />
}
