import * as React from "react"
import { useAuth } from "@/lib/auth"
import type { ApprovalQueryScope } from "@/lib/approvals/approval-types"

const TENANT_CLAIM_KEYS = ["tenant", "tenant_id", "tenantId", "tid"] as const

function extractTenantId(profile: Record<string, unknown> | undefined): string {
  if (!profile) {
    return "default"
  }
  for (const key of TENANT_CLAIM_KEYS) {
    const value = profile[key]
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim()
    }
  }
  return "default"
}

export function useApprovalScope(): {
  scope: ApprovalQueryScope
  isReady: boolean
} {
  const { user, userProfile, isAuthenticated } = useAuth()
  const profileRecord = user?.profile as Record<string, unknown> | undefined
  const tenantId = extractTenantId(profileRecord)
  const userId = userProfile?.id || user?.profile.sub || "anonymous"

  const scope = React.useMemo<ApprovalQueryScope>(() => ({ tenantId, userId }), [tenantId, userId])

  return {
    scope,
    isReady: isAuthenticated && userId !== "anonymous",
  }
}
