import type { RefObject } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Crosshair,
  FolderMinus,
  FolderPlus,
  HelpCircle,
  Layers,
  Link2,
  Maximize2,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/components/ui/dropdown-menu';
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
  searchInputRef?: RefObject<HTMLInputElement | null>;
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
  onExpandOneLevel: () => void;
  onCollapseAllOus: () => void;
  onCollapseAllPositions: () => void;
  onFitView: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  unassignedPositionsCount: number;
  onOpenPositionsDirectory: () => void;
  canConnect: boolean;
  allowCreateOu: boolean;
  allowCreatePosition: boolean;
  isImpersonating: boolean;
  onCreateOu: () => void;
  onCreatePosition: () => void;
  onCopyDeepLink: () => void;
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
  searchInputRef,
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
  onExpandOneLevel,
  onCollapseAllOus,
  onCollapseAllPositions,
  onFitView,
  onRefresh,
  isRefreshing,
  unassignedPositionsCount,
  onOpenPositionsDirectory,
  canConnect,
  allowCreateOu,
  allowCreatePosition,
  isImpersonating,
  onCreateOu,
  onCreatePosition,
  onCopyDeepLink,
}: OrgChartToolbarProps) {
  const canShowCreate = allowCreateOu || allowCreatePosition;

  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-border/70 bg-card/80 px-3 py-2 sm:px-4 xl:flex-row xl:items-center xl:justify-between">
      {/* Left Cluster: Scoping & Search */}
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
        <div className="w-full min-w-0 lg:w-44 xl:w-48">
          <Select
            aria-label="Legal Entity"
            value={activeLegalEntityId}
            onChange={(e) => onSelectLegalEntity(e.target.value)}
            className="h-8 w-full truncate text-xs"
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

        <div className="w-full min-w-0 lg:w-44 xl:w-48">
          <Select
            aria-label="Focus Organization Unit"
            value={focusOuRefId}
            onChange={(e) => onSelectFocusOu(e.target.value)}
            className="h-8 w-full truncate text-xs"
          >
            <option value="">All Organization Units</option>
            {focusOuOptions.map((ou) => (
              <option key={ou.refId} value={ou.refId}>
                {ou.code} · {ou.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="relative flex min-w-0 items-center sm:col-span-2 lg:w-52 xl:w-56">
          <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
          <Input
            ref={searchInputRef}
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
          ) : (
            <kbd className="pointer-events-none absolute right-2 hidden rounded border border-border bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
              /
            </kbd>
          )}
        </div>

        {unassignedPositionsCount > 0 ? (
          <button
            type="button"
            onClick={onOpenPositionsDirectory}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-warning/40 bg-warning/10 px-2.5 text-[11px] font-medium text-warning transition-colors hover:bg-warning/15 sm:col-span-2 lg:justify-start"
          >
            <span>{unassignedPositionsCount} unassigned</span>
          </button>
        ) : null}
      </div>

      {/* Right Cluster: Grouped Action Dropdowns + Quick Icons + Create */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 xl:justify-end">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Display & Layout Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 px-2.5 text-xs">
                <SlidersHorizontal className="size-3.5" />
                <span>Display</span>
                <Badge variant="secondary" className="px-1 py-0 text-[10px] font-mono">
                  {direction}
                </Badge>
                <ChevronDown className="size-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs">Visibility</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={showPositions}
                onCheckedChange={() => onToggleShowPositions()}
                className="text-xs"
              >
                Show Positions
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={showDottedLines}
                disabled={!showPositions}
                onCheckedChange={() => onToggleShowDottedLines()}
                className="text-xs"
              >
                Show Dotted Lines
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={showInactive}
                onCheckedChange={() => onToggleShowInactive()}
                className="text-xs"
              >
                Show Inactive
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs">Layout Direction</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={direction}
                onValueChange={(val) => onChangeDirection(val as OrgChartDirection)}
              >
                <DropdownMenuRadioItem value="TB" className="text-xs">
                  Top to Bottom (TB)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="LR" className="text-xs">
                  Left to Right (LR)
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Tree Expand / Collapse Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 px-2.5 text-xs">
                <Layers className="size-3.5" />
                <span>Tree</span>
                <ChevronDown className="size-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs">Hierarchy Depth</DropdownMenuLabel>
              <DropdownMenuItem onSelect={onExpandOneLevel} className="text-xs">
                <Layers className="size-3.5" />
                <span>Expand +1 Level</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onExpandAll} className="text-xs">
                <ChevronsUpDown className="size-3.5" />
                <span>Expand All</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onCollapseAllOus} className="text-xs">
                <FolderMinus className="size-3.5" />
                <span>Collapse OUs</span>
              </DropdownMenuItem>
              {showPositions ? (
                <DropdownMenuItem onSelect={onCollapseAllPositions} className="text-xs">
                  <Crosshair className="size-3.5" />
                  <span>OUs Only</span>
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Quick Utility Icon Buttons */}
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              onClick={onFitView}
              className="size-8"
              title="Fit view (F)"
              aria-label="Fit view"
            >
              <Maximize2 className="size-3.5" />
            </Button>

            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="size-8"
              title="Refresh chart"
              aria-label="Refresh chart"
            >
              <RefreshCw className={cn('size-3.5', isRefreshing && 'animate-spin')} />
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  className="size-8"
                  title="Chart legend & shortcuts"
                  aria-label="Chart legend and shortcuts"
                >
                  <HelpCircle className="size-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 space-y-2.5 text-xs">
                <div className="font-semibold text-foreground">Organization Chart Legend</div>
                <div className="space-y-2 text-[11px] text-muted-foreground">
                  <div className="flex items-center justify-between gap-2">
                    <span>OU Container Frame</span>
                    <span className="h-3.5 w-10 rounded border border-border bg-muted/40" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>OU Parent → Child OU</span>
                    <span className="h-0.5 w-10 bg-foreground/35" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Primary Reporting (Inside OU)</span>
                    <span className="h-0.5 w-10 bg-primary" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Cross-OU Reporting (Hover/Select)</span>
                    <span className="w-10 border-t-2 border-dotted border-primary" />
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
                <div className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                  <strong className="text-foreground">Shortcuts:</strong>{' '}
                  <kbd className="rounded border border-border bg-muted px-1 font-mono text-[10px]">/</kbd> Search ·{' '}
                  <kbd className="rounded border border-border bg-muted px-1 font-mono text-[10px]">F</kbd> Fit ·{' '}
                  <kbd className="rounded border border-border bg-muted px-1 font-mono text-[10px]">Esc</kbd> Clear · Double-click OU to Focus
                </div>
                {canConnect ? (
                  <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted-foreground">
                    <strong className="text-foreground">Tip:</strong> Drag from a parent OU or manager
                    position&apos;s solid/dashed handle onto a target node&apos;s top/left handle to
                    move hierarchy or reporting lines.
                  </p>
                ) : null}
              </PopoverContent>
            </Popover>

            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              onClick={onCopyDeepLink}
              className="size-8"
              title="Copy deep link"
              aria-label="Copy deep link"
            >
              <Link2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Grouped Create Action */}
        {canShowCreate ? (
          allowCreateOu && allowCreatePosition ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  disabled={isImpersonating}
                  className="h-8 gap-1 px-2.5 text-xs"
                >
                  <Plus className="size-3.5" />
                  <span>New</span>
                  <ChevronDown className="size-3 opacity-75" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onSelect={onCreateOu} className="text-xs">
                  <FolderPlus className="size-3.5" />
                  <span>New Organization Unit</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onCreatePosition} className="text-xs">
                  <UserPlus className="size-3.5" />
                  <span>New Position</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : allowCreateOu ? (
            <Button
              type="button"
              size="sm"
              disabled={isImpersonating}
              onClick={onCreateOu}
              className="h-8 text-xs"
            >
              <FolderPlus className="size-3.5" />
              <span>New OU</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={isImpersonating}
              onClick={onCreatePosition}
              className="h-8 text-xs"
            >
              <Plus className="size-3.5" />
              <span>New Position</span>
            </Button>
          )
        ) : null}
      </div>
    </div>
  );
}
