import * as React from "react"
import { HashIcon } from "lucide-react"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  useNumberSequenceCountersQuery,
  useNumberSequenceMutations,
} from "@/hooks/use-master-data-sequences"

export function SequenceCountersSection({
  ruleCode,
  onOpenSeed,
}: Readonly<{
  ruleCode: string
  onOpenSeed: () => void
}>) {
  const countersQuery = useNumberSequenceCountersQuery(ruleCode)
  const counters = countersQuery.data ?? []

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Running Counters</h3>
        <Button size="sm" variant="outline" onClick={onOpenSeed}>
          <HashIcon />
          Seed Counter
        </Button>
      </div>
      {countersQuery.isLoading && (
        <p className="text-xs text-muted-foreground">Loading counters…</p>
      )}
      {!countersQuery.isLoading && counters.length === 0 && (
        <p className="text-xs text-muted-foreground">
          No counters allocated yet for this rule.
        </p>
      )}
      {counters.length > 0 && (
        <div className="divide-y rounded-md border">
          {counters.map((c) => (
            <div
              key={c.refId}
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-mono font-medium">
                  {c.scopeBucketKey} / {c.periodBucketKey}
                </div>
                <div className="text-muted-foreground">
                  Last: {c.lastFormattedNumber ?? "—"} · Allocated: {c.allocatedCount}
                </div>
              </div>
              <span className="font-mono font-semibold tabular-nums">
                #{c.lastValue}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function SeedCounterModal({
  open,
  ruleCode,
  defaultScope,
  defaultPeriod,
  onOpenChange,
}: Readonly<{
  open: boolean
  ruleCode: string
  defaultScope: string
  defaultPeriod: string
  onOpenChange: (open: boolean) => void
}>) {
  const { seedCounter } = useNumberSequenceMutations()
  const [scopeBucket, setScopeBucket] = React.useState(defaultScope)
  const [periodBucket, setPeriodBucket] = React.useState(defaultPeriod)
  const [lastValue, setLastValue] = React.useState("0")

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (seedCounter.isPending) {
      return
    }
    seedCounter.mutate(
      {
        path: { code: ruleCode },
        body: {
          scopeBucketKey: scopeBucket.trim() || "GLOBAL",
          periodBucketKey: periodBucket.trim() || "ALL",
          lastValue: Number(lastValue) || 0,
        },
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!seedCounter.isPending) {
          onOpenChange(next)
        }
      }}
      title="Seed Sequence Counter"
      description="Override LastValue for a scope/period bucket (e.g. legacy migration)."
      desktopMaxWidthClass="sm:max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" disabled={seedCounter.isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="seed-counter-form" disabled={seedCounter.isPending}>
            {seedCounter.isPending && <Spinner className="size-3.5" />}
            Seed Counter
          </Button>
        </>
      }
    >
      <form id="seed-counter-form" onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="seed-scope">Scope Bucket Key</Label>
          <Input id="seed-scope" value={scopeBucket} onChange={(e) => setScopeBucket(e.target.value)} placeholder="GLOBAL" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="seed-period">Period Bucket Key</Label>
          <Input id="seed-period" value={periodBucket} onChange={(e) => setPeriodBucket(e.target.value)} placeholder="e.g. 2026 or 2026-12" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="seed-val">Last Value</Label>
          <Input id="seed-val" type="number" min="0" value={lastValue} onChange={(e) => setLastValue(e.target.value)} />
        </div>
      </form>
    </AdminResponsiveModal>
  )
}
