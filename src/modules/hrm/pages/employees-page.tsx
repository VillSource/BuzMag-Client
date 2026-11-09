import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { Check, Mail, MapPin, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import {
  EmptyState,
  InfoRow,
  MetricCard,
  PageHeader,
  PageShell,
  Panel,
  ProgressBar,
  StatusPill,
} from '@/core/components/ui/page-kit';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatDate, initials } from '@/core/utils/format';
import type { WorkspaceSearch } from '@/core/utils/nav-model';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  location: string;
  email: string;
  joined: string;
  status: 'Active' | 'On leave' | 'New hire';
  leaveUsed: number;
  leaveTotal: number;
  manager: string;
  color: string;
}

const EMPLOYEES: Employee[] = [
  { id: 'EMP-402', name: 'Sarah Jenkins', role: 'Regional Finance Lead', department: 'Finance', location: 'Bangkok', email: 'sarah.jenkins@buzmag.io', joined: '2021-03-15', status: 'Active', leaveUsed: 6, leaveTotal: 20, manager: 'Alex Morgan', color: 'bg-indigo-500/15 text-indigo-600' },
  { id: 'EMP-410', name: 'Narin Suwan', role: 'Senior Accountant', department: 'Finance', location: 'Bangkok', email: 'narin.suwan@buzmag.io', joined: '2022-07-01', status: 'On leave', leaveUsed: 12, leaveTotal: 20, manager: 'Sarah Jenkins', color: 'bg-emerald-500/15 text-emerald-600' },
  { id: 'EMP-418', name: 'Pimchanok T.', role: 'People Partner', department: 'People', location: 'Bangkok', email: 'pimchanok.t@buzmag.io', joined: '2023-01-09', status: 'Active', leaveUsed: 4, leaveTotal: 20, manager: 'Alex Morgan', color: 'bg-rose-500/15 text-rose-600' },
  { id: 'EMP-421', name: 'Krit Anan', role: 'Inventory Controller', department: 'Operations', location: 'Jakarta', email: 'krit.anan@buzmag.io', joined: '2024-05-20', status: 'Active', leaveUsed: 9, leaveTotal: 20, manager: 'David Chen', color: 'bg-amber-500/15 text-amber-600' },
  { id: 'EMP-430', name: 'Mei Lin', role: 'Procurement Analyst', department: 'Operations', location: 'Singapore', email: 'mei.lin@buzmag.io', joined: '2026-09-01', status: 'New hire', leaveUsed: 0, leaveTotal: 20, manager: 'Alex Morgan', color: 'bg-sky-500/15 text-sky-600' },
  { id: 'EMP-433', name: 'Arjun Patel', role: 'Sales Engineer', department: 'Sales', location: 'Dubai', email: 'arjun.patel@buzmag.io', joined: '2026-10-14', status: 'New hire', leaveUsed: 1, leaveTotal: 20, manager: 'Sarah Jenkins', color: 'bg-violet-500/15 text-violet-600' },
];

interface LeaveRequest {
  id: string;
  employeeId: string;
  name: string;
  type: string;
  range: string;
  days: number;
  status: 'Pending' | 'Approved' | 'Declined';
}

const LEAVE_REQUESTS: LeaveRequest[] = [
  { id: 'LR-88', employeeId: 'EMP-410', name: 'Narin Suwan', type: 'Annual leave', range: '14–18 Nov 2026', days: 5, status: 'Pending' },
  { id: 'LR-89', employeeId: 'EMP-418', name: 'Pimchanok T.', type: 'Personal leave', range: '20–22 Nov 2026', days: 3, status: 'Pending' },
  { id: 'LR-90', employeeId: 'EMP-421', name: 'Krit Anan', type: 'Sick leave', range: '08 Nov 2026', days: 1, status: 'Pending' },
];

type EmployeeTab = 'directory' | 'on-leave' | 'new';

