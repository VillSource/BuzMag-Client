import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <ShieldAlertIcon className="size-5 text-muted-foreground" />
      </div>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-medium">{tPeople("people.text_2e1d00b01c")}</p>
        <p className="text-xs text-muted-foreground">{tPeople("people.review.privacy")}</p>
      </div>
      <Button size="sm" variant="outline" onClick={onReveal}>
        <EyeIcon />
        {tPeople("people.text_a663663a2d")}
      </Button>
    </div>
  )
}

function buildDemographicRows(
  profile: PersonSensitiveProfileDto | null,
  tPeople: ReturnType<typeof useTranslation>["t"]
) {
  if (!profile) {
    return [
      { label: tPeople("people.review.dateOfBirth"), value: "—" },
      { label: tPeople("people.review.gender"), value: "—" },
      { label: tPeople("people.review.nationality"), value: "—" },
      { label: tPeople("people.review.personalEmail"), value: "—" },
      { label: tPeople("people.review.mobile"), value: "—" },
      { label: tPeople("people.review.address"), value: "—" },
    ]
  }
  return [
    { label: tPeople("people.review.dateOfBirth"), value: formatPeopleDate(profile.dateOfBirth) },
    { label: tPeople("people.review.gender"), value: safeStr(profile.gender, "—") || "—" },
    { label: tPeople("people.review.nationality"), value: safeStr(profile.nationalityCode, "—") },
    { label: tPeople("people.review.personalEmail"), value: safeStr(profile.personalEmail, "—") },
    { label: tPeople("people.review.mobile"), value: safeStr(profile.mobilePhone, "—") },
    {
      label: tPeople("people.review.address"),
      value: formatAddressSummary(profile.currentAddress),
    },
  ]
}

export function DemographicsSection({
  profile,
  onEdit,
}: Readonly<{
  profile: PersonSensitiveProfileDto | null
  onEdit: () => void
}>) {
  const { t: tPeople } = useTranslation()

  const rows = buildDemographicRows(profile, tPeople)
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {tPeople("people.review.demographics")}
        </h3>
        <Button size="sm" variant="outline" onClick={onEdit}>
          <PencilIcon />
          {tPeople("people.text_5301648dcf")}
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
  const { t: tPeople } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {tPeople("people.text_ef5a3dde9a")}
          {items.length})
        </h3>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <PlusIcon />
          {tPeople("people.text_01396d4fd1")}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          {tPeople("people.text_2a5de4319e")}
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {items.map((doc) => (
            <div
              key={doc.referenceId}
              className="flex items-center justify-between gap-2 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium">{doc.identificationType}</span>
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {doc.issuingCountryCode}
                  </Badge>
                  {doc.isPrimary && (
                    <Badge variant="secondary" className="text-[11px]">
                      {tPeople("people.text_a9a96ec019")}
                    </Badge>
                  )}
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {doc.documentNumber} {tPeople("people.text_c5df2934db")}{" "}
                  {formatPeopleDate(doc.expiryDate)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={tPeople("people.text_0ec67eeea8")}
                  onClick={() => onEdit(doc)}
                >
                  <PencilIcon />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={tPeople("people.text_2188e8b201")}
                  onClick={() => onDelete(doc)}
                >
                  <Trash2Icon className="text-destructive" />
                </Button>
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
  const { t: tPeople } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {tPeople("people.text_be169f2fbe")}
          {items.length})
        </h3>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <PlusIcon />
          {tPeople("people.text_6da0b4b802")}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          {tPeople("people.text_1372fa58e4")}
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {items.map((ec) => (
            <div
              key={ec.referenceId}
              className="flex items-center justify-between gap-2 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary" className="text-[11px]">
                    #{toSafeNumber(ec.priorityOrder, 1)}
                  </Badge>
                  <span className="text-sm font-medium">{ec.contactName}</span>
                  <span className="text-xs text-muted-foreground">({ec.relationship})</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {ec.primaryPhone}
                  {ec.secondaryPhone ? ` · ${ec.secondaryPhone}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={tPeople("people.text_fee8ef5f29")}
                  onClick={() => onEdit(ec)}
                >
                  <PencilIcon />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={tPeople("people.text_f551bd3437")}
                  onClick={() => onDelete(ec)}
                >
                  <Trash2Icon className="text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
