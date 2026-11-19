import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Crown,
  GitBranch,
  Link2Off,
  Pencil,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import { OrgChartText } from '@/modules/organization/components/org-chart/org-chart-text';
import { PositionEmployeePlaceholder } from '@/modules/organization/components/org-chart/position-employee-placeholder';
import type { PositionChartNodeData } from '@/modules/organization/types/org-chart.types';

type PositionChartFlowNode = Node<PositionChartNodeData, 'positionNode'>;

export const PositionChartNode = memo(function PositionChartNode({
  data,
  selected,
}: NodeProps<PositionChartFlowNode>) {
  const isLR = data.direction === 'LR';
  const targetPosition = isLR ? Position.Left : Position.Top;
  const sourcePosition = isLR ? Position.Right : Position.Bottom;
  const activeSelection = selected || data.isSelected || data.isTwinSelected;
  const isDimmed = data.isDimmed && !activeSelection;

  if (data.isDottedInstance) {
    const dottedNodeId = `pos:${data.refId}:dotted`;
    return (
      <div
        onMouseEnter={() => data.onHoverNode(dottedNodeId)}
        onMouseLeave={() => data.onHoverNode(null)}
        className={cn(
          'group relative w-[17rem] rounded-xl border-2 border-dashed bg-card/95 text-card-foreground shadow-soft transition-all',
          activeSelection
            ? 'border-primary ring-2 ring-primary/30 shadow-float'
            : data.isHighlighted
              ? 'border-warning ring-2 ring-warning/40 shadow-float'
              : data.isChainHighlighted
                ? 'border-primary/80 ring-1 ring-primary/25 shadow-float'
                : 'border-primary/45 hover:border-primary/80',
          !data.isActive && 'opacity-75',
          isDimmed && 'opacity-35',
        )}
      >
        <Handle
          id="pos-in"
          type="target"
          position={targetPosition}
          isConnectable={false}
          className="!size-2.5 !border-2 !border-card !bg-primary"
        />

        {/* Header Strip */}
        <div className="flex items-center justify-between gap-1.5 rounded-t-[10px] border-b border-dashed border-border/70 bg-primary/5 px-3 py-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <GitBranch className="size-3 shrink-0 text-primary" />
            <OrgChartText
              text={data.code}
              lines={1}
              tooltipThreshold={14}
              className="font-mono text-[11px] font-semibold text-foreground"
            />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Badge
              variant="outline"
              className="border-dashed border-primary/60 bg-primary/8 px-1.5 py-0 text-[9px] text-primary"
            >
              Dotted Line
            </Badge>
            <Badge variant="secondary" className="px-1.5 py-0 text-[9px]">
              Secondary
            </Badge>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-2 px-3 py-2">
          <div className="min-w-0">
            <OrgChartText
              text={data.title}
              lines={2}
              tooltipThreshold={26}
              className="text-sm font-semibold leading-snug text-foreground"
            />
            <OrgChartText
              text={`Home OU: ${data.orgUnitLabel ?? 'Unassigned'} · ${data.jobCode} · ${data.jobGradeCode}`}
              lines={1}
              tooltipThreshold={28}
              className="text-[10px] text-muted-foreground"
            />
          </div>

          <PositionEmployeePlaceholder data={data.employeePlaceholder} variant="compact" />
        </div>

        {/* Footer */}
        <div
          className="nodrag nopan flex items-center justify-between gap-2 rounded-b-[10px] border-t border-dashed border-border/70 bg-muted/20 px-3 py-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {data.twinNodeId ? (
            <button
              type="button"
              onClick={() => data.onJumpToTwin(data.twinNodeId ?? '', data.refId)}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/10"
            >
              <ArrowUpRight className="size-3" />
              <span>Jump to Primary</span>
            </button>
          ) : (
            <span className="text-[10px] text-muted-foreground">Secondary occurrence</span>
          )}

          {data.canUpdatePosition ? (
            <button
              type="button"
              onClick={() => data.onUnlinkDottedLine(data.refId)}
              title="Remove dotted reporting line"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Link2Off className="size-3" />
              <span>Unlink</span>
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const primaryNodeId = `pos:${data.refId}:primary`;

  return (
    <div
      onMouseEnter={() => data.onHoverNode(primaryNodeId)}
      onMouseLeave={() => data.onHoverNode(null)}
      className={cn(
        'group relative w-[18rem] rounded-xl border bg-card text-card-foreground shadow-soft transition-all',
        activeSelection
          ? 'border-primary ring-2 ring-primary/30 shadow-float'
          : data.isHighlighted
            ? 'border-warning ring-2 ring-warning/40 shadow-float'
            : data.isChainHighlighted
              ? 'border-primary/75 ring-1 ring-primary/25 shadow-float'
              : 'border-border/90 hover:border-primary/55',
        !data.isActive && 'opacity-75',
        isDimmed && 'opacity-35',
      )}
    >
      <Handle
        id="pos-in"
        type="target"
        position={targetPosition}
        isConnectable={data.canConnect}
        title="Target: drop from manager position handle to set reporting line"
        className="!size-2.5 !border-2 !border-card !bg-muted-foreground transition-colors group-hover:!bg-primary"
      />

      {/* Header Strip */}
      <div className="flex items-center justify-between gap-1.5 rounded-t-xl border-b border-border/70 bg-muted/30 px-3 py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <UserCheck className="size-3.5 shrink-0 text-primary" />
          <OrgChartText
            text={data.code}
            lines={1}
            tooltipThreshold={14}
            className="font-mono text-[11px] font-semibold text-foreground"
          />
          <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[9px]">
            Primary
          </Badge>
          {data.isLeadership ? (
            <span title="Leadership position" className="inline-flex shrink-0 text-warning">
              <Crown className="size-3" />
            </span>
          ) : null}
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
          {data.canCreatePosition ? (
            <button
              type="button"
              title="Add direct report position"
              aria-label={`Add direct report under ${data.code}`}
              onClick={() =>
                data.onCreateDirectReport(data.refId, data.orgUnitRefId, data.legalEntityRefId)
              }
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <UserPlus className="size-3.5" />
            </button>
          ) : null}
          {data.canUpdatePosition ? (
            <>
              <button
                type="button"
                title="Move reporting line / OU"
                aria-label={`Move reporting line for ${data.code}`}
                onClick={() => data.onMoveReporting(data.refId)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <GitBranch className="size-3.5" />
              </button>
              <button
                type="button"
                title="Edit position"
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

      {/* Body */}
      <div className="space-y-2 px-3 py-2">
        <div className="min-w-0">
          <OrgChartText
            text={data.title}
            lines={2}
            tooltipThreshold={26}
            className="text-sm font-semibold leading-snug text-foreground"
          />
          <OrgChartText
            text={`${data.jobCode} · ${data.jobGradeCode}${
              data.intlTitle && data.intlTitle !== data.title ? ` · ${data.intlTitle}` : ''
            }`}
            lines={1}
            tooltipThreshold={28}
            className="text-[10px] text-muted-foreground"
          />
        </div>

        {/* Cross-OU Primary Manager Pill */}
        {data.crossOuManager ? (
          <div className="nodrag nopan min-w-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() =>
                data.crossOuManager?.managerNodeId
                  ? data.onJumpToNode(data.crossOuManager.managerNodeId, data.crossOuManager.refId)
                  : data.onInspect(data.crossOuManager!.refId)
              }
              className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-primary/8"
            >
              <ArrowUpRight className="size-2.5 shrink-0 text-primary" />
              <OrgChartText
                text={`Reports to: ${data.crossOuManager.code} · ${
                  data.crossOuManager.orgUnitLabel ?? data.crossOuManager.title
                }`}
                tooltipLabel={`Cross-OU Manager: ${data.crossOuManager.code} · ${data.crossOuManager.title}${
                  data.crossOuManager.orgUnitLabel ? ` (${data.crossOuManager.orgUnitLabel})` : ''
                }`}
                lines={1}
                tooltipThreshold={10}
              />
            </button>
          </div>
        ) : null}

        {/* Dotted Line Chip */}
        {data.dottedLineTarget ? (
          <div className="nodrag nopan min-w-0" onClick={(e) => e.stopPropagation()}>
            {data.dottedLineTarget.isInChart && data.twinNodeId ? (
              <button
                type="button"
                onClick={() => data.onJumpToTwin(data.twinNodeId ?? '', data.refId)}
                className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md border border-dashed border-primary/50 bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/12"
              >
                <GitBranch className="size-2.5 shrink-0" />
                <OrgChartText
                  text={`Dotted → ${data.dottedLineTarget.code} · ${data.dottedLineTarget.title}`}
                  lines={1}
                  tooltipThreshold={16}
                />
                <ArrowUpRight className="size-2.5 shrink-0" />
              </button>
            ) : (
              <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md border border-dashed border-border bg-muted/35 px-2 py-0.5 text-[10px] text-muted-foreground">
                <GitBranch className="size-2.5 shrink-0" />
                <OrgChartText
                  text={`Dotted → ${data.dottedLineTarget.code} (${
                    data.dottedLineTarget.reason === 'external' ? 'external LE' : 'hidden'
                  })`}
                  lines={1}
                  tooltipThreshold={16}
                />
              </span>
            )}
          </div>
        ) : null}

        <PositionEmployeePlaceholder data={data.employeePlaceholder} variant="compact" />
      </div>

      {/* Footer Collapse Toggle */}
      {data.hasVisibleSubordinates ? (
        <div
          className="nodrag nopan flex items-center justify-between rounded-b-xl border-t border-border/60 bg-muted/20 px-3 py-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => data.onToggleSubordinatesCollapse(data.refId)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {data.isSubordinatesCollapsed ? (
              <ChevronRight className="size-3" />
            ) : (
              <ChevronDown className="size-3" />
            )}
            <span>
              {data.isSubordinatesCollapsed
                ? `Show ${data.hiddenSubordinatesCount} report${data.hiddenSubordinatesCount === 1 ? '' : 's'}`
                : 'Hide direct reports'}
            </span>
          </button>
        </div>
      ) : null}

      {/* Direct Reporting Source Handle */}
      <Handle
        id="pos-direct-out"
        type="source"
        position={sourcePosition}
        isConnectable={data.canConnect}
        title="Primary reporting: drag to a position to set direct report"
        className="!size-2.5 !border-2 !border-card !bg-primary transition-transform group-hover:scale-110"
      />

      {/* Dotted-Line Reporting Source Handle */}
      <Handle
        id="pos-dotted-out"
        type="source"
        position={sourcePosition}
        isConnectable={data.canConnect}
        style={isLR ? { top: '76%' } : { left: '78%' }}
        title={
          data.canConnect
            ? 'Dotted reporting: drag to a position to assign dotted-line manager'
            : 'Dotted reporting anchor'
        }
        className={cn(
          '!size-2.5 !border-2 !border-dashed !border-primary !bg-card transition-transform',
          data.canConnect && 'group-hover:scale-110',
        )}
      />
    </div>
  );
});
