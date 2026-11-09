import { useCallback, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Download, Package, Plus, RefreshCw, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import {
  EmptyState,
  MetricCard,
  PageHeader,
  PageShell,
  Panel,
  ProgressBar,
  StatusPill,
} from '@/core/components/ui/page-kit';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatCurrency, localeFor } from '@/core/utils/format';
import type { WorkspaceSearch } from '@/core/utils/nav-model';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

interface StockRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
  unitCost: number;
  inbound: number;
}

const STOCK: StockRow[] = [
  { id: 'p1', sku: 'BM-1042', name: 'Cold-chain sensor', category: 'IoT', warehouse: 'Bangkok DC', onHand: 1240, reserved: 180, reorderPoint: 400, unitCost: 1850, inbound: 0 },
  { id: 'p2', sku: 'BM-1108', name: 'Thermal pallet cover', category: 'Packaging', warehouse: 'Bangkok DC', onHand: 86, reserved: 40, reorderPoint: 120, unitCost: 720, inbound: 240 },
  { id: 'p3', sku: 'BM-2210', name: 'Route telematics unit', category: 'Fleet', warehouse: 'Jakarta Hub', onHand: 0, reserved: 0, reorderPoint: 60, unitCost: 5400, inbound: 80 },
  { id: 'p4', sku: 'BM-3015', name: 'Warehouse scanner', category: 'Hardware', warehouse: 'Jakarta Hub', onHand: 318, reserved: 24, reorderPoint: 90, unitCost: 12900, inbound: 0 },
  { id: 'p5', sku: 'BM-3320', name: 'Reusable tote 60L', category: 'Packaging', warehouse: 'Bandung DC', onHand: 4120, reserved: 600, reorderPoint: 800, unitCost: 340, inbound: 0 },
  { id: 'p6', sku: 'BM-3388', name: 'Pallet wrap roll', category: 'Packaging', warehouse: 'Bandung DC', onHand: 210, reserved: 30, reorderPoint: 250, unitCost: 210, inbound: 500 },
  { id: 'p7', sku: 'BM-4021', name: 'Temperature logger', category: 'IoT', warehouse: 'Bangkok DC', onHand: 74, reserved: 12, reorderPoint: 50, unitCost: 3100, inbound: 0 },
  { id: 'p8', sku: 'BM-4402', name: 'Forklift battery pack', category: 'Fleet', warehouse: 'Jakarta Hub', onHand: 12, reserved: 2, reorderPoint: 8, unitCost: 48200, inbound: 4 },
];

type StockTab = 'all' | 'low' | 'out';

function stockStatus(row: StockRow): 'In stock' | 'Low' | 'Out of stock' {
  if (row.onHand <= 0) return 'Out of stock';
  if (row.onHand <= row.reorderPoint) return 'Low';
  return 'In stock';
}

function coverage(row: StockRow): number {
  return Math.min(100, Math.round((row.onHand / Math.max(row.reorderPoint * 2, 1)) * 100));
}

