import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { MenuItemDefinition, ModuleDefinition } from '@/core/api/contracts';
import type { WorkspaceSearch } from '@/core/utils/nav-model';
import { ContractViewPage } from '@/core/components/shell/contract-view-page';

export interface WorkspacePageProps {
  module: ModuleDefinition;
  menu: MenuItemDefinition;
  sectionId: string;
  search: WorkspaceSearch;
  routeParams?: Record<string, string>;
}

type WorkspacePage = ComponentType<WorkspacePageProps>;
type LazyWorkspacePage = LazyExoticComponent<WorkspacePage>;

/**
 * Module page registry. Any menu without a registered page falls back to the
 * contract-driven view, so new backend modules still render immediately.
 */
const PAGE_REGISTRY: Record<string, LazyWorkspacePage> = {
  'dashboard:overview': lazy(() => import('@/modules/dashboard/pages/dashboard-page')),
  'chat:workspace': lazy(() => import('@/modules/chat/pages/chat-workspace-page')),
  'sales:pipeline': lazy(() => import('@/modules/sales/pages/pipeline-page')),
  'accounting:invoices': lazy(() => import('@/modules/accounting/pages/invoices-page')),
  'inventory:stock': lazy(() => import('@/modules/inventory/pages/stock-page')),
  'hrm:employees': lazy(() => import('@/modules/hrm/pages/employees-page')),
  'hrm:employments': lazy(() => import('@/modules/hrm/pages/employments-page')),
  'workflows:definitions': lazy(() => import('@/modules/workflows/pages/definitions-page')),
  'workflows:definition-editor': lazy(() => import('@/modules/workflows/pages/workflow-editor-page')),
  'workflows:running': lazy(() => import('@/modules/workflows/pages/running-page')),
  'workflows:labels': lazy(() => import('@/modules/workflows/pages/labels-page')),
  'organization:org-chart': lazy(() => import('@/modules/organization/pages/org-chart-page')),
  'organization:legal-entities': lazy(() => import('@/modules/organization/pages/legal-entities-page')),
  'organization:cost-centers': lazy(() => import('@/modules/organization/pages/cost-centers-page')),
  'organization:jobs': lazy(() => import('@/modules/organization/pages/jobs-page')),
  'organization:organization-units': lazy(() => import('@/modules/organization/pages/organization-units-page')),
  'organization:positions': lazy(() => import('@/modules/organization/pages/positions-page')),
  'organization:position-delegations': lazy(() => import('@/modules/organization/pages/position-delegations-page')),
  'organization:unit-types': lazy(() => import('@/modules/organization/pages/unit-types-page')),
  'organization:job-grades': lazy(() => import('@/modules/organization/pages/job-grades-page')),
  'organization:job-families': lazy(() => import('@/modules/organization/pages/job-families-page')),
  'organization:document-types': lazy(() => import('@/modules/organization/pages/document-types-page')),
  // 'workflows:assignment': lazy(() => import('@/modules/workflows/pages/assignment-page')),
};

export function resolveWorkspacePage(moduleId: string, menuId: string): WorkspacePage {
  return PAGE_REGISTRY[moduleId + ':' + menuId] ?? ContractViewPage;
}

export function hasRegisteredPage(moduleId: string, menuId: string): boolean {
  return Boolean(PAGE_REGISTRY[moduleId + ':' + menuId]);
}
