import {
  ArrowDownUp,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  GitBranch,
  HelpCircle,
  Maximize2,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/components/ui/popover';
import { Select } from '@/core/components/ui/select';
import { cn } from '@/core/utils/cn';
import type { OrgChartDirection } from '@/modules/organization/types/org-chart.types';

interface OrgChartToolbarProps {
  legalEntities: readonly LegalEntitySummaryResponse[];
  activeLegalEntityId: string;
  onSelectLegalEntity: (refId: string) => void;
  focusOuOptions: readonly OrganizationUnitSummaryResponse[];
  focusOuRefId: string;
  onSelectFocusOu: (refId: string) => void;
  keyword: string;
  onKeywordChange: (value: string) => void;
  matchCount: number;
  activeMatchIndex: number;
  onNextMatch: () => void;
  showPositions: boolean;
  onToggleShowPositions: () => void;
  showDottedLines: boolean;
  onToggleShowDottedLines: () => void;
  showInactive: boolean;
  onToggleShowInactive: () => void;
  direction: OrgChartDirection;
  onChangeDirection: (direction: OrgChartDirection) => void;
  onExpandAll: () => void;
  onCollapseAllPositions: () => void;
  onFitView: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  unassignedPositionsCount: number;
  onOpenPositionsDirectory: () => void;
  canConnect: boolean;
}

export function OrgChartToolbar({
  legalEntities,
  activeLegalEntityId,
  onSelectLegalEntity,
  focusOuOptions,
  focusOuRefId,
  onSelectFocusOu,
  keyword,
  onKeywordChange,
  matchCount,
  activeMatchIndex,
  onNextMatch,
  showPositions,
  onToggleShowPositions,
  showDottedLines,
  onToggleShowDottedLines,
  showInactive,
  onToggleShowInactive,
  direction,
  onChangeDirection,
  onExpandAll,
  onCollapseAllPositions,
  onFitView,
  onRefresh,
  isRefreshing,
  unassignedPositionsCount,
  onOpenPositionsDirectory,
  canConnect,
}: OrgChartToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 border-b border-border/70 bg-muted/20 px-3 py-2.5 sm:px-4">
      {/* Row 1: Scoping & Search */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <div className="w-full lg:w-52">
            <Select
              aria-label="Legal Entity"
              value={activeLegalEntityId}
              onChange={(e) => onSelectLegalEntity(e.target.value)}
              className="h-8 text-xs"
            >
              {legalEntities.length === 0 ? (
                <option value="">No legal entities</option>
              ) : null}
              {legalEntities.map((le) => (
                <option key={le.refId} value={le.refId}>
                  {le.code} · {le.legalName}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-full lg:w-52">
            <Select
              aria-label="Focus Organization Unit"
              value={focusOuRefId}
              onChange={(e) => onSelectFocusOu(e.target.value)}
              className="h-8 text-xs"
            >
              <option value="">All Organization Units</option>
              {focusOuOptions.map((ou) => (
                <option key={ou.refId} value={ou.refId}>
                  {ou.code} · {ou.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="relative flex items-center sm:col-span-2 lg:w-64">
            <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
            <Input
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="Search OU, position, code…"
              className="h-8 pl-8 pr-20 text-xs"
            />
            {keyword.trim() ? (
              <div className="absolute right-1.5 flex items-center gap-1">
                <span className="text-[10px] font-medium text-muted-foreground tabular">
                  {matchCount > 0 ? `${activeMatchIndex + 1}/${matchCount}` : '0'}
                </span>
                {matchCount > 0 ? (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="size-6"
                    onClick={onNextMatch}
                    title="Jump to next match"
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {unassignedPositionsCount > 0 ? (
            <button
              type="button"
              onClick={onOpenPositionsDirectory}
              className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-[11px] font-medium text-warning transition-colors hover:bg-warning/15"
            >
              <span>{unassignedPositionsCount} unassigned position(s)</span>
            </button>
          ) : null}

          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="h-8 text-xs">
                <HelpCircle className="size-3.5" />
                <span>Legend</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 space-y-2.5 text-xs">
              <div className="font-semibold text-foreground">Organization Chart Legend</div>
              <div className="space-y-2 text-[11px] text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <span>OU Parent → Child OU</span>
                  <span className="h-0.5 w-10 bg-foreground/35" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>OU → Top-level Position</span>
                  <span className="h-0.5 w-10 bg-muted-foreground/55" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Primary Reporting Line</span>
                  <span className="h-0.5 w-10 bg-primary" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Dotted-Line Secondary Twin</span>
                  <span className="w-10 border-t-2 border-dashed border-primary" />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-2">
                <Badge variant="default" className="text-[9px]">
                  Primary
                </Badge>
                <span className="text-[11px] text-muted-foreground">Owns direct reports</span>
                <Badge variant="secondary" className="text-[9px]">
                  Secondary
                </Badge>
                <span className="text-[11px] text-muted-foreground">Dotted twin node</span>
              </div>
              {canConnect ? (
                <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Tip:</strong> Drag from a parent OU or manager
                  position&apos;s solid/dashed bottom handle onto a target node&apos;s top handle to
                  move hierarchy or reporting lines.
                </p>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Row 2: View & Layout Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={showPositions ? 'secondary' : 'outline'}
            onClick={onToggleShowPositions}
            className="h-7 text-xs"
          >
            <Users className="size-3.5" />
            <span>Positions</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={showDottedLines ? 'secondary' : 'outline'}
            disabled={!showPositions}
            onClick={onToggleShowDottedLines}
            className="h-7 text-xs"
          >
            <GitBranch className="size-3.5" />
            <span>Dotted Lines</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={showInactive ? 'secondary' : 'outline'}
            onClick={onToggleShowInactive}
            className="h-7 text-xs"
          >
            {showInactive ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            <span>Inactive</span>
          </Button>

          <div className="inline-flex h-7 items-center rounded-md border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => onChangeDirection('TB')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors',
                direction === 'TB'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              title="Top to Bottom layout"
            >
              <ArrowDownUp className="size-3" />
              <span>TB</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeDirection('LR')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors',
                direction === 'LR'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              title="Left to Right layout"
            >
              <ArrowDownUp className="size-3 rotate-90" />
              <span>LR</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onExpandAll}
            className="h-7 text-xs"
          >
            Expand All
          </Button>
          {showPositions ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onCollapseAllPositions}
              className="h-7 text-xs"
            >
              <Crosshair className="size-3.5" />
              <span>OUs Only</span>
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onFitView}
            className="h-7 text-xs"
          >
            <Maximize2 className="size-3.5" />
            <span>Fit</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-7 text-xs"
          >
            <RefreshCw className={cn('size-3.5', isRefreshing && 'animate-spin')} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
