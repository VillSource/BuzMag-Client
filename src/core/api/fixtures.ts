import type {
  AppLanguage,
  DemoRole,
  ImpersonationContext,
  MenuItemDefinition,
  MenuSectionDefinition,
  ModuleDefinition,
  NotificationItem,
  PermissionRule,
  SystemModulesResponse,
  TenantConfig,
  TenantSummary,
  UserProfile,
} from '@/core/api/contracts';

/* ------------------------------------------------------------------ *
 * Localized blueprint — the single source of NAVIGATION truth.
 * The client never hardcodes menus; it renders whatever this contract says.
 * ------------------------------------------------------------------ */

interface LText {
  en: string;
  th: string;
}

type LItem = Omit<MenuItemDefinition, 'title'> & { title: LText };
type LSection = Omit<MenuSectionDefinition, 'title' | 'items'> & {
  title?: LText;
  items: LItem[];
};
type LModule = Omit<ModuleDefinition, 'title' | 'sections'> & {
  title: LText;
  sections: LSection[];
};

const ALL_CONTEXT_ACTIONS: MenuItemDefinition['contextActions'] = [
  'open_new_tab',
  'copy_deep_link',
  'pin_to_rail',
  'reset_memory',
];

const MODULE_BLUEPRINT: Record<string, LModule> = {
  dashboard: {
    id: 'dashboard',
    code: 'dashboard',
    title: { en: 'Dashboard', th: 'แดชบอร์ด' },
    icon: 'LayoutDashboard',
    defaultPath: '/dashboard/overview',
    shortcut: 'alt+1',
    sections: [
      {
        id: 'overview',
        title: { en: 'Overview', th: 'ภาพรวม' },
        items: [
          {
            id: 'overview',
            title: { en: 'Command Center', th: 'ศูนย์บัญชาการ' },
            path: '/dashboard/overview',
            icon: 'LayoutDashboard',
          },
          {
            id: 'tasks',
            title: { en: 'My Tasks', th: 'งานของฉัน' },
            path: '/dashboard/tasks',
            icon: 'CircleCheck',
            badgeKey: 'badge:tasks',
          },
          {
            id: 'briefing',
            title: { en: 'AI Briefing', th: 'สรุปด้วย AI' },
            path: '/dashboard/briefing',
            icon: 'Sparkles',
            featureFlag: 'ai_copilot',
          },
        ],
      },
    ],
  },
  chat: {
    id: 'chat',
    code: 'chat',
    title: { en: 'Chat', th: 'แชท' },
    icon: 'MessageSquare',
    defaultPath: '/chat/workspace',
    shortcut: 'alt+2',
    hideSecondaryNav: true,
    requiredPermission: { action: 'read', subject: 'Chat' },
    sections: [
      {
        id: 'messaging',
        title: { en: 'Messaging', th: 'ข้อความ' },
        items: [
          {
            id: 'workspace',
            title: { en: 'Chat', th: 'แชท' },
            path: '/chat/workspace',
            icon: 'MessageSquare',
            badgeKey: 'badge:chat',
          },
        ],
      },
    ],
  },
  sales: {
    id: 'sales',
    code: 'sales',
    title: { en: 'Sales & CRM', th: 'ขายและลูกค้าสัมพันธ์' },
    icon: 'Handshake',
    defaultPath: '/sales/pipeline?tab=open',
    shortcut: 'alt+3',
    widget: { registryKey: 'sales-pipeline-velocity' },
    sections: [
      {
        id: 'pipeline',
        title: { en: 'Pipeline', th: 'ท่อการขาย' },
        items: [
          {
            id: 'pipeline',
            title: { en: 'Open Deals', th: 'ดีลที่เปิดอยู่' },
            path: '/sales/pipeline?tab=open',
            icon: 'Target',
          },
          {
            id: 'quotes',
            title: { en: 'Quotes', th: 'ใบเสนอราคา' },
            path: '/sales/quotes',
            icon: 'FileText',
            badgeKey: 'badge:quotes',
          },
        ],
      },
      {
        id: 'customers',
        title: { en: 'Customers', th: 'ลูกค้า' },
        items: [
          {
            id: 'accounts',
            title: { en: 'Accounts', th: 'บัญชีลูกค้า' },
            path: '/sales/accounts',
            icon: 'Building2',
          },
          {
            id: 'contacts',
            title: { en: 'Contacts', th: 'ผู้ติดต่อ' },
            path: '/sales/contacts',
            icon: 'Users',
          },
        ],
      },
    ],
  },
  accounting: {
    id: 'accounting',
    code: 'accounting',
    title: { en: 'Accounting', th: 'บัญชี' },
    icon: 'Calculator',
    defaultPath: '/accounting/invoices?tab=due',
    shortcut: 'alt+4',
    widget: { registryKey: 'accounting-period-status' },
    sections: [
      {
        id: 'receivables',
        title: { en: 'Accounts receivable', th: 'ลูกหนี้การค้า' },
        items: [
          {
            id: 'invoices',
            title: { en: 'Tax Invoices', th: 'ใบกำกับภาษี' },
            path: '/accounting/invoices?tab=due',
            icon: 'Receipt',
            badgeKey: 'badge:invoices',
          },
          {
            id: 'receipts',
            title: { en: 'Customer Receipts', th: 'ใบรับชำระหนี้' },
            path: '/accounting/receipts',
            icon: 'Wallet',
          },
        ],
      },
      {
        id: 'payables',
        title: { en: 'Accounts payable', th: 'เจ้าหนี้การค้า' },
        items: [
          {
            id: 'bills',
            title: { en: 'Vendor Bills', th: 'ใบแจ้งหนี้ผู้ขาย' },
            path: '/accounting/bills',
            icon: 'FileText',
            requiredPermission: { action: 'update', subject: 'PurchaseOrder' },
          },
          {
            id: 'payments',
            title: { en: 'Payment Vouchers', th: 'ใบสำคัญจ่าย' },
            path: '/accounting/payments',
            icon: 'Landmark',
          },
        ],
      },
      {
        id: 'ledger',
        title: { en: 'General ledger', th: 'สมุดบัญชีแยกประเภท' },
        items: [
          {
            id: 'journal',
            title: { en: 'Journal Entries', th: 'รายการบัญชี' },
            path: '/accounting/journal',
            icon: 'BookOpen',
            requiredPermission: { action: 'manage', subject: 'JournalEntry' },
          },
          {
            id: 'accounts',
            title: { en: 'Chart of Accounts', th: 'ผังบัญชี' },
            path: '/accounting/accounts',
            icon: 'Layers',
          },
        ],
      },
    ],
  },
  inventory: {
    id: 'inventory',
    code: 'inventory',
    title: { en: 'Inventory', th: 'สินค้าคงคลัง' },
    icon: 'Boxes',
    defaultPath: '/inventory/stock',
    shortcut: 'alt+5',
    widget: { registryKey: 'warehouse-capacity' },
    sections: [
      {
        id: 'stock',
        title: { en: 'Stock', th: 'สต็อก' },
        items: [
          {
            id: 'stock',
            title: { en: 'Stock on Hand', th: 'สินค้าคงเหลือ' },
            path: '/inventory/stock',
            icon: 'Package',
          },
          {
            id: 'transfers',
            title: { en: 'Transfers', th: 'การโอนสินค้า' },
            path: '/inventory/transfers',
            icon: 'ArrowLeftRight',
          },
        ],
      },
      {
        id: 'warehouses',
        title: { en: 'Warehouses', th: 'คลังสินค้า' },
        items: [
          {
            id: 'locations',
            title: { en: 'Locations', th: 'ตำแหน่งจัดเก็บ' },
            path: '/inventory/locations',
            icon: 'MapPin',
          },
          {
            id: 'capacity',
            title: { en: 'Capacity', th: 'ความจุคลัง' },
            path: '/inventory/capacity',
            icon: 'Gauge',
          },
        ],
      },
    ],
  },
  hrm: {
    id: 'hrm',
    code: 'hrm',
    title: { en: 'People', th: 'บุคลากร' },
    icon: 'Users',
    defaultPath: '/hrm/employees',
    shortcut: 'alt+6',
    widget: { registryKey: 'hrm-pending-leaves' },
    sections: [
      {
        id: 'employees',
        title: { en: 'Employees', th: 'พนักงาน' },
        items: [
          {
            id: 'employees',
            title: { en: 'Directory', th: 'ทะเบียนพนักงาน' },
            path: '/hrm/employees',
            icon: 'UserCog',
            description: 'Manage employee profiles, statuses, and identity account bindings.',
          },
          {
            id: 'employments',
            title: { en: 'Employments', th: 'การจ้างงาน' },
            path: '/hrm/employments',
            icon: 'BriefcaseBusiness',
            description: 'Manage employee position assignments and employment contracts.',
          }
        ],
      },
      {
        id: 'time',
        title: { en: 'Time & leave', th: 'เวลาและการลา' },
        items: [
          {
            id: 'leave',
            title: { en: 'Leave Requests', th: 'คำขอลา' },
            path: '/hrm/leave?tab=pending',
            icon: 'CalendarDays',
            badgeKey: 'badge:leave',
          },
          {
            id: 'attendance',
            title: { en: 'Attendance', th: 'การลงเวลา' },
            path: '/hrm/attendance',
            icon: 'Clock',
          },
        ],
      },
      {
        id: 'payroll',
        title: { en: 'Payroll', th: 'เงินเดือน' },
        items: [
          {
            id: 'payroll',
            title: { en: 'Payroll Runs', th: 'รอบจ่ายเงินเดือน' },
            path: '/hrm/payroll',
            icon: 'Wallet',
            requiredPermission: { action: 'approve', subject: 'Payroll' },
          },
        ],
      },
    ],
  },
  procurement: {
    id: 'procurement',
    code: 'procurement',
    title: { en: 'Procurement', th: 'จัดซื้อ' },
    icon: 'ShoppingCart',
    defaultPath: '/procurement/orders',
    shortcut: 'alt+7',
    sections: [
      {
        id: 'purchasing',
        title: { en: 'Purchasing', th: 'การจัดซื้อ' },
        items: [
          {
            id: 'orders',
            title: { en: 'Purchase Orders', th: 'ใบสั่งซื้อ' },
            path: '/procurement/orders',
            icon: 'ShoppingCart',
            badgeKey: 'badge:orders',
            requiredPermission: { action: 'update', subject: 'PurchaseOrder' },
          },
          {
            id: 'suppliers',
            title: { en: 'Suppliers', th: 'ผู้ขาย' },
            path: '/procurement/suppliers',
            icon: 'Truck',
          },
        ],
      },
    ],
  },
  analytics: {
    id: 'analytics',
    code: 'analytics',
    title: { en: 'Analytics', th: 'วิเคราะห์' },
    icon: 'BarChart3',
    defaultPath: '/analytics/revenue',
    shortcut: 'alt+8',
    sections: [
      {
        id: 'insights',
        title: { en: 'Insights', th: 'ข้อมูลเชิงลึก' },
        items: [
          {
            id: 'revenue',
            title: { en: 'Revenue', th: 'รายได้' },
            path: '/analytics/revenue',
            icon: 'LineChart',
          },
          {
            id: 'cohorts',
            title: { en: 'Cohorts', th: 'กลุ่มลูกค้า' },
            path: '/analytics/cohorts',
            icon: 'PieChart',
            requiredPermission: { action: 'export', subject: 'Report' },
          },
          {
            id: 'forecast',
            title: { en: 'Forecast', th: 'พยากรณ์' },
            path: '/analytics/forecast',
            icon: 'TrendingUp',
            featureFlag: 'ai_copilot',
          },
        ],
      },
    ],
  },
  reports: {
    id: 'reports',
    code: 'reports',
    title: { en: 'Reports', th: 'รายงาน' },
    icon: 'FileText',
    defaultPath: '/reports/finance',
    shortcut: 'alt+9',
    sections: [
      {
        id: 'library',
        title: { en: 'Library', th: 'คลังรายงาน' },
        items: [
          {
            id: 'finance',
            title: { en: 'Finance Pack', th: 'ชุดรายงานการเงิน' },
            path: '/reports/finance',
            icon: 'FileText',
          },
          {
            id: 'tax',
            title: { en: 'Tax Filings', th: 'การยื่นภาษี' },
            path: '/reports/tax',
            icon: 'Receipt',
          },
          {
            id: 'stock',
            title: { en: 'Stock Reports', th: 'รายงานสินค้า' },
            path: '/reports/stock',
            icon: 'Package',
          },
        ],
      },
    ],
  },
  workflows: {
    id: 'workflows',
    code: 'workflows',
    title: { en: 'Workflows', th: 'เวิร์กโฟลว์' },
    icon: 'Workflow',
    defaultPath: '/workflows/definitions',
    sections: [
      {
        id: 'common',
        title: { en: 'Common', th: 'ทั่วไป' },
        items: [
          {
            id: 'definitions',
            title: { en: 'Definitions', th: 'คำนิยาม' },
            path: '/workflows/definitions',
            icon: 'GitBranch',
            description: 'Author, version and publish the workflow definitions.',
          },
          {
            id: 'running',
            title: { en: 'Running', th: 'กำลังทำงาน' },
            path: '/workflows/running',
            icon: 'CirclePlay',
            description: 'Monitor live workflow instances, stages and bottlenecks.',
          },
        ],
      },
      {
        id: 'admin',
        title: { en: 'Admin', th: 'ผู้ดูแลระบบ' },
        items: [
          {
            id: 'labels',
            title: { en: 'Labels', th: 'ป้ายกำกับ' },
            path: '/workflows/labels',
            icon: 'Tags',
            description: 'Manage the label taxonomy applied to definitions and runs.',
          },
          {
            id: 'assignment',
            title: { en: 'Assignment', th: 'การมอบหมาย' },
            path: '/workflows/assignment',
            icon: 'UserCheck',
            description: 'Route steps to the right person, team or queue.',
          },
        ],
      },
    ],
  },
  organization: {
    id: 'organization',
    code: 'organization',
    title: { en: 'Organization', th: 'โครงสร้างองค์กร' },
    icon: 'Building2',
    defaultPath: '/organization/org-chart',
    sections: [
      {
        id: 'common',
        title: { en: 'Common', th: 'ทั่วไป' },
        items: [
          {
            id: 'org-chart',
            title: { en: 'Organization Chart', th: 'ผังโครงสร้างองค์กร' },
            path: '/organization/org-chart',
            icon: 'GitBranch',
            description:
              'Interactive React Flow chart of organization units, position trees, dotted lines, and staffing.',
          },
        ],
      },
      {
        id: 'structure',
        title: { en: "Structure", th: 'โครงสร้าง' },
        items: [
          {
            id: 'legal-entities',
            title: { en: 'Legal Entities', th: 'นิติบุคคล' },
            path: '/organization/legal-entities',
            icon: 'Building2',
            description: 'Manage tenant legal entities, profiles, and tax branches.',
          },
          {
            id: 'organization-units',
            title: { en: 'Organization Units', th: 'หน่วยงาน' },
            path: '/organization/organization-units',
            icon: 'Network',
            description: 'Manage organization hierarchy, managers, and default cost centers.',
          },
          {
            id: 'cost-centers',
            title: { en: 'Cost Centers', th: 'ศูนย์ต้นทุน' },
            path: '/organization/cost-centers',
            icon: 'Landmark',
            description: 'Manage cost centers grouped by legal entity and function type.',
          }
        ]
      },
      {
        id: 'jobs-positions',
        title: { en: 'Jobs & Positions', th: 'งาน & ตำแหน่ง' },
        items: [
          {
            id: 'position-delegations',
            title: { en: 'Position Delegations', th: 'การมอบอำนาจตำแหน่ง' },
            path: '/organization/position-delegations',
            icon: 'ArrowLeftRight',
            description: 'Manage approval and authority delegations between positions.',
          },
          {
            id: 'jobs',
            title: { en: 'Jobs', th: 'ตำแหน่งงาน' },
            path: '/organization/jobs',
            icon: 'Briefcase',
            description: 'Manage tenant jobs linked to job families and default grades.',
          },
          {
            id: 'positions',
            title: { en: 'Positions', th: 'ตำแหน่ง' },
            path: '/organization/positions',
            icon: 'UserCheck',
            description: 'Manage positions, reporting lines, and headcount.',
          }
        ],
      },
      {
        id: 'configuration',
        title: { en: 'Configuration', th: 'การกำหนดค่า' },
        items: [
          {
            id: 'unit-types',
            title: { en: 'Organization Unit Types', th: 'ประเภทหน่วยงาน' },
            path: '/organization/unit-types',
            icon: 'Layers',
            description: 'Define organization unit types and hierarchy levels.',
          },
          {
            id: 'job-grades',
            title: { en: 'Job Grades', th: 'ระดับงาน' },
            path: '/organization/job-grades',
            icon: 'Award',
            description: 'Define job grades, rank orders, and level categories.',
          },
          {
            id: 'job-families',
            title: { en: 'Job Families', th: 'กลุ่มงาน' },
            path: '/organization/job-families',
            icon: 'FolderTree',
            description: 'Define job family categories used across jobs.',
          },
          {
            id: 'document-types',
            title: { en: 'Document Types', th: 'ประเภทเอกสาร' },
            path: '/organization/document-types',
            icon: 'FileText',
            description: 'Reference list of document types for delegation scopes.',
          },
        ],
      },
    ],
  },
  settings: {
    id: 'settings',
    code: 'settings',
    title: { en: 'Settings', th: 'ตั้งค่า' },
    icon: 'Settings',
    defaultPath: '/settings/preferences',
    sections: [
      {
        id: 'workspace',
        title: { en: 'Workspace', th: 'พื้นที่ทำงาน' },
        items: [
          {
            id: 'preferences',
            title: { en: 'Preferences', th: 'การตั้งค่า' },
            path: '/settings/preferences',
            icon: 'SlidersHorizontal',
          },
          {
            id: 'branding',
            title: { en: 'Branding', th: 'แบรนด์' },
            path: '/settings/branding',
            icon: 'Sparkles',
          },
        ],
      },
      {
        id: 'access',
        title: { en: 'Access', th: 'การเข้าถึง' },
        items: [
          {
            id: 'roles',
            title: { en: 'Roles & Permissions', th: 'บทบาทและสิทธิ์' },
            path: '/settings/roles',
            icon: 'ShieldCheck',
            requiredPermission: { action: 'manage', subject: 'Role' },
          },
          {
            id: 'audit',
            title: { en: 'Audit Log', th: 'บันทึกการตรวจสอบ' },
            path: '/settings/audit',
            icon: 'Database',
            requiredPermission: { action: 'manage', subject: 'Role' },
          },
        ],
      },
    ],
  },
  admin: {
    id: 'admin',
    code: 'admin',
    title: { en: 'Admin Console', th: 'คอนโซลผู้ดูแล' },
    icon: 'ShieldCheck',
    defaultPath: '/admin/tenants',
    featureFlag: 'admin_console',
    requiredPermission: { action: 'manage', subject: 'Tenant' },
    sections: [
      {
        id: 'platform',
        title: { en: 'Platform', th: 'แพลตฟอร์ม' },
        items: [
          {
            id: 'tenants',
            title: { en: 'Tenants', th: 'องค์กร' },
            path: '/admin/tenants',
            icon: 'Building2',
          },
          {
            id: 'flags',
            title: { en: 'Feature Flags', th: 'แฟล็กฟีเจอร์' },
            path: '/admin/flags',
            icon: 'Bolt',
          },
        ],
      },
    ],
  },
};

