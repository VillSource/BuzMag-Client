import { formatDistanceStrict, isSameDay } from "date-fns"
import { th } from "date-fns/locale"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { useState } from "react"
import { useActivityClock } from "@/hooks/use-approval-activity-clock"
import { useTranslation } from "react-i18next"
import type { ApprovalLogItemDto } from "@/api/generated/types/ApprovalLogItemDto"
import type { ApprovalStageDetailDto } from "@/api/generated/types/ApprovalStageDetailDto"
import { FALLBACK_BRAND_LOGOS } from "@/adapters/tenant-logo-adapter"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemContent, ItemGroup, ItemHeader, ItemTitle } from "@/components/ui/item"
import {
  activityFilters,
  isSystemActor,
  matchesActivity,
} from "@/lib/approvals/approval-activity-filters"
import { Marker, MarkerContent } from "@/components/ui/marker"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"

type EventTime = { label: string; full: string }
type Log = ApprovalLogItemDto
type Stage = Pick<ApprovalStageDetailDto, "stageRefId" | "stageName">

const emptyStages: Stage[] = []

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase()
}

function ActivityAvatar({ name }: { name: string | null }) {
  const system = isSystemActor(name)
  return (
    <Avatar aria-hidden="true" className="bg-card ring-4 ring-card">
      {system && (
        <AvatarImage
          src={FALLBACK_BRAND_LOGOS.icon}
          alt="BuzMag"
          className="object-contain p-1 dark:invert"
        />
      )}
      <AvatarFallback className="text-xs font-medium">
        {system ? "BM" : initials(name?.trim() ?? "")}
      </AvatarFallback>
    </Avatar>
  )
}

function eventVariant(type: Log["eventType"]) {
  if (type === "Faulted") return "destructive"
  if (type === "ActionTaken" || type === "AutoDecision") return "default"
  if (type === "Commented" || type === "Completed") return "secondary"
  return "outline"
}

function ActivityTime({ time, iso }: { time: EventTime; iso: string }) {
  if (!time.full) return <>—</>
  return (
    <Tooltip>
      <TooltipTrigger
        render={<time dateTime={iso} tabIndex={0} />}
        className="cursor-help rounded-sm text-xs whitespace-nowrap text-muted-foreground tabular-nums focus-visible:ring-2 focus-visible:ring-ring"
      >
        {time.label}
      </TooltipTrigger>
      <TooltipContent>{time.full}</TooltipContent>
    </Tooltip>
  )
}

function TimelineEntry({
  log,
  stage,
  time,
  last,
}: {
  log: Log
  stage?: string
  time: EventTime
  last: boolean
}) {
  const { t } = useTranslation()
  const actor = log.actorName?.trim() || t("review.system")
  const event = t("review." + log.eventType)
  const action = log.action?.trim()
  return (
    <Item
      role="listitem"
      className="relative flex-nowrap items-start gap-3 rounded-none border-0 p-0"
    >
      {!last && (
        <Separator
          aria-hidden="true"
          orientation="vertical"
          className="absolute inset-y-0 left-4"
        />
      )}
      <ActivityAvatar name={log.actorName} />
      <ItemContent className="min-w-0 gap-1.5 pt-1 pb-6 group-last/item:pb-0">
        <ItemHeader className="flex-wrap gap-x-3 gap-y-1">
          <ItemTitle className="min-w-0 line-clamp-none wrap-anywhere">{actor}</ItemTitle>
          <ActivityTime time={time} iso={log.occurredAtUtc} />
        </ItemHeader>
        <ItemHeader className="flex-wrap justify-start gap-2">
          <Badge
            variant={eventVariant(log.eventType)}
            className="max-w-full whitespace-normal wrap-anywhere"
          >
            {event}
          </Badge>
          {action && action !== event && (
            <span className="text-sm font-medium wrap-anywhere">{action}</span>
          )}
          {stage && <span className="text-xs wrap-anywhere text-muted-foreground">{stage}</span>}
        </ItemHeader>
        {log.comment?.trim() && (
          <Item variant="muted" className="mt-1">
            <blockquote className="min-w-0 whitespace-pre-wrap wrap-anywhere">
              {log.comment}
            </blockquote>
          </Item>
        )}
      </ItemContent>
    </Item>
  )
}

