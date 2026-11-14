import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { MenuItemDefinition, ModuleDefinition } from '@/core/api/contracts';
import type { WorkspaceSearch } from '@/core/utils/nav-model';
import { ContractViewPage } from '@/core/components/shell/contract-view-page';

export interface WorkspacePageProps {
  module: ModuleDefinition;
  menu: MenuItemDefinition;
  sectionId: string;
  search: WorkspaceSearch;
}

type WorkspacePage = ComponentType<WorkspacePageProps>;
type LazyWorkspacePage = LazyExoticComponent<WorkspacePage>;

/**
 * Module page registry. Any menu without a registered page falls back to the
 * contract-driven view, so new backend modules still render immediately.
 */
const PAGE_REGISTRY: Record<string, LazyWorkspacePage> = {
  'dashboard:overview': lazy(() => import('@/modules/dashboard/pages/dashboard-page')),
  'sales:pipeline': lazy(() => import('@/modules/sales/pages/pipeline-page')),
  'accounting:invoices': lazy(() => import('@/modules/accounting/pages/invoices-page')),
  'inventory:stock': lazy(() => import('@/modules/inventory/pages/stock-page')),
  'hrm:employees': lazy(() => import('@/modules/hrm/pages/employees-page')),
  'workflows:definitions': lazy(() => import('@/modules/workflows/pages/definitions-page')),
  'workflows:running': lazy(() => import('@/modules/workflows/pages/running-page')),
  'workflows:labels': lazy(() => import('@/modules/workflows/pages/labels-page')),
  // 'workflows:assignment': lazy(() => import('@/modules/workflows/pages/assignment-page')),
};

export function resolveWorkspacePage(moduleId: string, menuId: string): WorkspacePage {
  return PAGE_REGISTRY[moduleId + ':' + menuId] ?? ContractViewPage;
}

export function hasRegisteredPage(moduleId: string, menuId: string): boolean {
  return Boolean(PAGE_REGISTRY[moduleId + ':' + menuId]);
}