const MODULE_GROUPS: Record<keyof SystemModulesResponse, string[]> = {
  primary: ['chat', 'hrm',],
  pinned: ['organization', 'workflows'],
  more: ['settings', 'admin', 'dashboard', 'sales', 'accounting', 'inventory', 'procurement', 'analytics', 'reports',],
};

const localizeText = (text: LText, language: AppLanguage): string =>
  language === 'th' ? text.th : text.en;

function localizeItem(item: LItem, language: AppLanguage): MenuItemDefinition {
  return {
    id: item.id,
    title: localizeText(item.title, language),
    path: item.path,
    icon: item.icon,
    badgeKey: item.badgeKey,
    shortcut: item.shortcut,
    description: item.description,
    requiredPermission: item.requiredPermission,
    featureFlag: item.featureFlag,
    contextActions: item.contextActions ?? ALL_CONTEXT_ACTIONS,
  };
}

function localizeSection(section: LSection, language: AppLanguage): MenuSectionDefinition {
  return {
    id: section.id,
    title: section.title ? localizeText(section.title, language) : undefined,
    items: section.items.map((item) => localizeItem(item, language)),
  };
}

function localizeModule(module: LModule, language: AppLanguage): ModuleDefinition {
  return {
    id: module.id,
    code: module.code,
    title: localizeText(module.title, language),
    icon: module.icon,
    defaultPath: module.defaultPath,
    shortcut: module.shortcut,
    hideSecondaryNav: module.hideSecondaryNav,
    requiredPermission: module.requiredPermission,
    featureFlag: module.featureFlag,
    widget: module.widget,
    sections: module.sections.map((section) => localizeSection(section, language)),
  };
}

