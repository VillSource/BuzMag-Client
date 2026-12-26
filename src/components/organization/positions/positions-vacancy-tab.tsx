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
import {
  useOrgLegalEntityOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"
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
  if (!leRefId && !isLoading) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title="Select a legal entity"
        description="Vacancy capacity is calculated per legal entity."
      />
    )
  }
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load vacancy status"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title="No positions found"
        description="Create positions for this legal entity to track headcount and vacancies."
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
  const isMobile = useIsMobile()
  const { activeLegalEntityRefId, setActiveLegalEntityRefId } =
    useOrganizationContext()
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
          placeholder="Select legal entity"
          className="w-48"
          ariaLabel="Legal entity filter"
          onValueChange={(val) => {
            setActiveLegalEntityRefId(val)
            setOrgUnitRefId("all")
          }}
        />
        <OrgLookupSelect
          value={orgUnitRefId}
          options={unitOptions.options}
          placeholder="All organization units"
          emptyOptionValue="all"
          emptyOptionLabel="All organization units"
          className="w-48"
          onValueChange={setOrgUnitRefId}
        />
        <Button
          type="button"
          size="sm"
          variant={activeOnly ? "secondary" : "outline"}
          onClick={() => setActiveOnly((prev) => !prev)}
        >
          {activeOnly ? "Active only" : "Include inactive"}
        </Button>
        {vacancyQuery.items.length > 0 && (
          <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
            <span>Total HC: {totals.headcount}</span>
            <span>·</span>
            <span>Filled: {totals.filled}</span>
            <span>·</span>
            <span className="font-medium text-foreground">Open: {totals.vacant}</span>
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
