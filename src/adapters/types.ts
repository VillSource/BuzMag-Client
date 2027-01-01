export type IconName =
  | "message-square"
  | "users"
  | "building-2"
  | "workflow"
  | "git-branch"
  | "play"
  | "tag"
  | "user-check"
  | "settings"
  | "shield"
  | "layout-grid"
  | "handshake"
  | "package"
  | "wallet"
  | "bar-chart-3"
  | "life-buoy"
  | "plug"
  | "file-text"
  | "folder"
  | "lock"
  | "bell"
  | "key"
  | "layers"
  | "activity"
  | "globe"
  | "briefcase"
  | "calendar"
  | "check-circle"
  | "clock"
  | "inbox"
  | "archive"
  | "sparkles"

export type ModuleCategory = "workspace" | "pinned" | "more"

export interface TenantInfo {
  id: string
  name: string
  brandInitial: string
  authorizedModulesCount: number
}

export interface UserProfile {
  id: string
  name: string
  email: string
  initials: string
  role: string
  avatarUrl?: string
}

export interface ModuleMenuItem {
  id: string
  label: string
  icon?: IconName
  badgeCount?: number
  description?: string
}

export interface ModuleSection {
  id: string
  label: string
  defaultOpen?: boolean
  /**
   * Optional override controlling whether mobile section tabs render when this
   * section has only one item.
   */
  showMobileTabsWhenSingle?: boolean
  items: ModuleMenuItem[]
}

export interface ModuleConfig {
  id: string
  name: string
  icon: IconName
  category: ModuleCategory
  badgeCount?: number
  showInMobileDock?: boolean
  mobileDockOrder?: number
  /**
   * When true, the shell hides desktop secondary nav and mobile section dropdown/tabs,
   * giving the module full control of the workspace area (e.g. Chat module).
   */
  fullWorkspace?: boolean
  /**
   * Optional module-level override controlling whether mobile section tabs render
   * when the active section has only one item.
   */
  showMobileTabsWhenSingle?: boolean
  /** Optional custom route prefix (e.g. "/chat") */
  routePath?: string
  sections: ModuleSection[]
}

export interface NotificationItem {
  id: string
  title: string
  description: string
  timestamp: string
  read: boolean
  link?: string | null
  source?: string
  type?: string
  createdAtUtc?: string
  moduleId?: string
  menuId?: string
  actorInitials?: string
}

export interface SearchActionItem {
  id: string
  label: string
  group: string
  icon?: IconName
  shortcut?: string[]
  targetPath?: string
  actionType?: "toggle-theme" | "open-notifications"
}

export interface ShellUiConfig {
  /**
   * Whether mobile secondary navigation tabs should display when a section has
   * only a single menu item. Defaults to false.
   */
  showMobileTabsWhenSingle?: boolean
}

export interface ShellBootstrapData {
  tenant: TenantInfo
  user: UserProfile
  defaultModuleId: string
  uiConfig?: ShellUiConfig
  modules: ModuleConfig[]
  quickActions: SearchActionItem[]
}

export interface ChatParticipant {
  id: string
  name: string
  initials: string
  role: string
  online: boolean
  avatarUrl?: string
}

export interface ChatAttachmentItem {
  id: string
  title: string
  description: string
  kind: "file" | "image"
  size?: string
  url?: string
}

export interface ChatReaction {
  emoji: string
  count: number
  reactedByMe?: boolean
}

export interface ChatMessageItem {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  senderInitials: string
  isMe: boolean
  text: string
  timestamp: string
  dateGroup: string
  attachments?: ChatAttachmentItem[]
  reactions?: ChatReaction[]
  status?: "sent" | "delivered" | "read"
}

export interface ChatConversation {
  id: string
  title: string
  type: "direct" | "channel"
  subtitle: string
  initials: string
  online?: boolean
  unreadCount: number
  lastMessagePreview: string
  lastMessageAt: string
  participants: ChatParticipant[]
}
