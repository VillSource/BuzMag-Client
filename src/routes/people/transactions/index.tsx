import { createFileRoute } from "@tanstack/react-router"
import { TransactionsRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/transactions/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { personRefId?: string; workRelationshipRefId?: string } => ({
    personRefId:
      typeof search.personRefId === "string" && search.personRefId.trim()
        ? search.personRefId.trim()
        : undefined,
    workRelationshipRefId:
      typeof search.workRelationshipRefId === "string" &&
      search.workRelationshipRefId.trim()
        ? search.workRelationshipRefId.trim()
        : undefined,
  }),
  component: TransactionsRoute,
})
