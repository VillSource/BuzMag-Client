import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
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
import { OrgChartText } from '@/modules/organization/components/org-chart/org-chart-text';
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
  const isDimmed = data.isDimmed && !activeSelection;
  const remainingPositions = Math.max(
    0,
    data.containedPositionsCount - data.containedPositionPreviews.length,
  );
  const showFooter =
    (data.containedPositionsCount > 0 && data.showPositions) || data.childOuCount > 0;
  const nodeId = `ou:${data.refId}`;

  return (
    <div
      onMouseEnter={() => data.onHoverNode(nodeId)}
      onMouseLeave={() => data.onHoverNode(null)}
      className={cn(
        'group relative flex h-full w-full flex-col rounded-xl border text-card-foreground shadow-soft transition-all',
        data.isContainerExpanded ? 'bg-muted/20' : 'bg-card',
        activeSelection
          ? 'border-primary ring-2 ring-primary/30 shadow-float'
          : data.isHighlighted
            ? 'border-warning ring-2 ring-warning/40 shadow-float'
            : data.isChainHighlighted
              ? 'border-primary/70 ring-1 ring-primary/25 shadow-float'
              : 'border-border/90 hover:border-primary/55',
        !data.isActive && 'opacity-75',
        isDimmed && 'opacity-35',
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

      {/* Header + Summary Band */}
      <div
        onDoubleClick={(e) => {
          e.stopPropagation();
          data.onFocusOu(data.refId);
        }}
        className={cn(
          'rounded-t-xl',
          data.isContainerExpanded && 'border-b border-border/75 bg-card',
        )}
      >
        {/* Top Action Strip */}
        <div className="flex items-center justify-between gap-2 rounded-t-xl border-b border-border/70 bg-muted/35 px-3 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-md bg-primary/12 text-primary">
              <Network className="size-3" />
            </span>
            <OrgChartText
              text={data.code}
              lines={1}
              tooltipThreshold={14}
              className="font-mono text-[11px] font-semibold text-foreground"
            />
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
              <Badge variant="destructive" className="shrink-0 px-1.5 py-0 text-[9px]">
                Inactive
              </Badge>
            ) : null}
          </div>

          <div
            className="nodrag nopan flex shrink-0 items-center gap-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              title="Focus on this Organization Unit"
              aria-label={`Focus on ${data.code}`}
              onClick={() => data.onFocusOu(data.refId)}
              className={cn(
                'rounded p-1 transition-colors hover:bg-primary/10 hover:text-primary',
                data.isFocusedRoot ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <Crosshair className="size-3.5" />
            </button>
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

        {/* Title, Manager & Metadata */}
        <div className="space-y-2 px-3 py-2.5">
          <div className="min-w-0">
            <OrgChartText
              text={data.name}
              lines={2}
              tooltipThreshold={30}
              className="text-sm font-semibold leading-snug text-foreground"
            />
            {data.intlName && data.intlName !== data.name ? (
              <OrgChartText
                text={data.intlName}
                lines={1}
                tooltipThreshold={28}
                className="text-[11px] leading-snug text-muted-foreground"
              />
            ) : null}
          </div>

          {/* Manager Row */}
          <div className="flex min-w-0 items-center gap-1.5 rounded-md border border-border/70 bg-muted/25 px-2 py-1 text-[11px]">
            <UserCheck
              className={cn(
                'size-3.5 shrink-0',
                data.managerRefId ? 'text-primary' : 'text-warning',
              )}
            />
            <span className="shrink-0 text-muted-foreground">Mgr:</span>
            {data.managerRefId ? (
              <OrgChartText
                text={`${data.managerCode ?? ''} · ${data.managerTitle ?? ''}`}
                lines={1}
                tooltipThreshold={24}
                className="flex-1 font-medium text-foreground"
              />
            ) : (
              <span className="font-medium text-warning">Vacant</span>
            )}
          </div>

          {/* Extra Metadata Chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            {data.costCenterLabel ? (
              <span className="inline-flex max-w-[12rem] min-w-0 items-center gap-1 rounded-md border border-border/70 bg-background px-1.5 py-0.5 text-muted-foreground">
                <Landmark className="size-2.5 shrink-0 text-primary" />
                <OrgChartText
                  text={data.costCenterLabel}
                  tooltipLabel={`Cost center: ${data.costCenterLabel}`}
                  lines={1}
                  tooltipThreshold={16}
                />
              </span>
            ) : null}
            <span className="inline-flex shrink-0 items-center rounded-md border border-border/70 bg-background px-1.5 py-0.5 text-muted-foreground tabular">
              {data.filledHeadcount !== null
                ? `${data.filledHeadcount}/${data.totalHeadcount} filled`
                : `HC ${data.totalHeadcount}`}
            </span>
            <span className="inline-flex shrink-0 items-center rounded-md border border-border/70 bg-background px-1.5 py-0.5 text-muted-foreground tabular">
              {data.childOuCount} sub-OU
            </span>
            {data.isContainerExpanded ? (
              <span className="inline-flex shrink-0 items-center rounded-md border border-primary/35 bg-primary/8 px-1.5 py-0.5 font-medium text-primary tabular">
                {data.internalPositionCount} inside
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Spatial Container Body OR Compact Preview Chips */}
      {data.isContainerExpanded ? (
        <div className="flex-1" />
      ) : (
        <div className="px-3 pb-2.5">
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
                  <Tooltip key={pos.refId} delayDuration={300}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => data.onInspectPosition(pos.refId)}
                        className="inline-flex max-w-[9.5rem] min-w-0 items-center gap-1 rounded-md border border-border/80 bg-background px-1.5 py-0.5 text-[10px] text-foreground transition-colors hover:border-primary/60 hover:bg-primary/5"
                      >
                        {pos.isLeadership ? (
                          <Crown className="size-2.5 shrink-0 text-warning" />
                        ) : null}
                        <span className="truncate font-mono font-medium">{pos.code}</span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs break-words [overflow-wrap:anywhere]">
                      {pos.code} · {pos.title} (HC {pos.headcount})
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border/70 px-2 py-1 text-[10px] text-muted-foreground">
              No positions assigned to this OU
            </div>
          )}
        </div>
      )}

      {/* Footer Tree Controls */}
      {showFooter ? (
        <div
          className={cn(
            'nodrag nopan mt-auto flex items-center justify-between gap-2 rounded-b-xl border-t border-border/60 px-3 py-1.5',
            data.isContainerExpanded ? 'bg-card/90' : 'bg-muted/20',
          )}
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
