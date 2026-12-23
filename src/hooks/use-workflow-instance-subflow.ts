import * as React from "react"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  readContainerAtPath,
  type SubflowPathSegment,
} from "@/lib/workflows/elsa-subworkflow"

export function useWorkflowInstanceSubflow(
  setSelectedNodeId: (id: string | null) => void
) {
  const [subflowPath, setSubflowPath] = React.useState<SubflowPathSegment[]>([])

  const openSubflow = React.useCallback(
    (segment: SubflowPathSegment) => {
      setSubflowPath((prev) => [...prev, segment])
      setSelectedNodeId(null)
    },
    [setSelectedNodeId]
  )

  const navigateToSubflow = React.useCallback(
    (targetIndex: number) => {
      setSubflowPath((prev) =>
        targetIndex < 0 ? [] : prev.slice(0, targetIndex + 1)
      )
      setSelectedNodeId(null)
    },
    [setSelectedNodeId]
  )

  const resolveEffectiveDefinition = React.useCallback(
    (
      definition: LinkedWorkflowDefinitionModel | null | undefined
    ): LinkedWorkflowDefinitionModel | null => {
      if (!definition) return null
      if (subflowPath.length === 0) return definition
      const subRoot = readContainerAtPath(definition.root, subflowPath)
      if (!subRoot) return definition
      return {
        ...definition,
        root: subRoot as LinkedWorkflowDefinitionModel["root"],
      }
    },
    [subflowPath]
  )

  return {
    subflowPath,
    openSubflow,
    navigateToSubflow,
    resolveEffectiveDefinition,
  }
}
