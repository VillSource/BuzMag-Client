import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { useNavigate } from "@tanstack/react-router"
import { ActivityIcon, PlusIcon } from "lucide-react"
import {
  DirectReportsList,
  EffectiveManagerCard,
  RelationshipsList,
} from "@/components/people/persons/person-workforce-sections"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { usePeoplePersonReportingQueries } from "@/hooks/use-people-reporting"
import { usePeoplePersonWorkersQuery } from "@/hooks/use-people-workers"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"

export function PersonWorkforceTab({ personRefId }: Readonly<{ personRefId: string }>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const workersQuery = usePeoplePersonWorkersQuery(personRefId)
  const reporting = usePeoplePersonReportingQueries(personRefId, activeLegalEntityRefId)
  const relationships = workersQuery.data ?? []

  const openPerson = (id: string) =>
    void navigate({ to: "/people/persons/$refId", params: { refId: id } })

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-4">
        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {tPeople("people.text_596555cffa")}
              {relationships.length})
            </h3>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void navigate({ to: "/people/transactions", search: { personRefId } })
                }
              >
                <ActivityIcon />
                {tPeople("people.text_1e3281a962")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void navigate({ to: "/people/workers", search: { hirePersonRefId: personRefId } })
                }
              >
                <PlusIcon />
                {tPeople("people.text_f5846afb2e")}
              </Button>
            </div>
          </div>
          <RelationshipsList
            items={relationships}
            isLoading={workersQuery.isLoading}
            onOpenWorker={(id) =>
              void navigate({ to: "/people/workers/$refId", params: { refId: id } })
            }
          />
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {tPeople("people.text_93bf080704")}
          </h3>
          <EffectiveManagerCard
            manager={reporting.effectiveManager}
            isLoading={reporting.isLoadingManager}
            onOpenPerson={openPerson}
          />
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {tPeople("people.text_a72c612fa2")}
            {reporting.directReports.length})
          </h3>
          <DirectReportsList
            items={reporting.directReports}
            isLoading={reporting.isLoadingDirectReports}
            onOpenPerson={openPerson}
          />
        </section>
      </div>
    </ScrollArea>
  )
}
