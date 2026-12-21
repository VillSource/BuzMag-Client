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
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { PersonSensitiveTab } from "@/components/people/persons/person-sensitive-tab"
import { PersonWorkforceTab } from "@/components/people/persons/person-workforce-tab"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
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

function PersonOverviewTab({
  item,
  props,
}: {
  item: PersonDetailDto
  props: PersonDetailContentProps
}) {
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => props.onEditContact(item)}>
            <PencilIcon />
            Edit contact
          </Button>
          <Button size="sm" variant="outline" onClick={() => props.onChangeLegalName(item)}>
            <FileSignatureIcon />
            Legal name change
          </Button>
          {item.userId ? (
            <Button size="sm" variant="outline" onClick={() => props.onUnbindUser(item)}>
              <Link2OffIcon />
              Unbind user
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => props.onBindUser(item)}>
              <Link2Icon />
              Bind user
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => props.onToggleActive(item)}>
            {item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
            {item.isActive ? "Deactivate" : "Activate"}
          </Button>
          <Button size="sm" variant="destructive" onClick={() => props.onDelete(item)}>
            <Trash2Icon />
            Delete
          </Button>
        </div>

        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow label="Full name (Local)" value={`${item.title} ${item.fullName}`} />
          <OrgDetailRow label="Full name (Intl.)" value={`${item.internationalTitle} ${item.internationalFullName}`} />
          <OrgDetailRow label="Nickname" value={item.nickname || "—"} />
          <OrgDetailRow label="Primary work email" value={item.primaryWorkEmail} />
          <OrgDetailRow label="Work phone" value={item.workPhone || "—"} />
          <OrgDetailRow
            label="Bound Identity user"
            value={
              item.userId ? (
                <Badge variant="secondary" className="font-mono text-xs">
                  {item.userId}
                </Badge>
              ) : (
                "Unbound"
              )
            }
          />
          <OrgDetailRow label="Status" value={<OrgStatusBadge active={item.isActive} />} />
          <OrgDetailRow label="Created" value={formatPeopleDate(item.createdOnUtc)} />
        </div>

        {item.nameHistory.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Legal Name History ({item.nameHistory.length})
            </h3>
            <div className="divide-y rounded-lg border">
              {item.nameHistory.map((slice) => (
                <div key={slice.referenceId} className="flex flex-col gap-0.5 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">
                      {slice.title} {slice.fullName} ({slice.internationalFullName})
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatPeopleDate(slice.effectiveFrom)} →{" "}
                      {slice.effectiveTo ? formatPeopleDate(slice.effectiveTo) : "Present"}
                    </span>
                  </div>
                  {slice.changeReason && (
                    <span className="text-xs text-muted-foreground">
                      Reason: {slice.changeReason}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </ScrollArea>
  )
}

export function PersonDetailContent(props: PersonDetailContentProps) {
  const { item, isLoading, isError, onRetry } = props
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }
  if (isError || !item) {
    return (
      <OrgErrorState
        title="Could not load person profile"
        description="Verify your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="workforce">Workforce &amp; Reporting</TabsTrigger>
          <TabsTrigger value="sensitive">Sensitive &amp; IDs</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <PersonOverviewTab item={item} props={props} />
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