export function buildSystemModules(language: AppLanguage): SystemModulesResponse {
  const build = (ids: string[]): ModuleDefinition[] =>
    ids
      .map((id) => MODULE_BLUEPRINT[id])
      .filter((module): module is LModule => Boolean(module))
      .map((module) => localizeModule(module, language));

  return {
    primary: build(MODULE_GROUPS.primary),
    pinned: build(MODULE_GROUPS.pinned),
    more: build(MODULE_GROUPS.more),
  };
}

export function buildAllModules(language: AppLanguage): ModuleDefinition[] {
  const grouped = buildSystemModules(language);
  return [...grouped.primary, ...grouped.pinned, ...grouped.more];
}

/* ------------------------------------------------------------------ *
 * Tenancy & branding
 * ------------------------------------------------------------------ */

const TENANT_SUMMARIES: TenantSummary[] = [
  { id: 'buzmag-hq', name: 'BuzMag HQ', slug: 'buzmag-hq', plan: 'Enterprise', region: 'Singapore' },
  { id: 'northwind-retail', name: 'Northwind Retail', slug: 'northwind-retail', plan: 'Growth', region: 'Bangkok' },
  { id: 'sahara-logistics', name: 'Sahara Logistics', slug: 'sahara-logistics', plan: 'Enterprise', region: 'Dubai' },
];

