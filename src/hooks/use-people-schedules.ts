import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateWorkScheduleTemplate } from "@/api/generated/hooks/timeAttendance/useActivateWorkScheduleTemplate"
import { useCreateWorkScheduleTemplate } from "@/api/generated/hooks/timeAttendance/useCreateWorkScheduleTemplate"
import { useDeactivateWorkScheduleTemplate } from "@/api/generated/hooks/timeAttendance/useDeactivateWorkScheduleTemplate"
import { useDeleteWorkScheduleTemplate } from "@/api/generated/hooks/timeAttendance/useDeleteWorkScheduleTemplate"
import {
  getWorkScheduleTemplateByRefIdQueryKey,
  useGetWorkScheduleTemplateByRefId,
} from "@/api/generated/hooks/timeAttendance/useGetWorkScheduleTemplateByRefId"
import { useReplaceSchedulePatternDays } from "@/api/generated/hooks/timeAttendance/useReplaceSchedulePatternDays"
import {
  searchWorkScheduleTemplatesQueryKey,
  useSearchWorkScheduleTemplates,
} from "@/api/generated/hooks/timeAttendance/useSearchWorkScheduleTemplates"
import { useUpdateWorkScheduleTemplate } from "@/api/generated/hooks/timeAttendance/useUpdateWorkScheduleTemplate"
import type { CreateWorkScheduleTemplateCommand } from "@/api/generated/types/CreateWorkScheduleTemplateCommand"
import type { PatternDayInput } from "@/api/generated/types/PatternDayInput"
import type { UpdateWorkScheduleTemplateRequest } from "@/api/generated/types/UpdateWorkScheduleTemplateRequest"
import { toast } from "@/components/ui/toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export function useWorkScheduleTemplatesQuery(params: {
  pageNumber?: number
  pageSize?: number
  keyword?: string
  scheduleMode?: string | null
  isActive?: boolean
}) {
  const pageNumber = params.pageNumber ?? 1
  const pageSize = params.pageSize ?? 50
  const query = useSearchWorkScheduleTemplates(
    {
      query: {
        PageNumber: pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        ScheduleMode: params.scheduleMode || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, pageNumber, pageSize),
    [pageNumber, pageSize, query.data]
  )
  return { ...query, paged }
}

export function useWorkScheduleTemplateDetailQuery(refId: string | null) {
  return useGetWorkScheduleTemplateByRefId(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId), staleTime: 30 * 1000 } }
  )
}

function notifyErr(title: string, err: unknown, fallback: string) {
  toast.add({ type: "error", title, description: formatOrgError(err, fallback) })
}

function refScheduleMutationOpts(opts: {
  inv: (refId?: string) => void
  successTitle: string
  errorTitle: string
  errorFallback: string
}) {
  return {
    mutation: {
      onSuccess: (_: unknown, v: { path: { refId: string } }) => {
        opts.inv(v.path.refId)
        toast.add({ type: "success", title: opts.successTitle })
      },
      onError: (e: unknown) => notifyErr(opts.errorTitle, e, opts.errorFallback),
    },
  }
}

export function useWorkScheduleTemplateMutations() {
  const qc = useQueryClient()
  const inv = React.useCallback(
    (refId?: string) => {
      void qc.invalidateQueries({ queryKey: searchWorkScheduleTemplatesQueryKey() })
      if (refId) {
        void qc.invalidateQueries({
          queryKey: getWorkScheduleTemplateByRefIdQueryKey({ path: { refId } }),
        })
      }
    },
    [qc]
  )

  const create = useCreateWorkScheduleTemplate({
    mutation: {
      onSuccess: () => {
        inv()
        toast.add({ type: "success", title: i18n.t("people.toast.k05c3520627") })
      },
      onError: (e) =>
        notifyErr(
          i18n.t("people.toast.kaac8c9cce6"),
          e,
          i18n.t("peopleUi.shiftsSchedules.schedules.toast.createErrorFallback")
        ),
    },
  })
  const update = useUpdateWorkScheduleTemplate(
    refScheduleMutationOpts({
      inv,
      successTitle: i18n.t("people.toast.k70ee314660"),
      errorTitle: i18n.t("people.toast.k4de04cd91a"),
      errorFallback: i18n.t("peopleUi.shiftsSchedules.schedules.toast.updateErrorFallback"),
    })
  )
  const remove = useDeleteWorkScheduleTemplate({
    mutation: {
      onSuccess: () => {
        inv()
        toast.add({ type: "success", title: i18n.t("people.toast.kf67c34c0bb") })
      },
      onError: (e) =>
        notifyErr(
          i18n.t("people.toast.k64513b47d4"),
          e,
          i18n.t("peopleUi.shiftsSchedules.schedules.toast.deleteErrorFallback")
        ),
    },
  })
  const activate = useActivateWorkScheduleTemplate(
    refScheduleMutationOpts({
      inv,
      successTitle: i18n.t("people.toast.k6747c6be24"),
      errorTitle: i18n.t("people.toast.k22fce9109c"),
      errorFallback: i18n.t("peopleUi.shiftsSchedules.schedules.toast.activateErrorFallback"),
    })
  )
  const deactivate = useDeactivateWorkScheduleTemplate(
    refScheduleMutationOpts({
      inv,
      successTitle: i18n.t("people.toast.k31567383b4"),
      errorTitle: i18n.t("people.toast.k41d3fb04d5"),
      errorFallback: i18n.t("peopleUi.shiftsSchedules.schedules.toast.deactivateErrorFallback"),
    })
  )
  const replacePattern = useReplaceSchedulePatternDays(
    refScheduleMutationOpts({
      inv,
      successTitle: i18n.t("people.toast.k3358b956c2"),
      errorTitle: i18n.t("people.toast.k0ad8a794b8"),
      errorFallback: i18n.t("peopleUi.shiftsSchedules.schedules.toast.savePatternErrorFallback"),
    })
  )

  return {
    createTemplate: (body: CreateWorkScheduleTemplateCommand) => create.mutateAsync({ body }),
    updateTemplate: (refId: string, body: UpdateWorkScheduleTemplateRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    deleteTemplate: (refId: string) => remove.mutateAsync({ path: { refId } }),
    activateTemplate: (refId: string) => activate.mutateAsync({ path: { refId } }),
    deactivateTemplate: (refId: string) => deactivate.mutateAsync({ path: { refId } }),
    replacePatternDays: (refId: string, patternDays: PatternDayInput[]) =>
      replacePattern.mutateAsync({ path: { refId }, body: { patternDays } }),
    isSaving: create.isPending || update.isPending,
    isSavingPattern: replacePattern.isPending,
    isDeleting: remove.isPending,
  }
}
