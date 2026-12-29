import { localizePeopleMessage } from "@/lib/people/people-message"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateLeavePolicy } from "@/api/generated/hooks/leave/useActivateLeavePolicy"
import { useActivateLeaveType } from "@/api/generated/hooks/leave/useActivateLeaveType"
import { useActivateLeaveWorkflowBinding } from "@/api/generated/hooks/leave/useActivateLeaveWorkflowBinding"
import { useCreateLeavePolicy } from "@/api/generated/hooks/leave/useCreateLeavePolicy"
import { useCreateLeaveType } from "@/api/generated/hooks/leave/useCreateLeaveType"
import { useCreateLeaveWorkflowBinding } from "@/api/generated/hooks/leave/useCreateLeaveWorkflowBinding"
import { useDeactivateLeavePolicy } from "@/api/generated/hooks/leave/useDeactivateLeavePolicy"
import { useDeactivateLeaveType } from "@/api/generated/hooks/leave/useDeactivateLeaveType"
import { useDeactivateLeaveWorkflowBinding } from "@/api/generated/hooks/leave/useDeactivateLeaveWorkflowBinding"
import { useDeleteLeavePolicy } from "@/api/generated/hooks/leave/useDeleteLeavePolicy"
import { useDeleteLeaveType } from "@/api/generated/hooks/leave/useDeleteLeaveType"
import { useDeleteLeaveWorkflowBinding } from "@/api/generated/hooks/leave/useDeleteLeaveWorkflowBinding"
import { useReplaceLeaveEntitlementRules } from "@/api/generated/hooks/leave/useReplaceLeaveEntitlementRules"
import {
  searchLeavePoliciesQueryKey,
  useSearchLeavePolicies,
} from "@/api/generated/hooks/leave/useSearchLeavePolicies"
import {
  searchLeaveTypesQueryKey,
  useSearchLeaveTypes,
} from "@/api/generated/hooks/leave/useSearchLeaveTypes"
import {
  searchLeaveWorkflowBindingsQueryKey,
  useSearchLeaveWorkflowBindings,
} from "@/api/generated/hooks/leave/useSearchLeaveWorkflowBindings"
import { useUpdateLeavePolicy } from "@/api/generated/hooks/leave/useUpdateLeavePolicy"
import { useUpdateLeaveType } from "@/api/generated/hooks/leave/useUpdateLeaveType"
import { useUpdateLeaveWorkflowBinding } from "@/api/generated/hooks/leave/useUpdateLeaveWorkflowBinding"
import type { CreateLeavePolicyCommand } from "@/api/generated/types/CreateLeavePolicyCommand"
import type { CreateLeaveTypeCommand } from "@/api/generated/types/CreateLeaveTypeCommand"
import type { CreateLeaveWorkflowBindingCommand } from "@/api/generated/types/CreateLeaveWorkflowBindingCommand"
import type { LeaveEntitlementRuleInput } from "@/api/generated/types/LeaveEntitlementRuleInput"
import type { UpdateLeavePolicyRequest } from "@/api/generated/types/UpdateLeavePolicyRequest"
import type { UpdateLeaveTypeRequest } from "@/api/generated/types/UpdateLeaveTypeRequest"
import type { UpdateLeaveWorkflowBindingRequest } from "@/api/generated/types/UpdateLeaveWorkflowBindingRequest"
import { toast } from "@/components/ui/toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

const err = (title: string) => (e: unknown) =>
  toast.add({
    type: "error",
    title: localizePeopleMessage(title),
    description: formatOrgError(e, localizePeopleMessage("Request failed.")),
  })

