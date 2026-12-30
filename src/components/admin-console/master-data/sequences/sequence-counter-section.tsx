import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const countersQuery = useNumberSequenceCountersQuery(ruleCode)
  const counters = countersQuery.data ?? []

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          {_adminOrgT("adminConsole.text.ke610788bcf", { defaultValue: "Running Counters" })}
        </h3>
        <Button size="sm" variant="outline" onClick={onOpenSeed}>
          <HashIcon />
          {_adminOrgT("adminConsole.text.k6b6a408ab4", { defaultValue: "Seed Counter" })}
        </Button>
      </div>
      {countersQuery.isLoading && (
        <p className="text-xs text-muted-foreground">
          {_adminOrgT("adminConsole.text.k7e96181bc6", { defaultValue: "Loading counters…" })}
        </p>
      )}
      {!countersQuery.isLoading && counters.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {_adminOrgT("adminConsole.text.k9955b28c19", {
            defaultValue: "No counters allocated yet for this rule.",
          })}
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
                  {_adminOrgT("adminUi.masterData.sequences.counters.lastFormatted", {
                    value: c.lastFormattedNumber ?? "—",
                  })}{" "}
                  ·{" "}
                  {_adminOrgT("adminUi.masterData.sequences.counters.allocatedCount", {
                    count: c.allocatedCount,
                  })}
                </div>
              </div>
              <span className="font-mono font-semibold tabular-nums">#{c.lastValue}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SeedCounterForm({
  ruleCode,
  defaultScope,
  defaultPeriod,
  seedCounter,
  onSuccess,
}: Readonly<{
  ruleCode: string
  defaultScope: string
  defaultPeriod: string
  seedCounter: ReturnType<typeof useNumberSequenceMutations>["seedCounter"]
  onSuccess: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
      { onSuccess }
    )
  }

  return (
    <form id="seed-counter-form" onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="seed-scope">
          {_adminOrgT("adminConsole.text.k35452ec1d4", { defaultValue: "Scope Bucket Key" })}
        </Label>
        <Input
          id="seed-scope"
          value={scopeBucket}
          onChange={(e) => setScopeBucket(e.target.value)}
          placeholder={_adminOrgT("adminUi.masterData.sequences.counters.scopePlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seed-period">
          {_adminOrgT("adminConsole.text.kb8dd958895", { defaultValue: "Period Bucket Key" })}
        </Label>
        <Input
          id="seed-period"
          value={periodBucket}
          onChange={(e) => setPeriodBucket(e.target.value)}
          placeholder={_adminOrgT("adminUi.masterData.sequences.counters.periodPlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seed-val">
          {_adminOrgT("adminConsole.text.kc7def202b6", { defaultValue: "Last Value" })}
        </Label>
        <Input
          id="seed-val"
          type="number"
          min="0"
          value={lastValue}
          onChange={(e) => setLastValue(e.target.value)}
        />
      </div>
    </form>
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { seedCounter } = useNumberSequenceMutations()

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!seedCounter.isPending) {
          onOpenChange(next)
        }
      }}
      title={_adminOrgT("adminConsole.text.k44be4905ee", { defaultValue: "Seed Sequence Counter" })}
      description={_adminOrgT("adminConsole.text.k7c334d4979", {
        defaultValue: "Override LastValue for a scope/period bucket (e.g. legacy migration).",
      })}
      desktopMaxWidthClass="sm:max-w-sm"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={seedCounter.isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="seed-counter-form" disabled={seedCounter.isPending}>
            {seedCounter.isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("adminConsole.text.k6b6a408ab4", { defaultValue: "Seed Counter" })}
          </Button>
        </>
      }
    >
      <SeedCounterForm
        ruleCode={ruleCode}
        defaultScope={defaultScope}
        defaultPeriod={defaultPeriod}
        seedCounter={seedCounter}
        onSuccess={() => onOpenChange(false)}
      />
    </AdminResponsiveModal>
  )
}
