import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { useOrgPositionLookupOptions } from "@/hooks/use-org-lookups"
import {
  usePeopleEngagementCategoryOptions,
  usePeopleTerminationCategoryOptions,
} from "@/hooks/use-people-lookups"
import type { WorkerLifecycleKind } from "@/lib/people/people-api-parsers"

export function LifecycleKindFields({
  kind,
  legalEntityRefId,
  termCategory,
  onTermCategory,
  eligibleRehire,
  onEligibleRehire,
  rehireCategory,
  onRehireCategory,
  rehirePositionId,
  onRehirePositionId,
}: Readonly<{
  kind: WorkerLifecycleKind
  legalEntityRefId: string
  termCategory: string
  onTermCategory: (v: string) => void
  eligibleRehire: boolean
  onEligibleRehire: (v: boolean) => void
  rehireCategory: string
  onRehireCategory: (v: string) => void
  rehirePositionId: string
  onRehirePositionId: (v: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  const termCategories = usePeopleTerminationCategoryOptions(kind === "terminate")
  const engCategories = usePeopleEngagementCategoryOptions(kind === "rehire")
  const posOpts = useOrgPositionLookupOptions(legalEntityRefId, kind === "rehire")

  if (kind === "terminate") {
    return (
      <>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_a52dd85c53")}</Label>
          <OrgLookupSelect
            value={termCategory}
            onValueChange={onTermCategory}
            options={termCategories.options}
            placeholder={tPeople("people.text_a3c686e711")}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={eligibleRehire}
            onCheckedChange={(c) => onEligibleRehire(Boolean(c))}
          />
          {tPeople("people.text_c60dc7c911")}
        </label>
      </>
    )
  }
  if (kind === "rehire") {
    return (
      <>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_816a23c505")}</Label>
          <OrgLookupSelect
            value={rehireCategory}
            onValueChange={onRehireCategory}
            options={engCategories.options}
            placeholder={tPeople("people.text_a3c686e711")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_8063f7cca4")}</Label>
          <OrgLookupSelect
            value={rehirePositionId}
            onValueChange={onRehirePositionId}
            options={posOpts.options}
            placeholder={tPeople("people.text_b1acaa0b57")}
            emptyOptionValue=""
            emptyOptionLabel={tPeople("people.text_b1acaa0b57")}
          />
        </div>
      </>
    )
  }
  return null
}