export function useLeaveTypesQuery(params?: {
  keyword?: string
  isActive?: boolean
  pageSize?: number
}) {
  const pageSize = params?.pageSize ?? 100
  const query = useSearchLeaveTypes(
    {
      query: {
        Keyword: params?.keyword?.trim() || undefined,
        IsActive: params?.isActive,
        PageNumber: 1,
        PageSize: pageSize,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const paged = React.useMemo(() => parseOrgPaged(query.data, 1, pageSize), [pageSize, query.data])
  return { ...query, paged }
}

export function useLeavePoliciesQuery(params?: {
  leaveTypeId?: string | null
  keyword?: string
  isActive?: boolean
}) {
  const query = useSearchLeavePolicies(
    {
      query: {
        LeaveTypeRefId: params?.leaveTypeId || undefined,
        Keyword: params?.keyword?.trim() || undefined,
        IsActive: params?.isActive,
        PageNumber: 1,
        PageSize: 100,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const paged = React.useMemo(() => parseOrgPaged(query.data, 1, 100), [query.data])
  return { ...query, paged }
}

export function useLeaveWorkflowBindingsQuery(params?: {
  leaveTypeId?: string | null
  isActive?: boolean
}) {
  const query = useSearchLeaveWorkflowBindings(
    {
      query: {
        LeaveTypeRefId: params?.leaveTypeId || undefined,
        IsActive: params?.isActive,
        PageNumber: 1,
        PageSize: 100,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const paged = React.useMemo(() => parseOrgPaged(query.data, 1, 100), [query.data])
  return { ...query, paged }
}

export function useLeaveTypeMutations() {
  const qc = useQueryClient()
  const ok = (title?: string) => () => {
    void qc.invalidateQueries({ queryKey: searchLeaveTypesQueryKey() })
    if (title) toast.add({ type: "success", title: localizePeopleMessage(title) })
  }
  const create = useCreateLeaveType({
    mutation: { onSuccess: ok("Leave type created"), onError: err("Create failed") },
  })
  const update = useUpdateLeaveType({
    mutation: { onSuccess: ok("Leave type updated"), onError: err("Update failed") },
  })
  const remove = useDeleteLeaveType({
    mutation: { onSuccess: ok("Leave type deleted"), onError: err("Delete failed") },
  })
  const activate = useActivateLeaveType({
    mutation: { onSuccess: ok(), onError: err("Activate failed") },
  })
  const deactivate = useDeactivateLeaveType({
    mutation: { onSuccess: ok(), onError: err("Deactivate failed") },
  })

  return {
    create: (body: CreateLeaveTypeCommand) => create.mutateAsync({ body }),
    update: (refId: string, body: UpdateLeaveTypeRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    remove: (refId: string) => remove.mutateAsync({ path: { refId } }),
    activate: (refId: string) => activate.mutateAsync({ path: { refId } }),
    deactivate: (refId: string) => deactivate.mutateAsync({ path: { refId } }),
    isSaving: create.isPending || update.isPending,
    isDeleting: remove.isPending,
  }
}

export function useLeavePolicyMutations() {
  const qc = useQueryClient()
  const ok = (title?: string) => () => {
    void qc.invalidateQueries({ queryKey: searchLeavePoliciesQueryKey() })
    if (title) toast.add({ type: "success", title: localizePeopleMessage(title) })
  }
  const create = useCreateLeavePolicy({
    mutation: { onSuccess: ok("Leave policy created"), onError: err("Create failed") },
  })
  const update = useUpdateLeavePolicy({
    mutation: { onSuccess: ok("Leave policy updated"), onError: err("Update failed") },
  })
  const remove = useDeleteLeavePolicy({
    mutation: { onSuccess: ok("Leave policy deleted"), onError: err("Delete failed") },
  })
  const replaceRules = useReplaceLeaveEntitlementRules({
    mutation: { onSuccess: ok("Entitlement rules saved"), onError: err("Save rules failed") },
  })
  const activate = useActivateLeavePolicy({
    mutation: { onSuccess: ok(), onError: err("Activate failed") },
  })
  const deactivate = useDeactivateLeavePolicy({
    mutation: { onSuccess: ok(), onError: err("Deactivate failed") },
  })

  return {
    create: (body: CreateLeavePolicyCommand) => create.mutateAsync({ body }),
    update: (refId: string, body: UpdateLeavePolicyRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    remove: (refId: string) => remove.mutateAsync({ path: { refId } }),
    replaceRules: (refId: string, rules: LeaveEntitlementRuleInput[]) =>
      replaceRules.mutateAsync({ path: { refId }, body: { rules } }),
    activate: (refId: string) => activate.mutateAsync({ path: { refId } }),
    deactivate: (refId: string) => deactivate.mutateAsync({ path: { refId } }),
    isSaving: create.isPending || update.isPending,
    isSavingRules: replaceRules.isPending,
    isDeleting: remove.isPending,
  }
}

export function useLeaveWorkflowBindingMutations() {
  const qc = useQueryClient()
  const ok = (title?: string) => () => {
    void qc.invalidateQueries({ queryKey: searchLeaveWorkflowBindingsQueryKey() })
    if (title) toast.add({ type: "success", title: localizePeopleMessage(title) })
  }
  const create = useCreateLeaveWorkflowBinding({
    mutation: { onSuccess: ok("Workflow binding created"), onError: err("Create failed") },
  })
  const update = useUpdateLeaveWorkflowBinding({
    mutation: { onSuccess: ok("Workflow binding updated"), onError: err("Update failed") },
  })
  const remove = useDeleteLeaveWorkflowBinding({
    mutation: { onSuccess: ok("Workflow binding deleted"), onError: err("Delete failed") },
  })
  const activate = useActivateLeaveWorkflowBinding({
    mutation: { onSuccess: ok(), onError: err("Activate failed") },
  })
  const deactivate = useDeactivateLeaveWorkflowBinding({
    mutation: { onSuccess: ok(), onError: err("Deactivate failed") },
  })

  return {
    create: (body: CreateLeaveWorkflowBindingCommand) => create.mutateAsync({ body }),
    update: (refId: string, body: UpdateLeaveWorkflowBindingRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    remove: (refId: string) => remove.mutateAsync({ path: { refId } }),
    activate: (refId: string) => activate.mutateAsync({ path: { refId } }),
    deactivate: (refId: string) => deactivate.mutateAsync({ path: { refId } }),
    isSaving: create.isPending || update.isPending,
    isDeleting: remove.isPending,
  }
}
