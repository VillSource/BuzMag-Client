import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CalendarRangeIcon,
  CheckCircle2Icon,
  PencilIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { SchedulePatternBuilder } from "@/components/people/time-attendance/schedule-pattern-builder"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Skeleton } from "@/components/ui/skeleton"
import type {
  useWorkScheduleTemplateDetailQuery,
  useWorkScheduleTemplateMutations,
  useWorkScheduleTemplatesQuery,
} from "@/hooks/use-people-schedules"
import type { useShiftDefinitionsQuery } from "@/hooks/use-people-shifts"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"

const STATUS_OPTIONS = [{ value: "active" }, { value: "inactive" }] as const

export function TemplatesToolbar({
  keyword,
  onKeywordChange,
  scheduleMode,
  onScheduleModeChange,
  status,
  onStatusChange,
  scheduleModeOptions,
  onCreate,
}: Readonly<{
  keyword: string
  onKeywordChange: (value: string) => void
  scheduleMode: string | null
  onScheduleModeChange: (value: string | null) => void
  status: string | null
  onStatusChange: (value: string | null) => void
  scheduleModeOptions: { value: string; label: string }[]
  onCreate: () => void
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
          placeholder={t("people.text_8d061a31d1")}
          className="w-56 sm:w-64"
        />
        <LabeledSelect
          value={scheduleMode}
          onValueChange={onScheduleModeChange}
          options={scheduleModeOptions}
          emptyOptionLabel={t("people.text_5e538143d9")}
          ariaLabel={t("people.text_43d6df2bcc")}
          className="w-40"
        />
        <LabeledSelect
          value={status}
          onValueChange={onStatusChange}
          options={STATUS_OPTIONS.map(({ value }) => ({
            value,
            label: t(`people.actions.${value}`),
          }))}
          emptyOptionLabel={t("people.text_6405179d24")}
          ariaLabel={t("people.text_f43653d7fa")}
          className="w-36"
        />
      </div>
      <Button size="sm" onClick={onCreate}>
        <PlusIcon />
        {t("people.text_dcfa462112")}
      </Button>
    </div>
  )
}

export function TemplateRow({
  tpl,
  scheduleModeLabels,
  holidayBehaviorLabels,
  onInspect,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  tpl: WorkScheduleTemplateSummaryDto
  scheduleModeLabels: Record<string, string>
  holidayBehaviorLabels: Record<string, string>
  onInspect: () => void
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40">
      <button
        type="button"
        onClick={onInspect}
        className="flex min-w-0 flex-1 flex-col gap-1 text-left"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{tpl.code}</span>
          <span className="truncate text-sm font-semibold">{tpl.name}</span>
          <OrgStatusBadge active={tpl.isActive} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{getOptionLabel(scheduleModeLabels, tpl.scheduleMode)}</Badge>
          <span>{getOptionLabel(holidayBehaviorLabels, tpl.holidayBehavior)}</span>
          {tpl.cycleLengthDays && (
            <span>
              · {tpl.cycleLengthDays}
              {tPeople("people.text_0acfe0f870")}
            </span>
          )}
        </div>
      </button>
      <div className="flex items-center gap-1">
        <Button type="button" size="xs" variant="outline" onClick={onInspect}>
          <SlidersHorizontalIcon className="size-3" />
          {tPeople("people.text_1fff6a3166")}
        </Button>
        <OrgRowActions
          title={tpl.name}
          subtitle={tpl.code}
          items={[
            {
              id: "pattern",
              label: tPeople("people.actions.configurePattern"),
              icon: <SlidersHorizontalIcon />,
              onSelect: onInspect,
            },
            {
              id: "edit",
              label: tPeople("people.actions.editTemplate"),
              icon: <PencilIcon />,
              onSelect: onEdit,
            },
            {
              id: "toggle",
              label: tpl.isActive
                ? tPeople("people.actions.deactivate")
                : tPeople("people.actions.activate"),
              icon: tpl.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
              onSelect: onToggle,
            },
            {
              id: "delete",
              label: tPeople("people.actions.delete"),
              icon: <Trash2Icon />,
              variant: "destructive",
              separatorBefore: true,
              onSelect: onDelete,
            },
          ]}
        />
      </div>
    </div>
  )
}

export function TemplatesListViewport({
  query,
  scheduleModeLabels,
  holidayBehaviorLabels,
  onCreate,
  onInspect,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<{
  query: ReturnType<typeof useWorkScheduleTemplatesQuery>
  scheduleModeLabels: Record<string, string>
  holidayBehaviorLabels: Record<string, string>
  onCreate: () => void
  onInspect: (id: string) => void
  onEdit: (tpl: WorkScheduleTemplateSummaryDto) => void
  onToggle: (tpl: WorkScheduleTemplateSummaryDto) => void
  onDelete: (tpl: WorkScheduleTemplateSummaryDto) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => (
          <Skeleton key={k} className="h-16 rounded-lg" />
        ))}
      </div>
    )
  }
  if (query.isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_526f102707")}
        description={tPeople("people.text_b915111f1a")}
        onRetry={() => void query.refetch()}
      />
    )
  }
  if (query.paged.items.length === 0) {
    return (
      <OrgEmptyState
        icon={<CalendarRangeIcon className="size-6" />}
        title={tPeople("people.text_70f37f29e8")}
        description={tPeople("people.text_37dbceb38b")}
        action={
          <Button size="sm" onClick={onCreate}>
            {" "}
            <PlusIcon /> {tPeople("people.text_dcfa462112")}{" "}
          </Button>
        }
      />
    )
  }
  return (
    <div className="divide-y rounded-xl border bg-card">
      {query.paged.items.map((tpl) => (
        <TemplateRow
          key={tpl.refId}
          tpl={tpl}
          scheduleModeLabels={scheduleModeLabels}
          holidayBehaviorLabels={holidayBehaviorLabels}
          onInspect={() => onInspect(tpl.refId)}
          onEdit={() => onEdit(tpl)}
          onToggle={() => onToggle(tpl)}
          onDelete={() => onDelete(tpl)}
        />
      ))}
    </div>
  )
}

export function PatternPanelBody({
  detailQuery,
  shifts,
  isSaving,
  onSave,
}: Readonly<{
  detailQuery: ReturnType<typeof useWorkScheduleTemplateDetailQuery>
  shifts: ReturnType<typeof useShiftDefinitionsQuery>["paged"]["items"]
  isSaving: boolean
  onSave: (
    id: string,
    patternDays: Parameters<
      ReturnType<typeof useWorkScheduleTemplateMutations>["replacePatternDays"]
    >[1]
  ) => Promise<unknown>
}>) {
  if (detailQuery.isLoading) {
    return <Skeleton className="h-64 w-full rounded-lg" />
  }
  if (!detailQuery.data) {
    return null
  }
  const tpl = detailQuery.data
  return (
    <SchedulePatternBuilder
      key={`${tpl.refId}-${detailQuery.dataUpdatedAt}`}
      template={tpl}
      shifts={shifts}
      isSaving={isSaving}
      onSave={(patternDays) => onSave(tpl.refId, patternDays)}
    />
  )
}
