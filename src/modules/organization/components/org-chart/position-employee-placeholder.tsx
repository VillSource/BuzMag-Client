import { Clock, User, Users } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import { OrgChartText, SAFE_BREAK_CLASS } from '@/modules/organization/components/org-chart/org-chart-text';
import type { EmployeeAssignmentPlaceholderData } from '@/modules/organization/types/org-chart.types';

interface PositionEmployeePlaceholderProps {
  data: EmployeeAssignmentPlaceholderData;
  variant?: 'compact' | 'detailed';
  className?: string;
}

/**
 * Displays assigned employee slots with live headcount/vacancy metrics where available,
 * and a clear API-ready placeholder until the HR Employee Assignment endpoint launches.
 */
export function PositionEmployeePlaceholder({
  data,
  variant = 'compact',
  className,
}: PositionEmployeePlaceholderProps) {
  const { headcount, filledCount, vacancyCount, isVacant, assignedEmployees } = data;
  const isPool = headcount > 1;
  const hasAssignments = assignedEmployees.length > 0;

  if (variant === 'compact') {
    return (
      <div
        className={cn(
          'flex items-center justify-between gap-2 rounded-lg border border-dashed border-border/85 bg-muted/35 px-2.5 py-1.5',
          className,
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/45 bg-background text-muted-foreground">
            {isPool ? <Users className="size-3" /> : <User className="size-3" />}
          </span>
          <div className="min-w-0">
            <OrgChartText
              text={
                hasAssignments
                  ? assignedEmployees.map((emp) => emp.fullName).join(', ')
                  : isPool
                    ? `Employee pool (${headcount} seats)`
                    : 'Assigned Employee'
              }
              lines={1}
              tooltipThreshold={22}
              className="text-[11px] font-medium leading-tight text-foreground"
            />
            <div className="flex items-center gap-1 truncate text-[10px] leading-tight text-muted-foreground">
              <Clock className="size-2.5 shrink-0" />
              <span className="truncate">Employee API · Soon</span>
            </div>
          </div>
        </div>

        {filledCount !== null ? (
          <Badge
            variant={isVacant ? 'warning' : 'success'}
            className="shrink-0 px-1.5 py-0 text-[9px] normal-case tracking-normal tabular"
            title={`Filled ${filledCount} of ${headcount} seats`}
          >
            {filledCount}/{headcount}
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="shrink-0 px-1.5 py-0 text-[9px] normal-case tracking-normal tabular"
          >
            HC {headcount}
          </Badge>
        )}
      </div>
    );
  }

  const visibleSeatCount = Math.min(headcount, 4);
  const remainingSeats = Math.max(0, headcount - visibleSeatCount);

  return (
    <div className={cn('space-y-2.5 rounded-xl border border-dashed border-border bg-muted/20 p-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Users className="size-3.5 text-primary" />
          <h4 className="text-xs font-semibold text-foreground">Assigned Employees</h4>
        </div>
        <Badge variant="outline" className="text-[10px] normal-case tracking-normal">
          API Coming Soon
        </Badge>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border/70 bg-card px-2.5 py-1.5">
          <div className="text-[10px] text-muted-foreground">Headcount</div>
          <div className="text-sm font-semibold text-foreground tabular">{headcount}</div>
        </div>
        <div className="rounded-lg border border-border/70 bg-card px-2.5 py-1.5">
          <div className="text-[10px] text-muted-foreground">Filled</div>
          <div className="text-sm font-semibold text-foreground tabular">
            {filledCount !== null ? filledCount : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-border/70 bg-card px-2.5 py-1.5">
          <div className="text-[10px] text-muted-foreground">Vacant</div>
          <div
            className={cn(
              'text-sm font-semibold tabular',
              vacancyCount && vacancyCount > 0 ? 'text-warning' : 'text-foreground',
            )}
          >
            {vacancyCount !== null ? vacancyCount : '—'}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        {hasAssignments
          ? assignedEmployees.map((emp) => (
              <div
                key={emp.employeeRefId}
                className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2 text-xs"
              >
                <span className={cn('font-medium text-foreground', SAFE_BREAK_CLASS)}>
                  {emp.fullName}
                </span>
                {emp.employeeCode ? (
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {emp.employeeCode}
                  </span>
                ) : null}
              </div>
            ))
          : Array.from({ length: visibleSeatCount }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border/80 bg-card/75 px-2.5 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/45 bg-muted/40 text-muted-foreground">
                    <User className="size-3" />
                  </span>
                  <div>
                    <div className="text-xs font-medium text-foreground">
                      Seat #{index + 1} {isPool ? '(Pool)' : '(Incumbent)'}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Placeholder · Awaiting Employee Assignment API
                    </div>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px] normal-case">
                  Pending API
                </Badge>
              </div>
            ))}
        {remainingSeats > 0 ? (
          <div className="text-center text-[11px] text-muted-foreground">
            +{remainingSeats} additional seat{remainingSeats > 1 ? 's' : ''} in this pool
          </div>
        ) : null}
      </div>
    </div>
  );
}
