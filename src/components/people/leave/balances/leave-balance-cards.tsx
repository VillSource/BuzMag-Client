import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { HistoryIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { formatLeaveUnits } from "@/lib/people/leave-helpers"

export interface LeaveBalanceCardsProps {
  balances: LeaveBalanceDto[]
  leaveTypesById: Map<string, LeaveTypeDto>
  onOpenLedger: (balance: LeaveBalanceDto) => void
  onAccrue: (leaveTypeId: string) => void
  onAdjust: (leaveTypeId: string) => void
}

function BalanceCard({
  bal,
  lt,
  onOpenLedger,
  onAccrue,
  onAdjust,
}: Readonly<{
  bal: LeaveBalanceDto
  lt?: LeaveTypeDto
  onOpenLedger: () => void
  onAccrue: () => void
  onAdjust: () => void
}>) {
  const { t: tPeople } = useTranslation()

  const total = Number(bal.entitled) + Number(bal.carriedOver)
  const consumed = Number(bal.used) + Number(bal.pending)
  const pct = total > 0 ? Math.min(100, Math.round((consumed / total) * 100)) : 0

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-xs text-muted-foreground">{lt?.code ?? "LEAVE"}</div>
          <div className="truncate text-sm font-semibold">{lt?.name ?? bal.leaveTypeRefId}</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold tabular-nums">{formatLeaveUnits(bal.available)}</div>
          <div className="text-[11px] text-muted-foreground">
            {tPeople("people.text_7c62a14244")}
          </div>
        </div>
      </div>
      <Progress value={pct} className="h-2" />
      <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-2.5 text-center text-xs">
        <div>
          <div className="font-semibold tabular-nums">{bal.entitled}</div>
          <div className="text-[10px] text-muted-foreground">
            {tPeople("people.text_49eb962078")}
          </div>
        </div>
        <div>
          <div className="font-semibold tabular-nums">{bal.used}</div>
          <div className="text-[10px] text-muted-foreground">
            {tPeople("people.text_02c0e4a1da")}
          </div>
        </div>
        <div>
          <div className="font-semibold tabular-nums">{bal.pending}</div>
          <div className="text-[10px] text-muted-foreground">
            {tPeople("people.text_96f608c16c")}
          </div>
        </div>
      </div>
      {(Number(bal.carriedOver) > 0 || Number(bal.expired) > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {Number(bal.carriedOver) > 0 && (
            <Badge variant="outline">
              {tPeople("people.text_7271e7d39c")} {bal.carriedOver}
            </Badge>
          )}
          {Number(bal.expired) > 0 && (
            <Badge variant="outline">
              {tPeople("people.text_0a78bbc307")} {bal.expired}
            </Badge>
          )}
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        <Button type="button" size="xs" variant="outline" onClick={onOpenLedger}>
          <HistoryIcon className="size-3" />
          {tPeople("people.text_1aa2f31ee7")}
        </Button>
        <Button type="button" size="xs" variant="ghost" onClick={onAccrue}>
          <PlusIcon className="size-3" />
          {tPeople("people.text_6bda8f5b95")}
        </Button>
        <Button type="button" size="xs" variant="ghost" onClick={onAdjust}>
          <SlidersHorizontalIcon className="size-3" />
          {tPeople("people.text_ab166bd5e8")}
        </Button>
      </div>
    </div>
  )
}

export function LeaveBalanceCards({
  balances,
  leaveTypesById,
  onOpenLedger,
  onAccrue,
  onAdjust,
}: Readonly<LeaveBalanceCardsProps>) {
  const { t: tPeople } = useTranslation()

  if (balances.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        {tPeople("people.text_84ec0d733c")} <strong>{tPeople("people.text_64005b46a5")}</strong>{" "}
        {tPeople("people.text_16e15437cf")}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {balances.map((bal) => (
        <BalanceCard
          key={bal.refId}
          bal={bal}
          lt={leaveTypesById.get(bal.leaveTypeRefId)}
          onOpenLedger={() => onOpenLedger(bal)}
          onAccrue={() => onAccrue(bal.leaveTypeRefId)}
          onAdjust={() => onAdjust(bal.leaveTypeRefId)}
        />
      ))}
    </div>
  )
}