export default function EmployeesPage({ module, menu, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const language = useShellConfigStore((state) => state.language);
  const [leaveState, setLeaveState] = useState<Record<string, LeaveRequest['status']>>({});

  const updateSearch = useCallback(
    (patch: Partial<WorkspaceSearch>, replace = true) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: module.id, menuId: menu.id },
        search: { ...search, ...patch },
        replace,
      });
    },
    [navigate, module.id, menu.id, search],
  );

  const tab = (search.tab ?? 'directory') as EmployeeTab;
  const employees = useMemo(() => {
    if (tab === 'on-leave') return EMPLOYEES.filter((employee) => employee.status === 'On leave');
    if (tab === 'new') return EMPLOYEES.filter((employee) => employee.status === 'New hire');
    return EMPLOYEES;
  }, [tab]);

  const selected = EMPLOYEES.find((employee) => employee.id === search.inspectId) ?? null;
  const onLeave = EMPLOYEES.filter((employee) => employee.status === 'On leave').length;
  const newHires = EMPLOYEES.filter((employee) => employee.status === 'New hire').length;
  const pending = LEAVE_REQUESTS.filter((request) => (leaveState[request.id] ?? request.status) === 'Pending');

  const settle = (request: LeaveRequest, approved: boolean) => {
    setLeaveState((current) => ({ ...current, [request.id]: approved ? 'Approved' : 'Declined' }));
    toast[approved ? 'success' : 'info'](approved ? 'Leave approved' : 'Leave declined', {
      description: request.name + ' · ' + request.range,
    });
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + (search.section ?? 'employees')}
        title={menu.title}
        description="The people directory, leave balances and approval queue — all scoped to the active tenant."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              {EMPLOYEES.length} employees
            </Badge>
            <Badge variant="warning" className="normal-case tracking-normal">
              {pending.length} pending approvals
            </Badge>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => toast.info('Invite link generated')}>
              <Mail />
              Invite
            </Button>
            <Button size="sm" onClick={() => toast.info('Employee onboarding opened')}>
              <UserPlus />
              Add employee
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard label="Headcount" value={String(EMPLOYEES.length)} footnote="across 4 locations" icon="Users" tone="primary" trend={[5, 5, 6, 6, 6, 7, 7, 7]} />
        <MetricCard label="On leave" value={String(onLeave)} footnote="this week" icon="CalendarDays" tone="info" trend={[1, 1, 2, 1, 2, 2, 1, 2]} />
        <MetricCard label="New hires" value={String(newHires)} footnote="last 90 days" icon="Sparkles" tone="success" trend={[0, 0, 1, 1, 1, 2, 2, 2]} />
        <MetricCard label="Leave liability" value="412 hrs" footnote="accrued balance" icon="Clock" tone="warning" trend={[30, 32, 31, 33, 34, 33, 35, 36]} />
      </div>

      <Panel
        title="Team directory"
        description="Click a card to push an employee drill-down onto the history stack."
        bodyClassName="p-4"
        actions={
          <Tabs value={tab} onValueChange={(value) => updateSearch({ tab: value })}>
            <TabsList className="h-8">
              <TabsTrigger value="directory" className="px-2.5 text-[11px]">Directory</TabsTrigger>
              <TabsTrigger value="on-leave" className="px-2.5 text-[11px]">On leave</TabsTrigger>
              <TabsTrigger value="new" className="px-2.5 text-[11px]">New hires</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      >
        {employees.length === 0 ? (
          <EmptyState icon="Users" title="No employees in this view" body="Switch tabs to see the full directory." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {employees.map((employee) => (
              <button
                key={employee.id}
                type="button"
                onClick={() => updateSearch({ inspectId: employee.id }, false)}
                className="group flex items-start gap-3 rounded-xl border border-border/70 bg-card p-3 text-left transition-shadow hover:shadow-soft"
              >
                <span className={'grid size-10 shrink-0 place-items-center rounded-full text-xs font-semibold ' + employee.color}>
                  {initials(employee.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-foreground">{employee.name}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{employee.role}</span>
                    </span>
                    <StatusPill status={employee.status} />
                  </span>
                  <span className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3" />
                      {employee.location}
                    </span>
                    <span>·</span>
                    <span>{employee.department}</span>
                  </span>
                  <span className="mt-2 block">
                    <span className="mb-1 flex items-center justify-between text-[9px] text-muted-foreground">
                      <span>Leave balance</span>
                      <span className="tabular">
                        {employee.leaveTotal - employee.leaveUsed}/{employee.leaveTotal} days
                      </span>
                    </span>
                    <ProgressBar value={((employee.leaveTotal - employee.leaveUsed) / employee.leaveTotal) * 100} className="h-1" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Panel>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Leave approvals"
          description="In-line approvals respect CASL rules — viewers only see the queue."
          actions={<Badge variant="warning" className="normal-case tracking-normal">{pending.length} pending</Badge>}
          bodyClassName="p-0"
        >
          <div className="divide-y divide-border/60">
            {LEAVE_REQUESTS.map((request) => {
              const status = leaveState[request.id] ?? request.status;
              return (
                <div key={request.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                    {initials(request.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground">{request.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {request.type} · {request.range} · {request.days} days
                    </p>
                  </div>
                  <StatusPill status={status} />
                  <Can I="approve" a="Leave">
                    {status === 'Pending' ? (
                      <div className="flex items-center gap-1">
                        <Button size="icon-sm" variant="ghost" className="text-success hover:bg-success/10" aria-label={'Approve ' + request.name} onClick={() => settle(request, true)}>
                          <Check />
                        </Button>
                        <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={'Decline ' + request.name} onClick={() => settle(request, false)}>
                          <X />
                        </Button>
                      </div>
                    ) : null}
                  </Can>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="People signals" description="Derived from the HRM contract.">
          <InfoRow label="Avg. tenure" value="2.8 years" />
          <InfoRow label="Voluntary attrition" value="6.2%" />
          <InfoRow label="Open roles" value="6" />
          <InfoRow label="Engagement pulse" value={<span className="text-success">82 / 100</span>} />
        </Panel>
      </div>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) updateSearch({ inspectId: undefined });
        }}
      >
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          {selected ? (
            <>
              <SheetHeader className="pr-12">
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>
                  {selected.role} · {selected.department} · {selected.id}
                </SheetDescription>
              </SheetHeader>
              <ScrollArea className="flex-1">
                <div className="space-y-4 p-5">
                  <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/25 p-3">
                    <span className={'grid size-12 place-items-center rounded-full text-sm font-semibold ' + selected.color}>
                      {initials(selected.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{selected.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{selected.email}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <StatusPill status={selected.status} />
                        <Badge variant="outline" className="normal-case tracking-normal">
                          {selected.location}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div>
                    <InfoRow label="Joined" value={formatDate(selected.joined, language)} />
                    <InfoRow label="Manager" value={selected.manager} />
                    <InfoRow label="Department" value={selected.department} />
                    <InfoRow label="Employment" value="Full-time · hybrid" />
                  </div>
                  <div className="rounded-lg border border-border/70 p-3">
                    <p className="mb-2 text-[11px] font-medium text-foreground">Leave balance</p>
                    <ProgressBar value={((selected.leaveTotal - selected.leaveUsed) / selected.leaveTotal) * 100} />
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>{selected.leaveTotal - selected.leaveUsed} days remaining</span>
                      <span>{selected.leaveUsed} used</span>
                    </div>
                  </div>
                </div>
              </ScrollArea>
              <SheetFooter>
                <Button size="sm" variant="outline" onClick={() => toast.info('Message drafted', { description: selected.name })}>
                  <Mail />
                  Message
                </Button>
                <Button size="sm" onClick={() => updateSearch({ inspectId: undefined })}>
                  Close
                </Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}
