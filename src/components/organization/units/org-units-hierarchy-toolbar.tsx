import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  FolderTreeIcon,
  ListIcon,
  PlusIcon,
} from "lucide-react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgSearchInput } from "@/components/organization/shared/org-list-primitives"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Button } from "@/components/ui/button"

export interface OrgUnitsHierarchyToolbarProps {
  viewMode: "tree" | "table"
  legalEntityValue: string
  legalEntityOptions: UnifiedOptionItemDto[]
  keyword: string
  activeOnly: boolean
  isExpanded: boolean
  onLegalEntityChange: (val: string) => void
  onKeywordChange: (val: string) => void
  onViewModeChange: (mode: "tree" | "table") => void
  onToggleExpandAll: () => void
  onToggleActiveOnly: () => void
  onOpenCreate: () => void
}

export function OrgUnitsHierarchyToolbar(props: Readonly<OrgUnitsHierarchyToolbarProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgLookupSelect
        value={props.legalEntityValue}
        options={props.legalEntityOptions}
        placeholder={_adminOrgT("organization.text.kbc067cd06d", {
          defaultValue: "Select legal entity",
        })}
        emptyOptionValue={props.viewMode === "table" ? "all" : undefined}
        emptyOptionLabel={
          props.viewMode === "table" ? _adminOrgT("orgUi.shared.allLegalEntities") : undefined
        }
        className="w-48"
        ariaLabel={_adminOrgT("orgUi.shared.legalEntityFilterAria")}
        onValueChange={props.onLegalEntityChange}
      />
      <OrgSearchInput
        value={props.keyword}
        placeholder={_adminOrgT("organization.text.k2c6e718422", {
          defaultValue: "Search units...",
        })}
        onChange={props.onKeywordChange}
        className="min-w-40 flex-1 sm:max-w-xs"
      />
      <div className="flex items-center gap-1 rounded-lg border p-0.5">
        <Button
          type="button"
          size="sm"
          variant={props.viewMode === "tree" ? "secondary" : "ghost"}
          className="h-7 px-2.5"
          onClick={() => props.onViewModeChange("tree")}
        >
          <FolderTreeIcon className="size-3.5" />
          {_adminOrgT("organization.text.k99f5ff6378", { defaultValue: "Tree" })}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={props.viewMode === "table" ? "secondary" : "ghost"}
          className="h-7 px-2.5"
          onClick={() => props.onViewModeChange("table")}
        >
          <ListIcon className="size-3.5" />
          {_adminOrgT("organization.text.k0424f6e702", { defaultValue: "Table" })}
        </Button>
      </div>
      {props.viewMode === "tree" && (
        <Button type="button" variant="outline" size="sm" onClick={props.onToggleExpandAll}>
          {props.isExpanded ? (
            <>
              <ChevronsDownUpIcon className="size-3.5" />
              {_adminOrgT("organization.text.k9cf188d3a6", { defaultValue: "Collapse" })}
            </>
          ) : (
            <>
              <ChevronsUpDownIcon className="size-3.5" />
              {_adminOrgT("organization.text.k9869e506c3", { defaultValue: "Expand" })}
            </>
          )}
        </Button>
      )}
      <Button
        type="button"
        variant={props.activeOnly ? "secondary" : "outline"}
        size="sm"
        onClick={props.onToggleActiveOnly}
      >
        {props.activeOnly
          ? _adminOrgT("organization.text.ke5a176ab92", { defaultValue: "Active only" })
          : _adminOrgT("orgUi.shared.allStatus")}
      </Button>
      <Button type="button" size="sm" className="ml-auto" onClick={props.onOpenCreate}>
        <PlusIcon />
        {_adminOrgT("organization.text.k91a7ed7e39", { defaultValue: "Add unit" })}
      </Button>
    </div>
  )
}
