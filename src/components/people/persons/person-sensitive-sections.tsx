import { EyeIcon, PencilIcon, PlusIcon, ShieldAlertIcon, Trash2Icon } from "lucide-react"
import type { EmergencyContactDto } from "@/api/generated/types/EmergencyContactDto"
import type { PersonIdentificationDto } from "@/api/generated/types/PersonIdentificationDto"
import type { PersonSensitiveProfileDto } from "@/api/generated/types/PersonSensitiveProfileDto"
import { OrgDetailRow } from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  formatAddressSummary,
  formatPeopleDate,
  safeStr,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export function SensitivePrivacyGate({ onReveal }: Readonly<{ onReveal: () => void }>) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <ShieldAlertIcon className="size-5 text-muted-foreground" />
      </div>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-medium">PDPA-Protected Sensitive Profile</p>
        <p className="text-xs text-muted-foreground">
          Demographics, national IDs, personal phone/address, and emergency
          contacts are fetched only upon explicit inspection.
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={onReveal}>
        <EyeIcon />
        Reveal Sensitive Profile
      </Button>
    </div>
  )
}

function buildDemographicRows(profile: PersonSensitiveProfileDto | null) {
  if (!profile) {
    return [
      { label: "Date of birth", value: "—" },
      { label: "Gender", value: "—" },
      { label: "Nationality", value: "—" },
      { label: "Personal email", value: "—" },
      { label: "Mobile phone", value: "—" },
      { label: "Residential address", value: "—" },
    ]
  }
  return [
    { label: "Date of birth", value: formatPeopleDate(profile.dateOfBirth) },
    { label: "Gender", value: safeStr(profile.gender, "—") || "—" },
    { label: "Nationality", value: safeStr(profile.nationalityCode, "—") },
    { label: "Personal email", value: safeStr(profile.personalEmail, "—") },
    { label: "Mobile phone", value: safeStr(profile.mobilePhone, "—") },
    { label: "Residential address", value: formatAddressSummary(profile.currentAddress) },
  ]
}

export function DemographicsSection({
  profile,
  onEdit,
}: Readonly<{
  profile: PersonSensitiveProfileDto | null
  onEdit: () => void
}>) {
  const rows = buildDemographicRows(profile)
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Demographics &amp; Personal Contact
        </h3>
        <Button size="sm" variant="outline" onClick={onEdit}>
          <PencilIcon />
          Edit
        </Button>
      </div>
      <div className="divide-y rounded-lg border px-3">
        {rows.map((r) => (
          <OrgDetailRow key={r.label} label={r.label} value={r.value} />
        ))}
      </div>
    </section>
  )
}

export function IdentificationsSection({
  items,
  onAdd,
  onEdit,
  onDelete,
}: Readonly<{
  items: PersonIdentificationDto[]
  onAdd: () => void
  onEdit: (doc: PersonIdentificationDto) => void
  onDelete: (doc: PersonIdentificationDto) => void
}>) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Identifications ({items.length})
        </h3>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <PlusIcon />
          Add ID
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          No identification documents recorded.
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {items.map((doc) => (
            <div key={doc.referenceId} className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium">{doc.identificationType}</span>
                  <Badge variant="outline" className="font-mono text-[11px]">{doc.issuingCountryCode}</Badge>
                  {doc.isPrimary && <Badge variant="secondary" className="text-[11px]">Primary</Badge>}
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {doc.documentNumber} · Exp: {formatPeopleDate(doc.expiryDate)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button size="icon-sm" variant="ghost" aria-label="Edit identification" onClick={() => onEdit(doc)}><PencilIcon /></Button>
                <Button size="icon-sm" variant="ghost" aria-label="Remove identification" onClick={() => onDelete(doc)}><Trash2Icon className="text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function EmergencyContactsSection({
  items,
  onAdd,
  onEdit,
  onDelete,
}: Readonly<{
  items: EmergencyContactDto[]
  onAdd: () => void
  onEdit: (ec: EmergencyContactDto) => void
  onDelete: (ec: EmergencyContactDto) => void
}>) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Emergency Contacts ({items.length})
        </h3>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <PlusIcon />
          Add contact
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          No emergency contacts recorded.
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {items.map((ec) => (
            <div key={ec.referenceId} className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary" className="text-[11px]">#{toSafeNumber(ec.priorityOrder, 1)}</Badge>
                  <span className="text-sm font-medium">{ec.contactName}</span>
                  <span className="text-xs text-muted-foreground">({ec.relationship})</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {ec.primaryPhone}{ec.secondaryPhone ? ` · ${ec.secondaryPhone}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button size="icon-sm" variant="ghost" aria-label="Edit emergency contact" onClick={() => onEdit(ec)}><PencilIcon /></Button>
                <Button size="icon-sm" variant="ghost" aria-label="Remove emergency contact" onClick={() => onDelete(ec)}><Trash2Icon className="text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
