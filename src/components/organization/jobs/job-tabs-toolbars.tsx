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
import {
  useOrgJobFamilyOptions,
  useOrgJobGradeOptions,
} from "@/hooks/use-org-lookups"

export function JobsToolbar({
  filters,
  onPatch,
  onOpenCreate,
}: Readonly<{
  filters: JobFilters
  onPatch: (patch: Partial<JobFilters>) => void
  onOpenCreate: () => void
}>) {
  const familyOptions = useOrgJobFamilyOptions()
  const gradeOptions = useOrgJobGradeOptions()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={filters.keyword}
        placeholder="Search jobs..."
        onChange={(keyword) => onPatch({ keyword, pageNumber: 1 })}
        className="min-w-40 flex-1 sm:max-w-xs"
      />
      <OrgLookupSelect
        value={filters.familyRefId}
        options={familyOptions.options}
        placeholder="All families"
        emptyOptionValue="all"
        emptyOptionLabel="All families"
        className="w-40"
        onValueChange={(familyRefId) => onPatch({ familyRefId, pageNumber: 1 })}
      />
      <OrgLookupSelect
        value={filters.jobGradeRefId}
        options={gradeOptions.options}
        placeholder="All grades"
        emptyOptionValue="all"
        emptyOptionLabel="All grades"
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
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="inactive">Inactive</SelectItem>
        </SelectContent>
      </Select>
      <Button type="button" size="sm" className="ml-auto" onClick={onOpenCreate}>
        <PlusIcon />
        Add job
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
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="inactive">Inactive</SelectItem>
        </SelectContent>
      </Select>
      <Button type="button" size="sm" className="ml-auto" onClick={onOpenCreate}>
        <PlusIcon />
        {addLabel}
      </Button>
    </div>
  )
}