export const TENANT_FIXTURES: Record<string, TenantConfig> = {
  'buzmag-hq': {
    tenant: TENANT_SUMMARIES[0],
    availableTenants: TENANT_SUMMARIES,
    theme: {
      primaryColor: '#4f46e5',
      accentColor: '#0ea5e9',
      cssVars: { '--chart-1': '#6366f1', '--chart-2': '#0ea5e9', '--chart-3': '#10b981' },
    },
    mode: 'light',
    density: 'normal',
    defaultLanguage: 'en',
    productName: 'BuzMag',
    supportEmail: 'support@buzmag.io',
    fiscalYearLabel: 'FY2026',
  },
  'northwind-retail': {
    tenant: TENANT_SUMMARIES[1],
    availableTenants: TENANT_SUMMARIES,
    theme: {
      primaryColor: '#047857',
      accentColor: '#0d9488',
      cssVars: { '--chart-1': '#10b981', '--chart-2': '#14b8a6', '--chart-3': '#0ea5e9' },
    },
    mode: 'light',
    density: 'comfortable',
    defaultLanguage: 'th',
    productName: 'Northwind Workspace',
    supportEmail: 'ops@northwind.example',
    fiscalYearLabel: 'FY2026',
  },
  'sahara-logistics': {
    tenant: TENANT_SUMMARIES[2],
    availableTenants: TENANT_SUMMARIES,
    theme: {
      primaryColor: '#d97706',
      accentColor: '#ea580c',
      cssVars: { '--chart-1': '#f59e0b', '--chart-2': '#f97316', '--chart-3': '#eab308' },
    },
    mode: 'dark',
    density: 'compact',
    defaultLanguage: 'en',
    productName: 'Sahara Control',
    supportEmail: 'control@sahara.example',
    fiscalYearLabel: 'FY2027',
  },
};

