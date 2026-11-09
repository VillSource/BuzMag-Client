import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { CheckCircle2, Copy, Download, Plus, Receipt, Search, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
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
import { Textarea } from '@/core/components/ui/textarea';
import {
  EmptyState,
  InfoRow,
  PageHeader,
  PageShell,
  Panel,
  StatusPill,
} from '@/core/components/ui/page-kit';
import { useAutoDraftForm } from '@/core/hooks/use-auto-draft-form';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatCurrency, formatDate } from '@/core/utils/format';
import { buildWorkspaceHref, type WorkspaceSearch } from '@/core/utils/nav-model';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

type InvoiceStatus = 'Overdue' | 'Due' | 'Paid' | 'Draft';

interface InvoiceLine {
  description: string;
  qty: number;
  unit: number;
}

interface Invoice {
  id: string;
  customer: string;
  issued: string;
  due: string;
  amount: number;
  status: InvoiceStatus;
  owner: string;
  terms: string;
  lines: InvoiceLine[];
}

const INVOICES: Invoice[] = [
  {
    id: 'INV-2026-0148',
    customer: 'Siam Distribution',
    issued: '2026-10-02',
    due: '2026-11-01',
    amount: 184500,
    status: 'Overdue',
    owner: 'Sarah Jenkins',
    terms: 'Net 30',
    lines: [
      { description: 'Enterprise workspace seats · 120', qty: 120, unit: 1200 },
      { description: 'Onboarding & migration package', qty: 1, unit: 40500 },
    ],
  },
  {
    id: 'INV-2026-0149',
    customer: 'Aster Foods',
    issued: '2026-10-08',
    due: '2026-11-07',
    amount: 96200,
    status: 'Overdue',
    owner: 'Alex Morgan',
    terms: 'Net 30',
    lines: [{ description: 'Warehouse analytics add-on', qty: 1, unit: 96200 }],
  },
  {
    id: 'INV-2026-0150',
    customer: 'Orion Metals',
    issued: '2026-10-14',
    due: '2026-11-13',
    amount: 248000,
    status: 'Due',
    owner: 'Sarah Jenkins',
    terms: 'Net 30',
    lines: [
      { description: 'Procurement automation · annual', qty: 1, unit: 198000 },
      { description: 'Supplier portal enablement', qty: 1, unit: 50000 },
    ],
  },
  {
    id: 'INV-2026-0151',
    customer: 'Northwind Retail',
    issued: '2026-10-19',
    due: '2026-11-18',
    amount: 73400,
    status: 'Due',
    owner: 'Pimchanok T.',
    terms: 'Net 30',
    lines: [{ description: 'Retail POS integration support', qty: 6, unit: 12233.33 }],
  },
  {
    id: 'INV-2026-0152',
    customer: 'Bangkok Fresh Co.',
    issued: '2026-10-24',
    due: '2026-11-23',
    amount: 132800,
    status: 'Due',
    owner: 'Krit A.',
    terms: 'Net 30',
    lines: [
      { description: 'Cold-chain stock module', qty: 1, unit: 98000 },
      { description: 'Training · 2 sessions', qty: 2, unit: 17400 },
    ],
  },
  {
    id: 'INV-2026-0153',
    customer: 'Sahara Logistics',
    issued: '2026-10-27',
    due: '2026-11-26',
    amount: 415000,
    status: 'Due',
    owner: 'Alex Morgan',
    terms: 'Net 30',
    lines: [{ description: 'Global fleet workspace · 12 months', qty: 12, unit: 34583.33 }],
  },
  {
    id: 'INV-2026-0142',
    customer: 'Lotus Hospitality',
    issued: '2026-09-11',
    due: '2026-10-11',
    amount: 58200,
    status: 'Paid',
    owner: 'Sarah Jenkins',
    terms: 'Net 30',
    lines: [{ description: 'HR compliance pack', qty: 1, unit: 58200 }],
  },
  {
    id: 'INV-2026-0143',
    customer: 'Mekong Traders',
    issued: '2026-09-18',
    due: '2026-10-18',
    amount: 127500,
    status: 'Paid',
    owner: 'Pimchanok T.',
    terms: 'Net 30',
    lines: [{ description: 'Multi-warehouse rollout', qty: 1, unit: 127500 }],
  },
  {
    id: 'INV-2026-0154',
    customer: 'Aster Foods',
    issued: '2026-11-08',
    due: '2026-12-08',
    amount: 34800,
    status: 'Draft',
    owner: 'Krit A.',
    terms: 'Net 30',
    lines: [{ description: 'Additional warehouse scanner licences', qty: 4, unit: 8700 }],
  },
];

