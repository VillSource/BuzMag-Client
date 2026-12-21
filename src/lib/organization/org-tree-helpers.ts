import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"

export function collectTreeNodeIds(
  nodes: OrganizationTreeNodeResponse[]
): Set<string> {
  const ids = new Set<string>()
  const visit = (list: OrganizationTreeNodeResponse[]) => {
    for (const node of list) {
      ids.add(node.refId)
      if (node.children.length > 0) {
        visit(node.children)
      }
    }
  }
  visit(nodes)
  return ids
}

export function collectSubtreeIds(
  nodes: OrganizationTreeNodeResponse[],
  targetRefId: string
): Set<string> {
  const result = new Set<string>()
  const findTarget = (
    list: OrganizationTreeNodeResponse[]
  ): OrganizationTreeNodeResponse | null => {
    for (const node of list) {
      if (node.refId === targetRefId) {
        return node
      }
      const match = findTarget(node.children)
      if (match) {
        return match
      }
    }
    return null
  }

  const root = findTarget(nodes)
  if (!root) {
    result.add(targetRefId)
    return result
  }

  const gather = (node: OrganizationTreeNodeResponse) => {
    result.add(node.refId)
    for (const child of node.children) {
      gather(child)
    }
  }
  gather(root)
  return result
}

function matchesNodeKeyword(
  node: OrganizationTreeNodeResponse,
  term: string
): boolean {
  const haystack = [
    node.code,
    node.name,
    node.intlName,
    node.typeName,
    node.managerTitle,
    node.managerCode,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
  return haystack.includes(term)
}

export function filterOrganizationTree(
  nodes: OrganizationTreeNodeResponse[],
  keyword: string
): OrganizationTreeNodeResponse[] {
  const term = keyword.trim().toLowerCase()
  if (!term) {
    return nodes
  }

  const filterList = (
    list: OrganizationTreeNodeResponse[]
  ): OrganizationTreeNodeResponse[] => {
    const kept: OrganizationTreeNodeResponse[] = []
    for (const node of list) {
      const filteredChildren = filterList(node.children)
      if (matchesNodeKeyword(node, term) || filteredChildren.length > 0) {
        kept.push({ ...node, children: filteredChildren })
      }
    }
    return kept
  }

  return filterList(nodes)
}

export function countTreeNodes(nodes: OrganizationTreeNodeResponse[]): number {
  return nodes.reduce(
    (sum, node) => sum + 1 + countTreeNodes(node.children),
    0
  )
}
