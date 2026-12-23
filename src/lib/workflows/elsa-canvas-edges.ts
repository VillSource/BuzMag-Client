import { type Connection, MarkerType } from "@xyflow/react"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

export function bindDeleteCallback(
  edge: ElsaCanvasEdge,
  onDeleteEdge: (edgeId: string) => void
): ElsaCanvasEdge {
  const data = edge.data ? { ...edge.data, onDeleteEdge } : { onDeleteEdge }
  return { ...edge, data }
}

export function createConnectedEdge(
  connection: Connection,
  nodes: ElsaCanvasNode[],
  onDeleteEdge: (edgeId: string) => void
): ElsaCanvasEdge | null {
  if (!connection.source || !connection.target) return null
  const sourcePort = connection.sourceHandle || "Done"
  const targetPort = connection.targetHandle || "In"
  const srcNode = nodes.find((n) => n.id === connection.source)
  const ports = srcNode?.data.outputPorts ?? []
  const portCount = ports.length || 1
  const foundIdx = ports.findIndex((p) => p.name === sourcePort)
  const portIndex = foundIdx >= 0 ? foundIdx : 0
  return {
    id: `e:${connection.source}:${sourcePort}->${connection.target}:${targetPort}`,
    source: connection.source,
    target: connection.target,
    sourceHandle: sourcePort,
    targetHandle: targetPort,
    type: "elsaEdge",
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    data: {
      portLabel: sourcePort,
      showPortLabel: portCount > 1 || sourcePort !== "Done",
      portIndex,
      portCount,
      readOnly: false,
      onDeleteEdge,
    },
  }
}