export const DEFAULT_TENANT_ID = 'buzmag-hq';

export function resolveTenantConfig(tenantId: string | null): TenantConfig {
  return TENANT_FIXTURES[tenantId ?? DEFAULT_TENANT_ID] ?? TENANT_FIXTURES[DEFAULT_TENANT_ID];
}

export const TENANT_OPTIONS: TenantSummary[] = TENANT_SUMMARIES;

/* ------------------------------------------------------------------ *
 * Identity, roles & permissions
 * ------------------------------------------------------------------ */

export const ROLE_PERMISSIONS: Record<DemoRole, PermissionRule[]> = {
  admin: [{ action: 'manage', subject: 'all' }],
  controller: [
    { action: 'read', subject: 'all' },
    { action: 'update', subject: 'PurchaseOrder' },
    { action: 'approve', subject: 'Invoice' },
    { action: 'approve', subject: 'Leave' },
    { action: 'export', subject: 'Report' },
    { action: 'execute', subject: 'Workflow' },
    { action: 'create', subject: 'Chat' },
    { action: 'update', subject: 'Chat' },
    { action: 'delete', subject: 'Chat' },
  ],
  viewer: [
    { action: 'read', subject: 'Dashboard' },
    { action: 'read', subject: 'Chat' },
    { action: 'create', subject: 'Chat' },
    { action: 'read', subject: 'Invoice' },
    { action: 'read', subject: 'Stock' },
    { action: 'read', subject: 'Employee' },
    { action: 'read', subject: 'Employment' },
    { action: 'read', subject: 'Contract' },
    { action: 'read', subject: 'Report' },
    { action: 'read', subject: 'PurchaseOrder' },
    { action: 'read', subject: 'Workflow' },
  ],
};

