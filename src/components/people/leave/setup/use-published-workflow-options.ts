import * as React from "react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { useWorkflowDefinitionsList } from "@/hooks/use-workflow-definitions"

export function usePublishedWorkflowOptions(): UnifiedOptionItemDto[] {
  const filters = React.useMemo(
    () => ({
      page: 1,
      pageSize: 100,
      searchTerm: "",
      statusFilter: "published" as const,
      labelId: "all",
    }),
    []
  )
  const query = useWorkflowDefinitionsList(filters)
  return React.useMemo(
    () =>
      query.paged.items
        .filter((d) => Boolean(d.definitionId))
        .map((d) => {
          const id = d.definitionId ?? ""
          return {
            value: id,
            label: d.name || id,
            description: `v${d.version ?? 1} · ${id}`,
            disable: false,
            metadata: {},
          }
        }),
    [query.paged.items]
  )
}
