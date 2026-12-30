import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CheckCircle2Icon,
  FileSignatureIcon,
  Link2Icon,
  Link2OffIcon,
  PencilIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import {
  OrgDetailRow,
  OrgDetailSkeleton,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { PersonSensitiveTab } from "@/components/people/persons/person-sensitive-tab"
import { PersonWorkforceTab } from "@/components/people/persons/person-workforce-tab"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatPeopleDate } from "@/lib/people/people-api-parsers"

export interface PersonDetailContentProps {
  item: PersonDetailDto | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onEditContact: (item: PersonDetailDto) => void
  onChangeLegalName: (item: PersonDetailDto) => void
  onBindUser: (item: PersonDetailDto) => void
  onUnbindUser: (item: PersonDetailDto) => void
  onToggleActive: (item: PersonDetailDto) => void
  onDelete: (item: PersonDetailDto) => void
}

type PersonOverviewTabProps = Pick<
  PersonDetailContentProps,
  | "onEditContact"
  | "onChangeLegalName"
  | "onBindUser"
  | "onUnbindUser"
  | "onToggleActive"
  | "onDelete"
> & {
  item: PersonDetailDto
}

function PersonOverviewActions({
  item,
  onEditContact,
  onChangeLegalName,
  onBindUser,
  onUnbindUser,
  onToggleActive,
  onDelete,
}: Readonly<PersonOverviewTabProps>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => onEditContact(item)}>
        <PencilIcon />
        {tPeople("people.text_857c28aa6c")}
      </Button>
      <Button size="sm" variant="outline" onClick={() => onChangeLegalName(item)}>
        <FileSignatureIcon />
        {tPeople("people.text_c6ce5ec3b1")}
      </Button>
      {item.userId ? (
        <Button size="sm" variant="outline" onClick={() => onUnbindUser(item)}>
          <Link2OffIcon />
          {tPeople("people.text_1ed19bf16a")}
        </Button>
      ) : (
        <Button size="sm" variant="outline" onClick={() => onBindUser(item)}>
          <Link2Icon />
          {tPeople("people.text_481f823b7b")}
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => onToggleActive(item)}>
        {item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
        {item.isActive
          ? tPeople("people.conditional.kd65ded9428")
          : tPeople("people.conditional.k92ef08325a")}
      </Button>
      <Button size="sm" variant="destructive" onClick={() => onDelete(item)}>
        <Trash2Icon />
        {tPeople("people.text_f6fdbe48dc")}
      </Button>
    </div>
  )
}

function PersonNameHistorySection({
  nameHistory,
}: Readonly<{ nameHistory: PersonDetailDto["nameHistory"] }>) {
  const { t: tPeople } = useTranslation()

  if (nameHistory.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {tPeople("people.text_0b8f71ab3a")}
        {nameHistory.length})
      </h3>
      <div className="divide-y rounded-lg border">
        {nameHistory.map((slice) => (
          <div key={slice.referenceId} className="flex flex-col gap-0.5 px-3 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">
                {slice.title} {slice.fullName} ({slice.internationalFullName})
              </span>
              <span className="text-xs text-muted-foreground">
                {formatPeopleDate(slice.effectiveFrom)} →{" "}
                {slice.effectiveTo
                  ? formatPeopleDate(slice.effectiveTo)
                  : tPeople("people.conditional.present")}
              </span>
            </div>
            {slice.changeReason && (
              <span className="text-xs text-muted-foreground">
                {tPeople("people.text_2c25e64f53")} {slice.changeReason}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

function PersonOverviewTab(props: Readonly<PersonOverviewTabProps>) {
  const { t: tPeople } = useTranslation()
  const { item } = props

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <PersonOverviewActions {...props} />

        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={tPeople("people.text_c91a42c0b5")}
            value={`${item.title} ${item.fullName}`}
          />
          <OrgDetailRow
            label={tPeople("people.text_5849b4a26c")}
            value={`${item.internationalTitle} ${item.internationalFullName}`}
          />
          <OrgDetailRow label={tPeople("people.text_ce2bd99c47")} value={item.nickname || "—"} />
          <OrgDetailRow label={tPeople("people.text_59f91af4ef")} value={item.primaryWorkEmail} />
          <OrgDetailRow label={tPeople("people.text_16bc6c2ec5")} value={item.workPhone || "—"} />
          <OrgDetailRow
            label={tPeople("people.text_a76e856aa2")}
            value={
              item.userId ? (
                <Badge variant="secondary" className="font-mono text-xs">
                  {item.userId}
                </Badge>
              ) : (
                tPeople("people.review.unbound")
              )
            }
          />
          <OrgDetailRow
            label={tPeople("people.text_bae7d5be70")}
            value={<OrgStatusBadge active={item.isActive} />}
          />
          <OrgDetailRow
            label={tPeople("people.text_accf40c89b")}
            value={formatPeopleDate(item.createdOnUtc)}
          />
        </div>

        <PersonNameHistorySection nameHistory={item.nameHistory} />
      </div>
    </ScrollArea>
  )
}

export function PersonDetailContent({
  item,
  isLoading,
  isError,
  onRetry,
  ...actionProps
}: Readonly<PersonDetailContentProps>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={8} />
  }
  if (isError || !item) {
    return (
      <OrgErrorState
        title={tPeople("people.text_69d1b2e765")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">{tPeople("people.text_0efc2e6be4")}</TabsTrigger>
          <TabsTrigger value="workforce">
            {tPeople("peopleUi.persons.tabs.workforceReporting")}
          </TabsTrigger>
          <TabsTrigger value="sensitive">
            {tPeople("peopleUi.persons.tabs.sensitiveIds")}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <PersonOverviewTab item={item} {...actionProps} />
      </TabsContent>
      <TabsContent value="workforce" className="flex min-h-0 flex-1 flex-col">
        <PersonWorkforceTab personRefId={item.referenceId} />
      </TabsContent>
      <TabsContent value="sensitive" className="flex min-h-0 flex-1 flex-col">
        <PersonSensitiveTab personRefId={item.referenceId} />
      </TabsContent>
    </Tabs>
  )
}
