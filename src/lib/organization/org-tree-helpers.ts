import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"

function* walkTree(nodes: OrganizationTreeNodeResponse[]): Generator<OrganizationTreeNodeResponse> {
  const pending = nodes.toReversed()
  const visited = new Set<OrganizationTreeNodeResponse>()
  while (pending.length > 0) {
    const node = pending.pop()!
    if (visited.has(node)) continue
    visited.add(node)
    yield node
    for (const child of node.children.toReversed()) {
      pending.push(child)
    }
  }
}

export function collectTreeNodeIds(nodes: OrganizationTreeNodeResponse[]): Set<string> {
  return new Set(Array.from(walkTree(nodes), (node) => node.refId))
}

export function collectSubtreeIds(
  nodes: OrganizationTreeNodeResponse[],
  targetRefId: string
): Set<string> {
  for (const node of walkTree(nodes)) {
    if (node.refId === targetRefId) return collectTreeNodeIds([node])
  }
  return new Set()
}

function matchesNodeKeyword(node: OrganizationTreeNodeResponse, term: string): boolean {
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

  const ancestors = new Set<OrganizationTreeNodeResponse>()
  const filterList = (list: OrganizationTreeNodeResponse[]): OrganizationTreeNodeResponse[] => {
    const kept: OrganizationTreeNodeResponse[] = []
    for (const node of list) {
      if (ancestors.has(node)) continue
      ancestors.add(node)
      const filteredChildren = filterList(node.children)
      ancestors.delete(node)
      if (matchesNodeKeyword(node, term) || filteredChildren.length > 0) {
        kept.push({ ...node, children: filteredChildren })
      }
    }
    return kept
  }

  return filterList(nodes)
}

export function countTreeNodes(nodes: OrganizationTreeNodeResponse[]): number {
  return Array.from(walkTree(nodes)).length
}
