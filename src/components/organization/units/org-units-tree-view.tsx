import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  EyeIcon,
  FolderTreeIcon,
  Maximize2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UserCogIcon,
  XCircleIcon,
} from "lucide-react"
import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"
import { OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export interface OrgUnitsTreeViewProps {
  nodes: OrganizationTreeNodeResponse[]
  expandedIds: Set<string>
  onToggleExpand: (refId: string) => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onAddChild: (parentNode: OrganizationTreeNodeResponse) => void
  onEdit: (refId: string) => void
  onMove: (node: OrganizationTreeNodeResponse) => void
  onAssignManager: (node: OrganizationTreeNodeResponse) => void
  onToggleActive: (node: OrganizationTreeNodeResponse) => void
  onDelete: (node: OrganizationTreeNodeResponse) => void
}

type TreeNodeRowCallbacks = Omit<OrgUnitsTreeViewProps, "nodes">

function buildTreeNodeActions(
  node: OrganizationTreeNodeResponse,
  props: TreeNodeRowCallbacks,
  t: (key: string, options: { defaultValue: string }) => string
) {
  return [
    {
      id: "inspect",
      label: t("adminConsole.text.k08b6e9f997", { defaultValue: "Quick inspect" }),
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(node.refId),
    },
    {
      id: "detail",
      label: t("adminConsole.text.k93eb08fae2", { defaultValue: "Open full detail" }),
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(node.refId),
    },
    {
      id: "add-child",
      label: t("adminConsole.text.k78190bd35f", { defaultValue: "Add child unit" }),
      icon: <PlusIcon />,
      separatorBefore: true,
      onSelect: () => props.onAddChild(node),
    },
    {
      id: "edit",
      label: t("adminConsole.text.k50e5c91889", { defaultValue: "Edit unit" }),
      icon: <PencilIcon />,
      onSelect: () => props.onEdit(node.refId),
    },
    {
      id: "move",
      label: t("adminConsole.text.k98e0743dcf", { defaultValue: "Move unit" }),
      icon: <FolderTreeIcon />,
      onSelect: () => props.onMove(node),
    },
    {
      id: "manager",
      label: t("adminConsole.text.k2ed1130333", { defaultValue: "Assign manager" }),
      icon: <UserCogIcon />,
      onSelect: () => props.onAssignManager(node),
    },
    {
      id: "toggle-active",
      label: node.isActive
        ? t("adminConsole.text.kd65ded9428", { defaultValue: "Deactivate" })
        : t("adminConsole.text.k92ef08325a", { defaultValue: "Activate" }),
      icon: node.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
      onSelect: () => props.onToggleActive(node),
    },
    {
      id: "delete",
      label: t("adminConsole.text.kfa717419c2", { defaultValue: "Delete unit" }),
      icon: <Trash2Icon />,
      variant: "destructive" as const,
      separatorBefore: true,
      onSelect: () => props.onDelete(node),
    },
  ]
}

function TreeNodeLabel({ node }: Readonly<{ node: OrganizationTreeNodeResponse }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  let managerText: string | null = null
  if (node.managerTitle) {
    const codeSuffix = node.managerCode ? ` (${node.managerCode})` : ""
    managerText = `Manager: ${node.managerTitle}${codeSuffix}`
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-xs text-muted-foreground">{node.code}</span>
        <span className="truncate text-sm font-medium">{node.name}</span>
        <Badge variant="outline" className="text-[11px]">
          {node.typeName}
        </Badge>
        {!node.isActive && <OrgStatusBadge active={false} />}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="truncate">{node.intlName}</span>
        <span>·</span>
        {managerText ? (
          <span className="truncate">{managerText}</span>
        ) : (
          <span className="text-amber-600 dark:text-amber-400">
            {_adminOrgT("organization.text.k9ec495107e", { defaultValue: "Vacant manager" })}
          </span>
        )}
      </div>
    </div>
  )
}

function TreeNodeRow({
  node,
  level,
  ...rowProps
}: Readonly<
  TreeNodeRowCallbacks & {
    node: OrganizationTreeNodeResponse
    level: number
  }
>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const hasChildren = node.children.length > 0
  const isExpanded = rowProps.expandedIds.has(node.refId)

  return (
    <div className="flex flex-col">
      <div
        style={{ paddingLeft: `${Math.min(level, 6) * 20 + 12}px` }}
        className="flex items-center justify-between gap-2 border-b py-2.5 pr-3 transition-colors hover:bg-muted/40 md:pr-6"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {hasChildren ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={
                isExpanded
                  ? _adminOrgT("organization.text.k9cf188d3a6", { defaultValue: "Collapse" })
                  : _adminOrgT("organization.text.k9869e506c3", { defaultValue: "Expand" })
              }
              onClick={(e) => {
                e.stopPropagation()
                rowProps.onToggleExpand(node.refId)
              }}
            >
              {isExpanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
            </Button>
          ) : (
            <span className="inline-block w-6 shrink-0" />
          )}
          <button
            type="button"
            onClick={() => rowProps.onInspect(node.refId)}
            className="flex min-w-0 flex-1 text-left"
          >
            <TreeNodeLabel node={node} />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {hasChildren && (
            <Badge variant="secondary" className="hidden text-[11px] sm:inline-flex">
              {node.children.length}
            </Badge>
          )}
          <OrgRowActions
            title={node.name}
            subtitle={`${node.code} · ${node.typeName}`}
            items={buildTreeNodeActions(node, rowProps, _adminOrgT)}
          />
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="flex flex-col">
          {node.children.map((child) => (
            <TreeNodeRow key={child.refId} node={child} level={level + 1} {...rowProps} />
          ))}
        </div>
      )}
    </div>
  )
}

export function OrgUnitsTreeView({ nodes, ...rowProps }: Readonly<OrgUnitsTreeViewProps>) {
  return (
    <div className="flex flex-col">
      {nodes.map((node) => (
        <TreeNodeRow key={node.refId} node={node} level={0} {...rowProps} />
      ))}
    </div>
  )
}