export const ROLE_FEATURE_FLAGS: Record<DemoRole, string[]> = {
  admin: ['admin_console', 'ai_copilot', 'po_workflow_v2'],
  controller: ['ai_copilot', 'po_workflow_v2'],
  viewer: [],
};

export const IMPERSONATION_PERSONAS: Record<
  string,
  Omit<ImpersonationContext, 'startedAt' | 'reason' | 'tenantId'>
> = {
  'usr_sarah': {
    userId: 'usr_sarah',
    userName: 'Sarah Jenkins',
    userEmail: 'sarah.jenkins@globalretail.example',
    jobTitle: 'Regional Finance Lead',
    tenantName: 'Global Retail',
  },
  'usr_david': {
    userId: 'usr_david',
    userName: 'David Chen',
    userEmail: 'david.chen@globalretail.example',
    jobTitle: 'Inventory Controller',
    tenantName: 'Global Retail',
  },
};

const IMPERSONATION_REASON = 'Support case #4821 — reconciling AR aging export';

export interface ProfileBuildInput {
  language: AppLanguage;
  role: DemoRole;
  impersonatedUserId: string | null;
  tenantId: string;
}

export function buildMockProfile(input: ProfileBuildInput): UserProfile {
  const base: UserProfile = {
    id: 'usr_alex',
    name: 'Alex Morgan',
    email: 'alex.morgan@buzmag.io',
    jobTitle: 'Operations Director',
    department: 'Operations',
    language: input.language,
    permissions: ROLE_PERMISSIONS[input.role],
    featureFlags: ROLE_FEATURE_FLAGS[input.role],
    impersonation: null,
  };

  if (!input.impersonatedUserId) {
    return base;
  }

  const persona = IMPERSONATION_PERSONAS[input.impersonatedUserId] ?? IMPERSONATION_PERSONAS['usr_sarah'];

  return {
    id: 'usr_alex',
    name: 'Alex Morgan',
    email: 'alex.morgan@buzmag.io',
    jobTitle: 'Operations Director',
    department: 'Operations',
    language: input.language,
    permissions: ROLE_PERMISSIONS.viewer,
    featureFlags: [],
    impersonation: {
      userId: persona.userId,
      userName: persona.userName,
      userEmail: persona.userEmail,
      jobTitle: persona.jobTitle,
      tenantId: input.tenantId,
      tenantName: persona.tenantName,
      startedAt: new Date(Date.now() - 240000).toISOString(),
      reason: IMPERSONATION_REASON,
    },
  };
}