function relativeTime(timestamp: number, now: number, language: string) {
  return formatDistanceStrict(timestamp, now, {
    addSuffix: true,
    roundingMethod: "floor",
    locale: language === "th" ? th : undefined,
    unit: now - timestamp >= 3600000 ? "hour" : "minute",
  })
}

function groupDays(events: Log[], language: string, now: number, justNow: string) {
  const locale = language === "th" ? "th-TH-u-ca-gregory" : "en"
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const clock = new Intl.DateTimeFormat(locale, { timeStyle: "short" })
  const full = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "long" })
  function displayTime(timestamp: number): EventTime {
    if (!Number.isFinite(timestamp)) return { label: "", full: "" }
    let label = clock.format(timestamp)
    if (timestamp <= now && isSameDay(timestamp, now)) {
      label = now - timestamp < 60000 ? justNow : relativeTime(timestamp, now, language)
    }
    return { label, full: full.format(timestamp) }
  }
  const days: { label: string; items: { log: Log; time: EventTime }[] }[] = []
  for (const log of events) {
    const timestamp = Date.parse(log.occurredAtUtc)
    const valid = Number.isFinite(timestamp)
    const label = valid ? date.format(timestamp) : "—"
    if (days.at(-1)?.label !== label) days.push({ label, items: [] })
    days.at(-1)?.items.push({ log, time: displayTime(timestamp) })
  }
  return days
}

function Timeline({ events, stages }: { events: Log[]; stages: Stage[] }) {
  const { i18n, t } = useTranslation()
  const now = useActivityClock()
  const days = groupDays(
    events,
    i18n.resolvedLanguage ?? "en",
    now,
    t("coreUi.notifications.justNow")
  )
  const stageNames = new Map(stages.map((stage) => [stage.stageRefId, stage.stageName]))
  return (
    <CardContent className="grid min-w-0 grid-cols-1 gap-6">
      {days.map(({ label, items }) => (
        <ItemGroup key={items[0].log.id} aria-label={label} className="min-w-0 gap-0">
          <Marker variant="separator" role="presentation" className="mb-4 text-xs font-medium">
            <MarkerContent>{label}</MarkerContent>
          </Marker>
          {items.map(({ log, time }, index) => (
            <TimelineEntry
              key={log.id}
              log={log}
              time={time}
              last={index === items.length - 1}
              stage={stageNames.get(log.stageRefId ?? "")}
            />
          ))}
        </ItemGroup>
      ))}
    </CardContent>
  )
}

type ActivityProps = { logs: Log[]; stages?: Stage[] }

export function ApprovalActivity({ logs, stages = emptyStages }: ActivityProps) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState(["action"])
  const [oldest, setOldest] = useState(false)
  const filtered = logs.filter((log) => matchesActivity(log, selected))
  const events = filtered.toSorted(
    (a, b) => (Number(a.sequenceNo) - Number(b.sequenceNo)) * (oldest ? 1 : -1)
  )
  return (
    <Card className="min-w-0">
      {logs.length > 0 && (
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b">
          <ToggleGroup
            multiple
            spacing={0}
            variant="outline"
            value={selected}
            onValueChange={setSelected}
            aria-label={t("review.activityType")}
            className="max-w-full"
          >
            {activityFilters.map((key) => (
              <ToggleGroupItem
                key={key}
                value={key}
                className="min-w-0 shrink text-xs aria-pressed:bg-primary aria-pressed:text-primary-foreground max-md:min-h-10 sm:text-sm"
              >
                {t("review.activityFilter." + key)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Toggle
            variant="outline"
            pressed={oldest}
            onPressedChange={setOldest}
            className="max-md:min-h-10"
            aria-label={t("review.activityOrder")}
          >
            <span aria-hidden="true">{oldest ? "↑" : "↓"}</span>
            {t(oldest ? "review.oldest" : "review.newest")}
          </Toggle>
        </CardHeader>
      )}
      {events.length ? (
        <Timeline events={events} stages={stages} />
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {t(logs.length ? "review.noMatchingActivity" : "review.noActivity")}
            </EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </Card>
  )
}
