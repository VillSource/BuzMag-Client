import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useOrgLegalEntityOptions } from "@/hooks/use-org-lookups"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import { getInitials } from "@/lib/people/people-api-parsers"

export function PersonInitialsAvatar({
  fullName,
  className,
}: Readonly<{
  fullName: string
  className?: string
}>) {
  return (
    <Avatar className={cn("size-8 shrink-0", className)}>
      <AvatarFallback className="text-xs font-medium">{getInitials(fullName)}</AvatarFallback>
    </Avatar>
  )
}

export function WorkerStatusBadge({ status }: Readonly<{ status: string }>) {
  const norm = status.toLowerCase()
  if (norm.includes("terminat") || norm.includes("cancel")) {
    return <Badge variant="destructive">{status}</Badge>
  }
  if (
    norm.includes("leave") ||
    norm.includes("suspend") ||
    norm.includes("probat") ||
    norm.includes("pre")
  ) {
    return <Badge variant="outline">{status}</Badge>
  }
  return <Badge variant="default">{status}</Badge>
}

export function TransactionStateBadge({ state }: Readonly<{ state: string }>) {
  const norm = state.toLowerCase()
  if (norm.includes("cancel") || norm.includes("void") || norm.includes("revert")) {
    return <Badge variant="destructive">{state}</Badge>
  }
  if (norm.includes("schedul") || norm.includes("pending")) {
    return <Badge variant="outline">{state}</Badge>
  }
  return <Badge variant="secondary">{state}</Badge>
}

export function PeopleLegalEntityFilter({
  className = "w-52",
}: Readonly<{
  className?: string
}>) {
  const { t: tPeople } = useTranslation()

  const { activeLegalEntityRefId, setActiveLegalEntityRefId } = useOrganizationContext()
  const leQuery = useOrgLegalEntityOptions()

  return (
    <OrgLookupSelect
      value={activeLegalEntityRefId}
      onValueChange={setActiveLegalEntityRefId}
      options={leQuery.options}
      placeholder={tPeople("people.text_f6d9ad9928")}
      emptyOptionValue="all"
      emptyOptionLabel={tPeople("people.text_f6d9ad9928")}
      ariaLabel={tPeople("people.text_e389a7cbaa")}
      className={className}
    />
  )
}
