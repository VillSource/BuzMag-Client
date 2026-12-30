import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { EmergencyContactDto } from "@/api/generated/types/EmergencyContactDto"
import type { UpsertEmergencyContactRequest } from "@/api/generated/types/UpsertEmergencyContactRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { normalizeNullableText, safeStr, toSafeNumber } from "@/lib/people/people-api-parsers"

export function PersonEmergencyContactModal({
  open,
  item,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  open: boolean
  item: EmergencyContactDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (body: UpsertEmergencyContactRequest) => Promise<unknown>
}>) {
  if (!open) {
    return null
  }
  return (
    <EmergencyInner
      key={item?.referenceId ?? "new"}
      item={item}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

function EmergencyModalFooter({
  isPending,
  canSubmit,
  onClose,
}: Readonly<{
  isPending: boolean
  canSubmit: boolean
  onClose: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
        {tPeople("people.text_77dfd2135f")}
      </Button>
      <Button type="submit" form="person-ec-form" disabled={!canSubmit || isPending}>
        {isPending && <Spinner className="size-3.5" />}
        {tPeople("people.text_dbd673c6a7")}
      </Button>
    </>
  )
}

function EmergencyInner({
  item,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  item: EmergencyContactDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (body: UpsertEmergencyContactRequest) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [name, setName] = React.useState(() => safeStr(item?.contactName))
  const [rel, setRel] = React.useState(() => safeStr(item?.relationship))
  const [phone, setPhone] = React.useState(() => safeStr(item?.primaryPhone))
  const [secPhone, setSecPhone] = React.useState(() => safeStr(item?.secondaryPhone))
  const [priority, setPriority] = React.useState(() => String(toSafeNumber(item?.priorityOrder, 1)))

  const canSubmit = [name, rel, phone].every((v) => v.trim().length > 0)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || isPending) {
      return
    }
    try {
      await onSave({
        emergencyContactRefId: item?.referenceId ?? null,
        contactName: name.trim(),
        relationship: rel.trim(),
        primaryPhone: phone.trim(),
        secondaryPhone: normalizeNullableText(secPhone),
        priorityOrder: Math.max(1, toSafeNumber(priority, 1)),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title={
        item ? tPeople("people.conditional.kfee8ef5f29") : tPeople("people.conditional.k07f34fb156")
      }
      footer={
        <EmergencyModalFooter
          isPending={isPending}
          canSubmit={canSubmit}
          onClose={() => onOpenChange(false)}
        />
      }
    >
      <form
        id="person-ec-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_b5737a5302")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_901dacc248")}</Label>
            <Input
              placeholder={tPeople("people.text_bf2ca24737")}
              value={rel}
              onChange={(e) => setRel(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_97330fff53")}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_8714c92f0e")}</Label>
            <Input value={secPhone} onChange={(e) => setSecPhone(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_2845f29c17")}</Label>
            <Input
              type="number"
              min={1}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            />
          </div>
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