type InvoiceTab = 'all' | 'due' | 'overdue' | 'paid' | 'draft';

const TAB_FILTERS: Record<InvoiceTab, (invoice: Invoice) => boolean> = {
  all: () => true,
  due: (invoice) => invoice.status === 'Due',
  overdue: (invoice) => invoice.status === 'Overdue',
  paid: (invoice) => invoice.status === 'Paid',
  draft: (invoice) => invoice.status === 'Draft',
};

interface InvoiceDraft {
  customer: string;
  amount: string;
  due: string;
  memo: string;
}

const EMPTY_DRAFT: InvoiceDraft = { customer: '', amount: '', due: '', memo: '' };

function NewInvoiceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [values, setValues] = useState<InvoiceDraft>(EMPTY_DRAFT);
  const restoredRef = useRef(false);

  const draft = useAutoDraftForm<InvoiceDraft>({
    draftKey: 'new-tax-invoice',
    values,
    initialValues: EMPTY_DRAFT,
    onRestore: setValues,
  });

  useEffect(() => {
    if (draft.status === 'restored' && !restoredRef.current) {
      restoredRef.current = true;
      toast.info('Draft restored', { description: 'Unsaved invoice restored from IndexedDB.' });
    }
  }, [draft.status]);

  const save = () => {
    if (!values.customer.trim()) {
      toast.error('Customer is required');
      return;
    }
    const amount = Number(values.amount.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    toast.success('Invoice queued', {
      description: values.customer + ' · ' + formatCurrency(amount, 'en') + ' · draft cleared',
    });
    setValues(EMPTY_DRAFT);
    draft.clearDraft();
    onOpenChange(false);
  };

  const statusLabel =
    draft.status === 'saving'
      ? 'Saving draft…'
      : draft.status === 'saved'
        ? 'Draft saved to IndexedDB'
        : draft.status === 'restored'
          ? 'Restored from IndexedDB'
          : draft.isDirty
            ? 'Unsaved changes'
            : 'Auto-saves every 500ms';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New tax invoice</DialogTitle>
          <DialogDescription>
            This form is protected by the shell's IndexedDB auto-draft. Switching modules or closing the tab
            will not lose your work.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="invoice-customer">Customer</Label>
            <Input
              id="invoice-customer"
              placeholder="e.g. Orion Metals"
              value={values.customer}
              onChange={(event) => setValues((current) => ({ ...current, customer: event.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="invoice-amount">Amount (THB)</Label>
              <Input
                id="invoice-amount"
                inputMode="decimal"
                placeholder="0.00"
                value={values.amount}
                onChange={(event) => setValues((current) => ({ ...current, amount: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invoice-due">Due date</Label>
              <Input
                id="invoice-due"
                type="date"
                value={values.due}
                onChange={(event) => setValues((current) => ({ ...current, due: event.target.value }))}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invoice-memo">Memo</Label>
            <Textarea
              id="invoice-memo"
              rows={3}
              placeholder="Optional reference for the customer"
              value={values.memo}
              onChange={(event) => setValues((current) => ({ ...current, memo: event.target.value }))}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className={draft.status === 'saved' || draft.status === 'restored' ? 'size-3.5 text-success' : 'size-3.5'} />
            {statusLabel}
          </span>
          {draft.isDirty ? (
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => {
                draft.clearDraft();
                setValues(EMPTY_DRAFT);
              }}
            >
              Discard draft
            </button>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Create invoice</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function InvoicesPage({ module, menu, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const language = useShellConfigStore((state) => state.language);
  const tenantName = useShellConfigStore((state) => state.tenant?.tenant.name ?? 'BuzMag');
  const [newInvoiceOpen, setNewInvoiceOpen] = useState(false);
  const [query, setQuery] = useState(search.q ?? '');

  const updateSearch = useCallback(
    (patch: Partial<WorkspaceSearch>, options?: { replace?: boolean }) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: module.id, menuId: menu.id },
        search: { ...search, ...patch },
        replace: options?.replace ?? true,
      });
    },
    [navigate, module.id, menu.id, search],
  );

  const tab = (search.tab && search.tab in TAB_FILTERS ? search.tab : 'due') as InvoiceTab;

  useEffect(() => {
    setQuery(search.q ?? '');
  }, [search.q]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if ((search.q ?? '') !== query) {
        updateSearch({ q: query || undefined });
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, search.q, updateSearch]);

  const counts = useMemo(
    () => ({
      all: INVOICES.length,
      due: INVOICES.filter(TAB_FILTERS.due).length,
      overdue: INVOICES.filter(TAB_FILTERS.overdue).length,
      paid: INVOICES.filter(TAB_FILTERS.paid).length,
      draft: INVOICES.filter(TAB_FILTERS.draft).length,
    }),
    [],
  );

  const filtered = useMemo(() => {
    const term = (search.q ?? '').trim().toLowerCase();
    return INVOICES.filter(TAB_FILTERS[tab]).filter((invoice) =>
      term.length === 0
        ? true
        : (invoice.customer + ' ' + invoice.id + ' ' + invoice.owner).toLowerCase().includes(term),
    );
  }, [tab, search.q]);

  const selected = INVOICES.find((invoice) => invoice.id === search.inspectId) ?? null;
  const totalOpen = INVOICES.filter((invoice) => invoice.status === 'Due' || invoice.status === 'Overdue').reduce(
    (total, invoice) => total + invoice.amount,
    0,
  );

  const copyDeepLink = () => {
    const href = buildWorkspaceHref(module.id, menu.id, { ...search, section: 'receivables' });
    void navigator.clipboard
      .writeText(window.location.origin + href)
      .then(() => toast.success('Deep link copied', { description: href }));
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + (search.section ?? 'receivables')}
        title={menu.title}
        description={
          'Issued tax invoices for ' +
          tenantName +
          '. Filtering, search and the detail drawer are all encoded in the URL — share any state as a link.'
        }
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              Open balance {formatCurrency(totalOpen, language, 'THB', true)}
            </Badge>
            <Badge variant="warning" className="normal-case tracking-normal">
              {counts.overdue} overdue
            </Badge>
            <span className="text-[11px] text-muted-foreground">Currency THB · Net 30 default</span>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={copyDeepLink}>
              <Copy />
              Copy link
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast.success('Export queued')}>
              <Download />
              Export
            </Button>
            <Button size="sm" onClick={() => setNewInvoiceOpen(true)}>
              <Plus />
              New invoice
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Total invoices', value: String(counts.all), hint: 'this quarter', tone: 'text-foreground' },
          { label: 'Due', value: String(counts.due), hint: 'awaiting payment', tone: 'text-foreground' },
          { label: 'Overdue', value: String(counts.overdue), hint: 'follow-up required', tone: 'text-destructive' },
          { label: 'Paid', value: String(counts.paid), hint: 'settled', tone: 'text-success' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-border/80 bg-card p-3 shadow-soft">
            <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">{item.label}</p>
            <p className={'mt-1 text-xl font-semibold tabular ' + item.tone}>{item.value}</p>
            <p className="text-[10px] text-muted-foreground">{item.hint}</p>
          </div>
        ))}
      </div>

      <Panel
        title="Invoice register"
        description="Click a row to push a drill-down drawer onto the history stack."
        actions={
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search customer or number"
              className="h-8 w-56 pl-8 text-xs"
              aria-label="Search invoices"
            />
          </div>
        }
        bodyClassName="p-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
          <Tabs value={tab} onValueChange={(value) => updateSearch({ tab: value })}>
            <TabsList className="h-8">
              {(['all', 'due', 'overdue', 'paid', 'draft'] as InvoiceTab[]).map((entry) => (
                <TabsTrigger key={entry} value={entry} className="px-2.5 text-[11px] capitalize">
                  {entry}
                  <span className="ml-1 text-[9px] tabular text-muted-foreground">{counts[entry]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative sm:hidden">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search invoices"
              className="h-8 w-40 pl-8 text-xs"
              aria-label="Search invoices"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon="Receipt"
            title="No invoices in this view"
            body="Try another tab or clear the search filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border/70 bg-muted/30 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Invoice</th>
                  <th className="px-4 py-2 font-medium">Customer</th>
                  <th className="px-4 py-2 font-medium">Issued</th>
                  <th className="px-4 py-2 font-medium">Due</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((invoice) => (
                  <tr
                    key={invoice.id}
                    onClick={() => updateSearch({ inspectId: invoice.id }, { replace: false })}
                    className={
                      'cursor-pointer border-b border-border/50 text-xs transition-colors last:border-0 hover:bg-muted/35 ' +
                      (invoice.id === search.inspectId ? 'bg-primary/5' : '')
                    }
                  >
                    <td className="px-4 py-2.5 font-medium text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Receipt className="size-3.5 text-muted-foreground" />
                        {invoice.id}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{invoice.customer}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{formatDate(invoice.issued, language, 'short')}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{formatDate(invoice.due, language, 'short')}</td>
                    <td className="px-4 py-2.5 text-right font-medium tabular text-foreground">
                      {formatCurrency(invoice.amount, language)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusPill status={invoice.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) updateSearch({ inspectId: undefined });
        }}
      >
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-lg">
          {selected ? (
            <>
              <SheetHeader className="pr-12">
                <div className="flex items-center gap-2">
                  <SheetTitle className="tabular">{selected.id}</SheetTitle>
                  <StatusPill status={selected.status} />
                </div>
                <SheetDescription>
                  {selected.customer} · {selected.terms} · owner {selected.owner}
                </SheetDescription>
              </SheetHeader>

              <ScrollArea className="flex-1">
                <div className="space-y-4 p-5">
                  <div className="rounded-xl border border-border/80 bg-muted/25 p-4">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Amount due</p>
                    <p className="mt-1 text-2xl font-semibold tabular text-foreground">
                      {formatCurrency(selected.amount, language)}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>Issued {formatDate(selected.issued, language)}</span>
                      <span>·</span>
                      <span>Due {formatDate(selected.due, language)}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-foreground">Line items</h3>
                    <div className="overflow-hidden rounded-lg border border-border/70">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-muted/40 text-[9px] uppercase tracking-wider text-muted-foreground">
                          <tr>
                            <th className="px-3 py-1.5 font-medium">Description</th>
                            <th className="px-3 py-1.5 text-right font-medium">Qty</th>
                            <th className="px-3 py-1.5 text-right font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selected.lines.map((line) => (
                            <tr key={line.description} className="border-t border-border/50">
                              <td className="px-3 py-2 text-foreground">{line.description}</td>
                              <td className="px-3 py-2 text-right tabular text-muted-foreground">{line.qty}</td>
                              <td className="px-3 py-2 text-right tabular text-foreground">
                                {formatCurrency(line.qty * line.unit, language)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-1 text-xs font-semibold text-foreground">Timeline</h3>
                    <InfoRow label="Invoice created" value={formatDate(selected.issued, language)} />
                    <InfoRow label="Reminder sent" value={selected.status === 'Overdue' ? '2 days ago' : '—'} />
                    <InfoRow label="Payment terms" value={selected.terms} />
                  </div>

                  <div className="rounded-lg border border-dashed border-border p-3 text-[10px] leading-relaxed text-muted-foreground">
                    This drawer is deep-linkable: <code className="text-foreground">?inspectId={selected.id}</code>. Opening
                    it pushed one history entry, so hardware Back closes it naturally.
                  </div>
                </div>
              </ScrollArea>

              <SheetFooter>
                <div className="flex flex-wrap items-center gap-2">
                  <Can I="approve" a="Invoice">
                    <Button
                      size="sm"
                      onClick={() => toast.success('Invoice approved', { description: selected.id })}
                    >
                      <CheckCircle2 />
                      Approve
                    </Button>
                  </Can>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.info('Reminder queued', { description: selected.customer })}
                  >
                    <Send />
                    Send reminder
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(
                        window.location.origin + buildWorkspaceHref(module.id, menu.id, { ...search, section: 'receivables' }),
                      );
                      toast.success('Link copied');
                    }}
                  >
                    <Copy />
                    Link
                  </Button>
                  <Button size="sm" variant="ghost" className="ml-auto" onClick={() => updateSearch({ inspectId: undefined })}>
                    Close
                  </Button>
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <NewInvoiceDialog open={newInvoiceOpen} onOpenChange={setNewInvoiceOpen} />
    </PageShell>
  );
}