/* ------------------------------------------------------------------ *
 * Notifications & badges
 * ------------------------------------------------------------------ */

export const INITIAL_BADGES: Record<string, number> = {
  'badge:chat': 3,
  'badge:invoices': 3,
  'badge:leave': 2,
  'badge:orders': 1,
  'badge:tasks': 4,
  'badge:quotes': 1,
};

export function buildMockNotifications(tenantId: string, language: AppLanguage): NotificationItem[] {
  const ago = (minutes: number): string => new Date(Date.now() - minutes * 60000).toISOString();
  const th = language === 'th';

  return [
    {
      id: 'ntf-01',
      kind: 'billing',
      title: th ? 'ใบแจ้งหนี้ INV-2026-0148 เกินกำหนดแล้ว' : 'Invoice INV-2026-0148 is overdue',
      body: th
        ? 'ลูกค้า Siam Distribution ค้างชำระ ฿184,500 มาแล้ว 6 วัน'
        : 'Siam Distribution has ฿184,500 outstanding for 6 days.',
      createdAt: ago(12),
      read: false,
      href: '/accounting/invoices?tab=overdue&inspectId=INV-2026-0148',
    },
    {
      id: 'ntf-02',
      kind: 'approval',
      title: th ? 'มีใบสั่งซื้อ 3 ใบรอการอนุมัติ' : '3 purchase orders await approval',
      body: th ? 'ยอดรวม ฿412,900 · จัดส่งภายในสัปดาห์นี้' : 'Combined value ฿412,900 · delivery this week.',
      createdAt: ago(38),
      read: false,
      href: '/procurement/orders?tab=pending',
    },
    {
      id: 'ntf-03',
      kind: 'inventory',
      title: th ? 'คลังจาการ์ตาใช้ความจุเกิน 82%' : 'Jakarta warehouse crossed 82% capacity',
      body: th ? 'แนะนำให้โอนสินค้าไปคลังบันดุง' : 'Consider transferring volume to Bandung DC.',
      createdAt: ago(95),
      read: false,
      href: '/inventory/capacity',
    },
    {
      id: 'ntf-04',
      kind: 'people',
      title: th ? 'รอบเงินเดือนตุลาคมเสร็จสิ้น' : 'October payroll run completed',
      body: th ? 'จ่ายให้พนักงาน 248 คน รวม ฿12.4M' : '248 employees paid · ฿12.4M total.',
      createdAt: ago(320),
      read: true,
      href: '/hrm/payroll',
    },
    {
      id: 'ntf-05',
      kind: 'system',
      title: th ? 'เผยแพร่แบรนด์องค์กรใหม่แล้ว' : 'New tenant branding published',
      body: th
        ? 'ทีมดีไซน์อัปเดตชุดสีหลักของพื้นที่ทำงาน ' + tenantId
        : 'The design team updated the workspace palette for ' + tenantId + '.',
      createdAt: ago(640),
      read: true,
      href: '/settings/branding',
    },
    {
      id: 'ntf-06',
      kind: 'people',
      title: th ? 'คำขอลาจาก Narin S.' : 'Leave request from Narin S.',
      body: th ? 'ลาพักร้อน 14–18 พ.ย. (5 วัน)' : 'Annual leave · 14–18 Nov (5 days).',
      createdAt: ago(1300),
      read: true,
      href: '/hrm/leave?tab=pending',
    },
  ];
}

export const DEMO_ROLES: DemoRole[] = ['admin', 'controller', 'viewer'];
