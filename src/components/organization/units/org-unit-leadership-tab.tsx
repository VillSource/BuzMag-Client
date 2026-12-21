import {
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useOrgUnitLeadershipChainQuery } from "@/hooks/use-org-units"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"

export function OrgUnitLeadershipTab({ refId }: { refId: string }) {
  const chainQuery = useOrgUnitLeadershipChainQuery(refId)
  if (chainQuery.isLoading) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    )
  }
  if (chainQuery.isError) {
    return (
      <OrgErrorState
        title="Could not load leadership chain"
        description="Retry to fetch the bottom-up leadership path."
        onRetry={() => void chainQuery.refetch()}
      />
    )
  }
  const chain = chainQuery.data?.chain ?? []
  if (chain.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        No leadership chain nodes returned for this unit.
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
              <span className="font-mono text-xs text-muted-foreground">
                {node.ouCode}
              </span>
              <span className="truncate text-sm font-medium">{node.ouName}</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {node.managerTitle || "Vacant manager position"}
            </span>
          </div>
          <OrgStatusBadge active={node.ouIsActive} />
        </div>
      ))}
    </div>
  )
}
