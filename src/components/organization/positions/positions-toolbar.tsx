import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { XIcon } from "lucide-react"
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
import type { PositionFilters } from "@/hooks/use-org-positions"

function PositionsSelectFilters({
  leadershipFilter,
  statusFilter,
  onLeadershipChange,
  onStatusChange,
}: Readonly<{
  leadershipFilter: PositionFilters["leadershipFilter"]
  statusFilter: PositionFilters["statusFilter"]
  onLeadershipChange: (v: PositionFilters["leadershipFilter"]) => void
  onStatusChange: (v: PositionFilters["statusFilter"]) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <Select
        value={leadershipFilter}
        onValueChange={(v) =>
          onLeadershipChange((v ?? "all") as PositionFilters["leadershipFilter"])
        }
      >
        <SelectTrigger className="w-34">
          <SelectValue
            placeholder={_adminOrgT("organization.text.k5a4faa8d9d", { defaultValue: "Role type" })}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {_adminOrgT("organization.text.kab4aa5992c", { defaultValue: "All seats" })}
          </SelectItem>
          <SelectItem value="leadership">
            {_adminOrgT("organization.text.kf5427e8f6f", { defaultValue: "Leadership" })}
          </SelectItem>
          <SelectItem value="non-leadership">
            {_adminOrgT("organization.text.ka7abed83ed", { defaultValue: "Individual" })}
          </SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={statusFilter}
        onValueChange={(v) => onStatusChange((v ?? "all") as PositionFilters["statusFilter"])}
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

export interface PositionsToolbarProps {
  legalEntityRefId: string
  legalEntityOptions: UnifiedOptionItemDto[]
  keyword: string
  orgUnitRefId: string
  unitOptions: UnifiedOptionItemDto[]
  jobRefId: string
  jobOptions: UnifiedOptionItemDto[]
  jobGradeRefId: string
  gradeOptions: UnifiedOptionItemDto[]
  leadershipFilter: PositionFilters["leadershipFilter"]
  statusFilter: PositionFilters["statusFilter"]
  hasFilters: boolean
  onLegalEntityChange: (v: string) => void
  onKeywordChange: (v: string) => void
  onOrgUnitChange: (v: string) => void
  onJobChange: (v: string) => void
  onGradeChange: (v: string) => void
  onLeadershipChange: (v: PositionFilters["leadershipFilter"]) => void
  onStatusChange: (v: PositionFilters["statusFilter"]) => void
  onClear: () => void
}

export function PositionsToolbar(props: Readonly<PositionsToolbarProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgLookupSelect
        value={props.legalEntityRefId}
        options={props.legalEntityOptions}
        placeholder={_adminOrgT("organization.text.kf6d9ad9928", {
          defaultValue: "All legal entities",
        })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.shared.allLegalEntities")}
        className="w-44"
        ariaLabel={_adminOrgT("orgUi.shared.legalEntityFilterAria")}
        onValueChange={props.onLegalEntityChange}
      />
      <OrgSearchInput
        value={props.keyword}
        placeholder={_adminOrgT("organization.text.k1246b3e033", {
          defaultValue: "Search positions...",
        })}
        onChange={props.onKeywordChange}
        className="min-w-40 flex-1 sm:max-w-xs"
      />
      <OrgLookupSelect
        value={props.orgUnitRefId}
        options={props.unitOptions}
        placeholder={_adminOrgT("organization.text.kbe6dabeec5", { defaultValue: "All units" })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.positions.filters.allUnits")}
        className="w-40"
        onValueChange={props.onOrgUnitChange}
      />
      <OrgLookupSelect
        value={props.jobRefId}
        options={props.jobOptions}
        placeholder={_adminOrgT("organization.text.kd2262656d7", { defaultValue: "All jobs" })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.positions.filters.allJobs")}
        className="w-36"
        onValueChange={props.onJobChange}
      />
      <OrgLookupSelect
        value={props.jobGradeRefId}
        options={props.gradeOptions}
        placeholder={_adminOrgT("organization.text.k614d8ab38c", { defaultValue: "All grades" })}
        emptyOptionValue="all"
        emptyOptionLabel={_adminOrgT("orgUi.jobs.filters.allGrades")}
        className="w-32"
        onValueChange={props.onGradeChange}
      />
      <PositionsSelectFilters
        leadershipFilter={props.leadershipFilter}
        statusFilter={props.statusFilter}
        onLeadershipChange={props.onLeadershipChange}
        onStatusChange={props.onStatusChange}
      />
      {props.hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={props.onClear}>
          <XIcon />
          {_adminOrgT("organization.text.k719ea396ad", { defaultValue: "Clear" })}
        </Button>
      )}
    </div>
  )
}
