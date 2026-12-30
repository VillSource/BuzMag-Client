import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon, XIcon } from "lucide-react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgSearchInput } from "@/components/organization/shared/org-list-primitives"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CostCenterFilters } from "@/hooks/use-org-cost-centers"
import type { CostCenterFunctionTypeItem } from "@/hooks/use-org-lookups"

function CostCenterSelectFilters({
  functionType,
  fnTypes,
  postingFilter,
  statusFilter,
  onFunctionTypeChange,
  onPostingChange,
  onStatusChange,
}: Readonly<{
  functionType: string
  fnTypes: CostCenterFunctionTypeItem[]
  postingFilter: CostCenterFilters["postingFilter"]
  statusFilter: CostCenterFilters["statusFilter"]
  onFunctionTypeChange: (v: string) => void
  onPostingChange: (v: CostCenterFilters["postingFilter"]) => void
  onStatusChange: (v: CostCenterFilters["statusFilter"]) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <Select value={functionType} onValueChange={(v) => onFunctionTypeChange(v ?? "all")}>
        <SelectTrigger className="w-40">
          <SelectValue
            placeholder={_adminOrgT("organization.text.ka7b25de0b0", {
              defaultValue: "All functions",
            })}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {_adminOrgT("organization.text.ka7b25de0b0", { defaultValue: "All functions" })}
          </SelectItem>
          {fnTypes.map((ft) => (
            <SelectItem key={ft.key} value={ft.key}>
              {ft.displayName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={postingFilter}
        onValueChange={(v) => onPostingChange((v ?? "all") as CostCenterFilters["postingFilter"])}
      >
        <SelectTrigger className="w-32">
          <SelectValue
            placeholder={_adminOrgT("organization.text.kb5bb5e2a72", { defaultValue: "Posting" })}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {_adminOrgT("organization.text.ke1957bbe57", { defaultValue: "All posting" })}
          </SelectItem>
          <SelectItem value="open">
            {_adminOrgT("organization.text.kcf9b77061f", { defaultValue: "Open" })}
          </SelectItem>
          <SelectItem value="blocked">
            {_adminOrgT("organization.text.k99613c74ce", { defaultValue: "Blocked" })}
          </SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={statusFilter}
        onValueChange={(v) => onStatusChange((v ?? "all") as CostCenterFilters["statusFilter"])}
      >
        <SelectTrigger className="w-28">
          <SelectValue
            placeholder={_adminOrgT("organization.text.kbae7d5be70", { defaultValue: "Status" })}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {_adminOrgT("organization.text.k543fccc982", { defaultValue: "All status" })}
          </SelectItem>
          <SelectItem value="active">
            {_adminOrgT("organization.text.ka733b809d2", { defaultValue: "Active" })}
          </SelectItem>
          <SelectItem value="inactive">
            {_adminOrgT("organization.text.k09af574c7f", { defaultValue: "Inactive" })}
          </SelectItem>
        </SelectContent>
      </Select>
    </>
  )
}

export function CostCentersToolbar({
  isMobile,
  legalEntityRefId,
  legalEntityOptions,
  keyword,
  functionType,
  fnTypes,
  postingFilter,
  statusFilter,
  hasFilters,
  onLegalEntityChange,
  onKeywordChange,
  onFunctionTypeChange,
  onPostingChange,
  onStatusChange,
  onClear,
  onOpenCreate,
}: Readonly<{
  isMobile: boolean
  legalEntityRefId: string
  legalEntityOptions: UnifiedOptionItemDto[]
  keyword: string
  functionType: string
  fnTypes: CostCenterFunctionTypeItem[]
  postingFilter: CostCenterFilters["postingFilter"]
  statusFilter: CostCenterFilters["statusFilter"]
  hasFilters: boolean
  onLegalEntityChange: (v: string) => void
  onKeywordChange: (v: string) => void
  onFunctionTypeChange: (v: string) => void
  onPostingChange: (v: CostCenterFilters["postingFilter"]) => void
  onStatusChange: (v: CostCenterFilters["statusFilter"]) => void
  onClear: () => void
  onOpenCreate: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgLookupSelect
        value={legalEntityRefId}
        options={legalEntityOptions}
        placeholder={_adminOrgT("organization.text.kf6d9ad9928", {
          defaultValue: "All legal entities",
        })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.shared.allLegalEntities")}
        className="w-44"
        ariaLabel={_adminOrgT("orgUi.shared.legalEntityFilterAria")}
        onValueChange={onLegalEntityChange}
      />
      <OrgSearchInput
        value={keyword}
        placeholder={_adminOrgT("organization.text.k87f9fba3b9", {
          defaultValue: "Search cost centers...",
        })}
        onChange={onKeywordChange}
        className="min-w-40 flex-1 sm:max-w-xs"
      />
      <CostCenterSelectFilters
        functionType={functionType}
        fnTypes={fnTypes}
        postingFilter={postingFilter}
        statusFilter={statusFilter}
        onFunctionTypeChange={onFunctionTypeChange}
        onPostingChange={onPostingChange}
        onStatusChange={onStatusChange}
      />
      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          <XIcon />
          {_adminOrgT("organization.text.k719ea396ad", { defaultValue: "Clear" })}
        </Button>
      )}
      {isMobile && (
        <Button
          type="button"
          size="icon"
          aria-label={_adminOrgT("organization.text.kc4aeed290d", {
            defaultValue: "Add cost center",
          })}
          className="ml-auto shrink-0"
          onClick={onOpenCreate}
        >
          <PlusIcon />
        </Button>
      )}
    </div>
  )
}
