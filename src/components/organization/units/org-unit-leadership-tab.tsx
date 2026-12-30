import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  OrgErrorState,
  OrgNodeListSkeleton,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { useOrgUnitLeadershipChainQuery } from "@/hooks/use-org-units"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"

export function OrgUnitLeadershipTab({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const chainQuery = useOrgUnitLeadershipChainQuery(refId)
  if (chainQuery.isLoading) {
    return <OrgNodeListSkeleton rows={3} />
  }
  if (chainQuery.isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k2a2215f2f8", {
          defaultValue: "Could not load leadership chain",
        })}
        description={_adminOrgT("organization.text.kbf76149300", {
          defaultValue: "Retry to fetch the bottom-up leadership path.",
        })}
        onRetry={() => void chainQuery.refetch()}
      />
    )
  }
  const chain = chainQuery.data?.chain ?? []
  if (chain.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("organization.text.k6e1a59e6e6", {
          defaultValue: "No leadership chain nodes returned for this unit.",
        })}
      </p>
    )
  }
  return (
    <div className="flex flex-col divide-y px-4">
      {chain.map((node) => (
        <div
          key={`${node.ouRefId}-${String(node.depthFromTarget)}`}
          className="flex items-start justify-between gap-3 py-3"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <Badge variant="secondary" className="text-[11px] tabular-nums">
                +{toSafeNumber(node.depthFromTarget)}
              </Badge>
              <span className="font-mono text-xs text-muted-foreground">{node.ouCode}</span>
              <span className="truncate text-sm font-medium">{node.ouName}</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {node.managerTitle || _adminOrgT("orgUi.units.leadership.vacantManager")}
            </span>
          </div>
          <OrgStatusBadge active={node.ouIsActive} />
        </div>
      ))}
    </div>
  )
}
