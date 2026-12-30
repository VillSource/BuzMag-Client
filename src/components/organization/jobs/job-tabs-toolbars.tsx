import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon } from "lucide-react"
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
import type { JobCatalogFilters } from "@/hooks/use-org-job-catalogs"
import type { JobFilters } from "@/hooks/use-org-jobs"
import { useOrgJobFamilyOptions, useOrgJobGradeOptions } from "@/hooks/use-org-lookups"

export function JobsToolbar({
  filters,
  onPatch,
  onOpenCreate,
}: Readonly<{
  filters: JobFilters
  onPatch: (patch: Partial<JobFilters>) => void
  onOpenCreate: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const familyOptions = useOrgJobFamilyOptions()
  const gradeOptions = useOrgJobGradeOptions()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={filters.keyword}
        placeholder={_adminOrgT("organization.text.k7ebe8e44dc", {
          defaultValue: "Search jobs...",
        })}
        onChange={(keyword) => onPatch({ keyword, pageNumber: 1 })}
        className="min-w-40 flex-1 sm:max-w-xs"
      />
      <OrgLookupSelect
        value={filters.familyRefId}
        options={familyOptions.options}
        placeholder={_adminOrgT("organization.text.k7a3d99acec", { defaultValue: "All families" })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.jobs.filters.allFamilies")}
        className="w-40"
        onValueChange={(familyRefId) => onPatch({ familyRefId, pageNumber: 1 })}
      />
      <OrgLookupSelect
        value={filters.jobGradeRefId}
        options={gradeOptions.options}
        placeholder={_adminOrgT("organization.text.k614d8ab38c", { defaultValue: "All grades" })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.jobs.filters.allGrades")}
        className="w-36"
        onValueChange={(jobGradeRefId) => onPatch({ jobGradeRefId, pageNumber: 1 })}
      />
      <Select
        value={filters.statusFilter}
        onValueChange={(v) =>
          onPatch({
            statusFilter: (v ?? "all") as JobFilters["statusFilter"],
            pageNumber: 1,
          })
        }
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
      <Button type="button" size="sm" className="ml-auto" onClick={onOpenCreate}>
        <PlusIcon />
        {_adminOrgT("organization.text.k935b63997f", { defaultValue: "Add job" })}
      </Button>
    </div>
  )
}

export function JobCatalogToolbar({
  placeholder,
  addLabel,
  filters,
  onPatch,
  onOpenCreate,
}: Readonly<{
  placeholder: string
  addLabel: string
  filters: JobCatalogFilters
  onPatch: (patch: Partial<JobCatalogFilters>) => void
  onOpenCreate: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={filters.keyword}
        placeholder={placeholder}
        onChange={(keyword) => onPatch({ keyword, pageNumber: 1 })}
        className="min-w-44 flex-1 sm:max-w-xs"
      />
      <Select
        value={filters.statusFilter}
        onValueChange={(v) =>
          onPatch({
            statusFilter: (v ?? "all") as JobCatalogFilters["statusFilter"],
            pageNumber: 1,
          })
        }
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
      <Button type="button" size="sm" className="ml-auto" onClick={onOpenCreate}>
        <PlusIcon />
        {addLabel}
      </Button>
    </div>
  )
}
