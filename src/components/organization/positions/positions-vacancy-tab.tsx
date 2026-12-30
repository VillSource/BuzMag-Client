import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { BriefcaseIcon } from "lucide-react"
import type { PositionVacancyResponse } from "@/api/generated/types/PositionVacancyResponse"
import {
  VacancyDesktopTable,
  VacancyMobileList,
} from "@/components/organization/positions/positions-vacancy-views"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
} from "@/components/organization/shared/org-list-primitives"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Button } from "@/components/ui/button"
import { useIsMobile } from "@/hooks/use-mobile"
import { useOrgLegalEntityOptions, useOrgUnitOptions } from "@/hooks/use-org-lookups"
import { useOrgPositionVacancyQuery } from "@/hooks/use-org-positions"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"
import {
  resolveRequiredLegalEntityRefId,
  useOrganizationContext,
} from "@/lib/organization/org-legal-entity-context"

function VacancyBody({
  leRefId,
  isLoading,
  isError,
  items,
  isMobile,
  onRetry,
  onInspect,
}: Readonly<{
  leRefId: string
  isLoading: boolean
  isError: boolean
  items: PositionVacancyResponse[]
  isMobile: boolean
  onRetry: () => void
  onInspect: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (!leRefId && !isLoading) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title={_adminOrgT("organization.text.k8b8b41482f", {
          defaultValue: "Select a legal entity",
        })}
        description={_adminOrgT("organization.text.kb64cb1fa9b", {
          defaultValue: "Vacancy capacity is calculated per legal entity.",
        })}
      />
    )
  }
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k6a73929b9a", {
          defaultValue: "Could not load vacancy status",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title={_adminOrgT("organization.text.k7cd87b5d57", { defaultValue: "No positions found" })}
        description={_adminOrgT("organization.text.kb29f35bc48", {
          defaultValue: "Create positions for this legal entity to track headcount and vacancies.",
        })}
      />
    )
  }
  return isMobile ? (
    <VacancyMobileList items={items} onInspect={onInspect} />
  ) : (
    <VacancyDesktopTable items={items} onInspect={onInspect} />
  )
}

export function PositionsVacancyTab({
  onInspectPosition,
}: Readonly<{
  onInspectPosition: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  const { activeLegalEntityRefId, setActiveLegalEntityRefId } = useOrganizationContext()
  const leOptions = useOrgLegalEntityOptions()
  const resolvedLeId = React.useMemo(
    () => resolveRequiredLegalEntityRefId(activeLegalEntityRefId, leOptions.options),
    [activeLegalEntityRefId, leOptions.options]
  )

  const [orgUnitRefId, setOrgUnitRefId] = React.useState("all")
  const [activeOnly, setActiveOnly] = React.useState(true)
  const unitOptions = useOrgUnitOptions(resolvedLeId, Boolean(resolvedLeId))
  const vacancyQuery = useOrgPositionVacancyQuery({
    legalEntityRefId: resolvedLeId,
    orgUnitRefId,
    activeOnly,
  })

  const totals = React.useMemo(() => {
    let headcount = 0
    let filled = 0
    let vacant = 0
    for (const item of vacancyQuery.items) {
      headcount += toSafeNumber(item.headcount)
      filled += toSafeNumber(item.filledCount)
      vacant += toSafeNumber(item.vacancyCount)
    }
    return { headcount, filled, vacant }
  }, [vacancyQuery.items])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <OrgLookupSelect
          value={resolvedLeId}
          options={leOptions.options}
          placeholder={_adminOrgT("organization.text.kbc067cd06d", {
            defaultValue: "Select legal entity",
          })}
          className="w-48"
          ariaLabel={_adminOrgT("orgUi.shared.legalEntityFilterAria")}
          onValueChange={(val) => {
            setActiveLegalEntityRefId(val)
            setOrgUnitRefId("all")
          }}
        />
        <OrgLookupSelect
          value={orgUnitRefId}
          options={unitOptions.options}
          placeholder={_adminOrgT("organization.text.k8972e8b9a0", {
            defaultValue: "All organization units",
          })}
          emptyOptionValue="all"
          emptyOptionLabel={_adminOrgT("orgUi.positions.filters.allOrgUnits")}
          className="w-48"
          onValueChange={setOrgUnitRefId}
        />
        <Button
          type="button"
          size="sm"
          variant={activeOnly ? "secondary" : "outline"}
          onClick={() => setActiveOnly((prev) => !prev)}
        >
          {activeOnly
            ? _adminOrgT("organization.text.ke5a176ab92", { defaultValue: "Active only" })
            : _adminOrgT("organization.text.k1ccb2702ae", { defaultValue: "Include inactive" })}
        </Button>
        {vacancyQuery.items.length > 0 && (
          <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
            <span>
              {_adminOrgT("orgUi.positions.vacancy.totalHeadcount", { count: totals.headcount })}
            </span>
            <span>·</span>
            <span>
              {_adminOrgT("orgUi.positions.vacancy.filledCount", { count: totals.filled })}
            </span>
            <span>·</span>
            <span className="font-medium text-foreground">
              {_adminOrgT("orgUi.positions.vacancy.openCount", { count: totals.vacant })}
            </span>
          </div>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <VacancyBody
          leRefId={resolvedLeId}
          isLoading={vacancyQuery.isLoading || leOptions.isLoading}
          isError={vacancyQuery.isError}
          items={vacancyQuery.items}
          isMobile={isMobile}
          onRetry={() => void vacancyQuery.refetch()}
          onInspect={onInspectPosition}
        />
      </div>
    </div>
  )
}
