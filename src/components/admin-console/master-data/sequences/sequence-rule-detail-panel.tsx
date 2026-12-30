import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { EyeIcon } from "lucide-react"
import type { NumberSequencePreviewDto } from "@/api/generated/types/NumberSequencePreviewDto"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import {
  SeedCounterModal,
  SequenceCountersSection,
} from "@/components/admin-console/master-data/sequences/sequence-counter-section"
import {
  MasterDataDetailGrid,
  MasterDataStatusBadges,
} from "@/components/admin-console/master-data/shared/master-data-detail-grid"
import { MasterDataDetailActions } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { useNumberSequenceMutations } from "@/hooks/use-master-data-sequences"

function SequencePreviewSection({
  rule,
  previewResult,
  isPending,
  onPreview,
}: Readonly<{
  rule: NumberSequenceRuleDto
  previewResult: NumberSequencePreviewDto | null
  isPending: boolean
  onPreview: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">
            {_adminOrgT("adminConsole.text.k9f6d3c043b", { defaultValue: "Dry-Run Preview" })}
          </h3>
          <p className="text-xs text-muted-foreground">
            {_adminOrgT("adminUi.masterData.sequences.preview.description", { code: rule.code })}
          </p>
        </div>
        <Button size="sm" variant="outline" disabled={isPending} onClick={onPreview}>
          {isPending ? <Spinner className="size-3.5" /> : <EyeIcon />}
          {_adminOrgT("adminConsole.text.kf1fbb2b43d", { defaultValue: "Preview" })}
        </Button>
      </div>
      {previewResult && (
        <div className="rounded-md border bg-muted/40 p-3 text-sm">
          <div className="font-mono text-base font-semibold">{previewResult.formattedSample}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {_adminOrgT("adminUi.masterData.sequences.preview.scopeLabel")}{" "}
            <span className="font-mono">{previewResult.scopeBucketKey}</span> ·{" "}
            {_adminOrgT("adminUi.masterData.sequences.preview.periodLabel")}{" "}
            <span className="font-mono">{previewResult.periodBucketKey}</span> ·{" "}
            {_adminOrgT("adminUi.masterData.sequences.preview.dateLabel")}{" "}
            {previewResult.localReferenceDate}
          </div>
        </div>
      )}
    </div>
  )
}

function SequenceRuleDetailBody({
  rule,
  onEdit,
  onDelete,
  onToggleActive,
}: Readonly<{
  rule: NumberSequenceRuleDto
  onEdit: (rule: NumberSequenceRuleDto) => void
  onDelete: (rule: NumberSequenceRuleDto) => void
  onToggleActive: (rule: NumberSequenceRuleDto) => void
}>) {
  const { preview } = useNumberSequenceMutations()
  const [previewResult, setPreviewResult] = React.useState<NumberSequencePreviewDto | null>(null)
  const [seedOpen, setSeedOpen] = React.useState(false)

  return (
    <>
      <div className="flex flex-col gap-4 overflow-y-auto p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <MasterDataStatusBadges
            isActive={rule.isActive}
            isDefault={rule.isDefaultForDocumentType}
            isSystemSeeded={rule.isSystemSeeded}
          />
          <MasterDataDetailActions
            isActive={rule.isActive}
            onEdit={() => onEdit(rule)}
            onToggleActive={() => onToggleActive(rule)}
            onDelete={() => onDelete(rule)}
          />
        </div>
        <MasterDataDetailGrid
          fields={[
            { label: "Rule Code", value: rule.code, mono: true },
            { label: "Document Type", value: rule.documentTypeCode, mono: true },
            { label: "Format Template", value: rule.formatTemplate, mono: true, fullWidth: true },
            { label: "Reset Policy", value: rule.resetPolicy },
            { label: "Overflow Policy", value: rule.overflowPolicy },
            { label: "Prefix", value: rule.prefix, mono: true },
            { label: "Suffix", value: rule.suffix, mono: true },
            {
              label: "Start / Padding",
              value: `${rule.startNumber} / ${rule.paddingLength} (${rule.paddingChar})`,
            },
            { label: "Time Zone", value: rule.timeZoneId },
          ]}
        />
        <Separator />
        <SequencePreviewSection
          rule={rule}
          previewResult={previewResult}
          isPending={preview.isPending}
          onPreview={() =>
            preview.mutate(
              { body: { documentTypeCode: rule.documentTypeCode, sequenceRuleCode: rule.code } },
              { onSuccess: (data) => setPreviewResult(data) }
            )
          }
        />
        <Separator />
        <SequenceCountersSection ruleCode={rule.code} onOpenSeed={() => setSeedOpen(true)} />
      </div>
      {seedOpen && (
        <SeedCounterModal
          open={seedOpen}
          ruleCode={rule.code}
          defaultScope={previewResult?.scopeBucketKey ?? "GLOBAL"}
          defaultPeriod={previewResult?.periodBucketKey ?? ""}
          onOpenChange={setSeedOpen}
        />
      )}
    </>
  )
}

export function SequenceRuleDetailPanel({
  rule,
  onClose,
  onEdit,
  onDelete,
  onToggleActive,
}: Readonly<{
  rule: NumberSequenceRuleDto | null
  onClose: () => void
  onEdit: (rule: NumberSequenceRuleDto) => void
  onDelete: (rule: NumberSequenceRuleDto) => void
  onToggleActive: (rule: NumberSequenceRuleDto) => void
}>) {
  return (
    <AdminResponsivePanel
      open={Boolean(rule)}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      title={rule ? `${rule.code} — ${rule.name}` : ""}
      description={rule?.internationalName}
      desktopMaxWidthClass="sm:max-w-xl"
    >
      {rule && (
        <SequenceRuleDetailBody
          key={rule.code}
          rule={rule}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleActive={onToggleActive}
        />
      )}
    </AdminResponsivePanel>
  )
}
