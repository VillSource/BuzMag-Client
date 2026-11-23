import type {
  BadgeMap,
  MenuItemDefinition,
  MenuSectionDefinition,
  ModuleDefinition,
  SystemModulesResponse,
  WorkspaceModuleGroup,
} from '@/core/api/contracts';

export const MOBILE_DOCK_PRIMARY_COUNT = 3;

export interface WorkspaceSearch {
  section?: string;
  tab?: string;
  q?: string;
  inspectId?: string;
  status?: string;
  subStatus?: string;
  definitionId?: string;
  version?: string;
  kind?: string;
  labelId?: string;
  period?: string;
  legalEntityRefId?: string;
  orgUnitRefId?: string;
  group?: string;
  country?: string;
  functionType?: string;
  familyRefId?: string;
  jobGradeRefId?: string;
  module?: string;
  action?: string;
  channelId?: string;
  threadId?: string;
  panel?: string;
  positionRefId?: string;
  employeeRefId?: string;
  employmentType?: string;
  assignmentType?: string;
  hasUserAccount?: string;
  isPrimary?: string;
  isActive?: string;
}

const SEARCH_KEYS = [
  'section',
  'tab',
  'q',
  'inspectId',
  'status',
  'subStatus',
  'definitionId',
  'version',
  'kind',
  'labelId',
  'period',
  'legalEntityRefId',
  'orgUnitRefId',
  'group',
  'country',
  'functionType',
  'familyRefId',
  'jobGradeRefId',
  'module',
  'action',
  'channelId',
  'threadId',
  'panel',
  'positionRefId',
  'employeeRefId',
  'employmentType',
  'assignmentType',
  'hasUserAccount',
  'isPrimary',
  'isActive',
] as const;

export function normalizeWorkspaceSearch(input: Record<string, unknown>): WorkspaceSearch {
  const result: WorkspaceSearch = {};
  for (const key of SEARCH_KEYS) {
    const raw = input[key];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === 'string' && value.trim().length > 0) {
      result[key] = value.trim();
    }
  }
  return result;
}

export function searchToQueryString(search: WorkspaceSearch): string {
  const params = new URLSearchParams();
  for (const key of SEARCH_KEYS) {
    const value = search[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? '?' + query : '';
}

export interface ParsedWorkspacePath {
  moduleId: string;
  menuId: string;
}

export function parseWorkspacePath(pathname: string): ParsedWorkspacePath | null {
  const segments = pathname.split('?')[0].split('/').filter(Boolean);
  if (segments.length < 2) return null;
  const [moduleId, rawMenuId] = segments;
  if (moduleId === 'workflows') {
    if (rawMenuId === 'defindation') {
      return { moduleId, menuId: 'definitions' };
    }
    if (rawMenuId === 'instants') {
      return { moduleId, menuId: 'running' };
    }
  }
  return { moduleId, menuId: rawMenuId };
}

export interface ParsedMenuPath extends ParsedWorkspacePath {
  search: WorkspaceSearch;
}

export function parseMenuPath(path: string): ParsedMenuPath | null {
  const [pathname, query = ''] = path.split('?');
  const parsed = parseWorkspacePath(pathname);
  if (!parsed) return null;
  const params = new URLSearchParams(query);
  const raw: Record<string, unknown> = {};
  params.forEach((value, key) => {
    raw[key] = value;
  });
  return { ...parsed, search: normalizeWorkspaceSearch(raw) };
}

export function buildWorkspaceHref(moduleId: string, menuId: string, search: WorkspaceSearch): string {
  return '/' + moduleId + '/' + menuId + searchToQueryString(search);
}

export function findModule(
  modules: SystemModulesResponse | null,
  moduleId: string | null,
): ModuleDefinition | null {
  if (!modules || !moduleId) return null;
  const all = [...modules.primary, ...modules.pinned, ...modules.more];
  return all.find((module) => module.id === moduleId) ?? null;
}

export function moduleGroup(
  modules: SystemModulesResponse | null,
  moduleId: string | null,
): WorkspaceModuleGroup | null {
  if (!modules || !moduleId) return null;
  if (modules.primary.some((module) => module.id === moduleId)) return 'primary';
  if (modules.pinned.some((module) => module.id === moduleId)) return 'pinned';
  if (modules.more.some((module) => module.id === moduleId)) return 'more';
  return null;
}

export function flattenModules(modules: SystemModulesResponse | null): ModuleDefinition[] {
  if (!modules) return [];
  return [...modules.primary, ...modules.pinned, ...modules.more];
}

export function findSectionForMenu(
  module: ModuleDefinition | null,
  menuId: string | null,
): MenuSectionDefinition | null {
  if (!module || !menuId) return null;
  return module.sections.find((section) => section.items.some((item) => item.id === menuId)) ?? null;
}

export function findMenuItem(
  module: ModuleDefinition | null,
  menuId: string | null,
): MenuItemDefinition | null {
  if (!module || !menuId) return null;
  for (const section of module.sections) {
    const item = section.items.find((entry) => entry.id === menuId);
    if (item) return item;
  }
  return null;
}

export function firstItemOfModule(module: ModuleDefinition): { section: MenuSectionDefinition; item: MenuItemDefinition } | null {
  for (const section of module.sections) {
    const item = section.items[0];
    if (item) return { section, item };
  }
  return null;
}

export function isMenuItemActive(
  item: MenuItemDefinition,
  activeModuleId: string | null,
  activeMenuId: string | null,
): boolean {
  if (!activeModuleId || !activeMenuId) return false;
  return item.id === activeMenuId;
}

export function isSameSearch(a: WorkspaceSearch, b: WorkspaceSearch): boolean {
  return SEARCH_KEYS.every((key) => (a[key] ?? '') === (b[key] ?? ''));
}

export function getModuleViewCount(module: ModuleDefinition): number {
  return module.sections.reduce((total, section) => total + section.items.length, 0);
}

export function getModuleBadgeCount(module: ModuleDefinition, badges: BadgeMap): number {
  return module.sections.reduce(
    (total, section) =>
      total +
      section.items.reduce((sum, item) => sum + (item.badgeKey ? (badges[item.badgeKey] ?? 0) : 0), 0),
    0,
  );
}

export interface MobileDockResolution {
  items: ModuleDefinition[];
  hasActiveOutsideDock: boolean;
}

/** Resolves the 5-slot mobile dock (3 primary + 1 recent/overflow slot + All sheet trigger). */
export function resolveMobileDockItems(input: {
  primary: ModuleDefinition[];
  pinned: ModuleDefinition[];
  more: ModuleDefinition[];
  latestModuleId: string | null;
  currentId: string | null;
}): MobileDockResolution {
  const fixedPrimary = input.primary.slice(0, MOBILE_DOCK_PRIMARY_COUNT);
  const overflowPool = [
    ...input.pinned,
    ...input.primary.slice(MOBILE_DOCK_PRIMARY_COUNT),
    ...input.more,
  ];
  const latest =
    overflowPool.find((entry) => entry.id === input.latestModuleId) ??
    input.pinned[0] ??
    input.primary[MOBILE_DOCK_PRIMARY_COUNT] ??
    input.more[0] ??
    null;

  const items = (latest ? [...fixedPrimary, latest] : fixedPrimary).filter(
    (entry, index, list) => list.findIndex((candidate) => candidate.id === entry.id) === index,
  );

  const hasActiveOutsideDock = Boolean(
    input.currentId && !items.some((entry) => entry.id === input.currentId),
  );

  return { items, hasActiveOutsideDock };
}
