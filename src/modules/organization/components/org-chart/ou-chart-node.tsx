import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  Crown,
  FolderPlus,
  Landmark,
  Move,
  Network,
  Pencil,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import { cn } from '@/core/utils/cn';
import type { OuChartNodeData } from '@/modules/organization/types/org-chart.types';

type OuChartFlowNode = Node<OuChartNodeData, 'ouBlock'>;

export const OuChartNode = memo(function OuChartNode({
  data,
  selected,
}: NodeProps<OuChartFlowNode>) {
  const isLR = data.direction === 'LR';
  const targetPosition = isLR ? Position.Left : Position.Top;
  const sourcePosition = isLR ? Position.Right : Position.Bottom;
  const activeSelection = selected || data.isSelected;
  const remainingPositions = Math.max(
    0,
    data.containedPositionsCount - data.containedPositionPreviews.length,
  );
  const showFooter =
    (data.containedPositionsCount > 0 && data.showPositions) || data.childOuCount > 0;

  return (
    <div
      className={cn(
        'group relative w-[22.5rem] rounded-xl border bg-card text-card-foreground shadow-soft transition-all',
        activeSelection
          ? 'border-primary ring-2 ring-primary/30 shadow-float'
          : data.isHighlighted
            ? 'border-warning ring-2 ring-warning/40 shadow-float'
            : 'border-border/90 hover:border-primary/55',
        !data.isActive && 'opacity-75',
      )}
    >
      <Handle
        id="ou-parent"
        type="target"
        position={targetPosition}
        isConnectable={data.canConnect}
        title="Target: drop from parent OU to re-parent this unit"
        className="!size-2.5 !border-2 !border-card !bg-muted-foreground transition-colors group-hover:!bg-primary"
      />

      {/* Header Strip */}
      <div className="flex items-center justify-between gap-2 rounded-t-xl border-b border-border/70 bg-muted/35 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="grid size-5 shrink-0 place-items-center rounded-md bg-primary/12 text-primary">
            <Network className="size-3" />
          </span>
          <span className="truncate font-mono text-[11px] font-semibold text-foreground">
            {data.code}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="nodrag nopan inline-flex shrink-0 cursor-help">
                <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                  {data.typeCode} · L{data.typeLevel}
                </Badge>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="space-y-0.5 text-xs">
                <p className="font-medium">{data.typeName}</p>
                <p className="text-[11px] opacity-80">
                  Type level {data.typeLevel} · Hierarchy depth {data.depth}
                </p>
              </div>
            </TooltipContent>
          </Tooltip>
          {!data.isActive ? (
            <Badge variant="destructive" className="px-1.5 py-0 text-[9px]">
              Inactive
            </Badge>
          ) : null}
        </div>

        <div
          className="nodrag nopan flex shrink-0 items-center gap-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          {data.canCreateOu ? (
            <button
              type="button"
              title="Add child organization unit"
              aria-label={`Add child unit under ${data.code}`}
              onClick={() => data.onCreateChildOu(data.refId, data.legalEntityRefId)}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <FolderPlus className="size-3.5" />
            </button>
          ) : null}
          {data.canCreatePosition ? (
            <button
              type="button"
              title="Create position in this OU"
              aria-label={`Create position in ${data.code}`}
              onClick={() => data.onCreatePosition(data.refId, data.legalEntityRefId)}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <UserPlus className="size-3.5" />
            </button>
          ) : null}
          {data.canUpdateOu ? (
            <>
              <button
                type="button"
                title="Move OU parent"
                aria-label={`Move ${data.code}`}
                onClick={() => data.onMove(data.refId)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <Move className="size-3.5" />
              </button>
              <button
                type="button"
                title="Edit OU"
                aria-label={`Edit ${data.code}`}
                onClick={() => data.onEdit(data.refId)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <Pencil className="size-3.5" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-2 px-3 py-2.5">
        <div>
          <div className="truncate text-sm font-semibold leading-snug text-foreground" title={data.name}>
            {data.name}
          </div>
          <div
            className="truncate text-[11px] leading-snug text-muted-foreground"
            title={data.intlName}
          >
            {data.intlName}
          </div>
        </div>

        {/* Manager Row */}
        <div className="flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/25 px-2 py-1 text-[11px]">
          <UserCheck
            className={cn(
              'size-3.5 shrink-0',
              data.managerRefId ? 'text-primary' : 'text-warning',
            )}
          />
          <span className="shrink-0 text-muted-foreground">Mgr:</span>
          {data.managerRefId ? (
            <span className="truncate font-medium text-foreground">
              <span className="font-mono">{data.managerCode}</span> · {data.managerTitle}
            </span>
          ) : (
            <span className="font-medium text-warning">Vacant</span>
          )}
        </div>

        {/* Extra Metadata Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          {data.costCenterLabel ? (
            <span
              className="inline-flex max-w-[11rem] items-center gap-1 truncate rounded-md border border-border/70 bg-background px-1.5 py-0.5 text-muted-foreground"
              title={`Cost center: ${data.costCenterLabel}`}
            >
              <Landmark className="size-2.5 shrink-0 text-primary" />
              <span className="truncate">{data.costCenterLabel}</span>
            </span>
          ) : null}
          <span className="inline-flex items-center rounded-md border border-border/70 bg-background px-1.5 py-0.5 text-muted-foreground tabular">
            {data.filledHeadcount !== null
              ? `${data.filledHeadcount}/${data.totalHeadcount} filled`
              : `HC ${data.totalHeadcount}`}
          </span>
          <span className="inline-flex items-center rounded-md border border-border/70 bg-background px-1.5 py-0.5 text-muted-foreground tabular">
            {data.childOuCount} sub-OU
          </span>
        </div>

        {/* Contained Positions Preview */}
        {data.containedPositionsCount > 0 ? (
          <div className="nodrag nopan space-y-1" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Contained Positions ({data.containedPositionsCount})</span>
              {remainingPositions > 0 ? (
                <span className="font-normal normal-case">+{remainingPositions} more</span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1">
              {data.containedPositionPreviews.map((pos) => (
                <button
                  key={pos.refId}
                  type="button"
                  onClick={() => data.onInspectPosition(pos.refId)}
                  title={`${pos.code} · ${pos.title} (HC ${pos.headcount})`}
                  className="inline-flex max-w-[9.5rem] items-center gap-1 rounded-md border border-border/80 bg-background px-1.5 py-0.5 text-[10px] text-foreground transition-colors hover:border-primary/60 hover:bg-primary/5"
                >
                  {pos.isLeadership ? (
                    <Crown className="size-2.5 shrink-0 text-warning" />
                  ) : null}
                  <span className="truncate font-mono font-medium">{pos.code}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-border/70 px-2 py-1 text-[10px] text-muted-foreground">
            No positions assigned to this OU
          </div>
        )}
      </div>

      {/* Footer Tree Controls */}
      {showFooter ? (
        <div
          className="nodrag nopan flex items-center justify-between gap-2 rounded-b-xl border-t border-border/60 bg-muted/20 px-3 py-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {data.containedPositionsCount > 0 && data.showPositions ? (
            <button
              type="button"
              onClick={() => data.onTogglePositionsCollapse(data.refId)}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {data.isPositionsCollapsed ? (
                <ChevronRight className="size-3" />
              ) : (
                <ChevronDown className="size-3" />
              )}
              <span>
                {data.isPositionsCollapsed ? 'Show' : 'Hide'} positions ({data.containedPositionsCount})
              </span>
            </button>
          ) : (
            <span />
          )}

          {data.childOuCount > 0 ? (
            <button
              type="button"
              onClick={() => data.onToggleOuCollapse(data.refId)}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {data.isOuCollapsed ? (
                <ChevronRight className="size-3" />
              ) : (
                <ChevronDown className="size-3" />
              )}
              <span>
                {data.isOuCollapsed ? 'Expand' : 'Collapse'} sub-OUs ({data.childOuCount})
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      <Handle
        id="ou-children"
        type="source"
        position={sourcePosition}
        isConnectable={data.canConnect}
        title="Source: drag to a child OU to re-parent it"
        className="!size-2.5 !border-2 !border-card !bg-primary transition-transform group-hover:scale-110"
      />
    </div>
  );
});