export default function StockPage({ module, menu, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const language = useShellConfigStore((state) => state.language);

  const updateSearch = useCallback(
    (patch: Partial<WorkspaceSearch>) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: module.id, menuId: menu.id },
        search: { ...search, ...patch },
        replace: true,
      });
    },
    [navigate, module.id, menu.id, search],
  );

  const tab = (search.tab ?? 'all') as StockTab;
  const rows = useMemo(
    () =>
      STOCK.filter((row) => {
        const status = stockStatus(row);
        if (tab === 'low') return status === 'Low' || status === 'Out of stock';
        if (tab === 'out') return status === 'Out of stock';
        return true;
      }),
    [tab],
  );

  const totals = useMemo(() => {
    const value = STOCK.reduce((total, row) => total + row.onHand * row.unitCost, 0);
    const low = STOCK.filter((row) => stockStatus(row) !== 'In stock').length;
    const inbound = STOCK.reduce((total, row) => total + row.inbound, 0);
    return { value, low, inbound, skus: STOCK.length };
  }, []);

  const reorderQueue = STOCK.filter((row) => stockStatus(row) !== 'In stock');

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + (search.section ?? 'stock')}
        title={menu.title}
        description="Real-time stock across Bangkok, Jakarta and Bandung. Reorder thresholds are synchronised with procurement."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              3 warehouses
            </Badge>
            {totals.low > 0 ? (
              <Badge variant="warning" className="normal-case tracking-normal">
                {totals.low} SKUs below threshold
              </Badge>
            ) : null}
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => toast.success('Stock snapshot exported')}>
              <Download />
              Export
            </Button>
            <Button size="sm" onClick={() => toast.info('Cycle count scheduled', { description: 'Bangkok DC · tomorrow 09:00' })}>
              <RefreshCw />
              Cycle count
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard label="SKUs tracked" value={String(totals.skus)} footnote="across 3 DCs" icon="Package" tone="primary" trend={[8, 8, 9, 9, 10, 10, 11, 11]} />
        <MetricCard label="Below threshold" value={String(totals.low)} footnote="needs replenishment" icon="TriangleAlert" tone="warning" trend={[4, 5, 4, 6, 5, 4, 3, 3]} />
        <MetricCard label="Inbound units" value={totals.inbound.toLocaleString(localeFor(language))} footnote="next 7 days" icon="Truck" tone="info" trend={[120, 180, 160, 220, 260, 240, 300, 340]} />
        <MetricCard label="Inventory value" value={formatCurrency(totals.value, language, 'THB', true)} footnote="at unit cost" icon="Boxes" tone="success" trend={[30, 32, 31, 34, 35, 37, 36, 38]} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Stock on hand"
          description="Filtered views are deep-linkable via ?tab="
          bodyClassName="p-0"
          actions={
            <Tabs value={tab} onValueChange={(value) => updateSearch({ tab: value })}>
              <TabsList className="h-8">
                <TabsTrigger value="all" className="px-2.5 text-[11px]">All</TabsTrigger>
                <TabsTrigger value="low" className="px-2.5 text-[11px]">Low</TabsTrigger>
                <TabsTrigger value="out" className="px-2.5 text-[11px]">Out</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          {rows.length === 0 ? (
            <EmptyState icon="Package" title="Nothing in this bucket" body="All SKUs are above their reorder point." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/30 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Product</th>
                    <th className="px-4 py-2 font-medium">Warehouse</th>
                    <th className="px-4 py-2 text-right font-medium">On hand</th>
                    <th className="px-4 py-2 text-right font-medium">Reorder at</th>
                    <th className="px-4 py-2 font-medium">Coverage</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const status = stockStatus(row);
                    return (
                      <tr key={row.id} className="border-b border-border/50 text-xs last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-foreground">{row.name}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {row.sku} · {row.category}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground">{row.warehouse}</td>
                        <td className="px-4 py-2.5 text-right tabular text-foreground">
                          {row.onHand.toLocaleString(localeFor(language))}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular text-muted-foreground">{row.reorderPoint}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <ProgressBar
                              value={coverage(row)}
                              tone={status === 'Out of stock' ? 'destructive' : status === 'Low' ? 'warning' : 'success'}
                              className="w-16"
                            />
                            <span className="text-[10px] tabular text-muted-foreground">{coverage(row)}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusPill status={status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Reorder queue"
          description="Suggested purchase quantities"
          actions={<Badge variant="warning" className="normal-case tracking-normal">{reorderQueue.length} SKUs</Badge>}
        >
          <div className="space-y-2.5">
            {reorderQueue.map((row) => (
              <div key={row.id} className="rounded-lg border border-border/70 bg-muted/20 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-foreground">{row.name}</p>
                    <p className="text-[10px] text-muted-foreground">{row.warehouse}</p>
                  </div>
                  <StatusPill status={stockStatus(row)} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Order {Math.max(row.reorderPoint * 2 - row.onHand, 0)} units</span>
                  <span className="tabular">{formatCurrency(Math.max(row.reorderPoint * 2 - row.onHand, 0) * row.unitCost, language, 'THB', true)}</span>
                </div>
              </div>
            ))}
            {reorderQueue.length === 0 ? <p className="text-[11px] text-muted-foreground">Nothing to reorder.</p> : null}
          </div>
          <Button
            className="mt-3 w-full"
            size="sm"
            variant="outline"
            onClick={() => toast.success('Draft purchase order created', { description: reorderQueue.length + ' lines queued for approval' })}
          >
            <Plus />
            Create purchase order
          </Button>
        </Panel>
      </div>

      <Panel title="Inbound deliveries" description="Confirmed supplier shipments for the next 7 days.">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { ref: 'PO-2026-0338', supplier: 'Siam Logistics', eta: '12 Nov', units: 240, icon: Truck },
            { ref: 'PO-2026-0341', supplier: 'Aster Components', eta: '14 Nov', units: 80, icon: Package },
            { ref: 'PO-2026-0344', supplier: 'Bandung Packaging', eta: '15 Nov', units: 500, icon: Package },
          ].map((delivery) => {
            const Icon = delivery.icon;
            return (
              <div key={delivery.ref} className="flex items-center gap-3 rounded-lg border border-border/70 bg-card p-3">
                <span className="grid size-9 place-items-center rounded-lg bg-info/10 text-info">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-foreground">{delivery.supplier}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {delivery.ref} · ETA {delivery.eta}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular text-foreground">{delivery.units}</span>
              </div>
            );
          })}
        </div>
      </Panel>
    </PageShell>
  );
}
