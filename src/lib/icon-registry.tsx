import type { ComponentType } from "react"
import {
  ActivityIcon,
  ArchiveIcon,
  BarChart3Icon,
  BellIcon,
  BoxIcon,
  BriefcaseIcon,
  Building2Icon,
  CalendarIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  FolderIcon,
  GitBranchIcon,
  GlobeIcon,
  HandshakeIcon,
  InboxIcon,
  KeyIcon,
  LayersIcon,
  LayoutGridIcon,
  LifeBuoyIcon,
  LockIcon,
  MessageSquareIcon,
  PackageIcon,
  PlayIcon,
  PlugIcon,
  SettingsIcon,
  ShieldIcon,
  SparklesIcon,
  TagIcon,
  UserCheckIcon,
  UsersIcon,
  WalletIcon,
  WorkflowIcon,
} from "lucide-react"
import type { IconName } from "@/adapters/types"

const ICON_MAP: Record<IconName, ComponentType<{ className?: string }>> = {
  "message-square": MessageSquareIcon,
  users: UsersIcon,
  "building-2": Building2Icon,
  workflow: WorkflowIcon,
  "git-branch": GitBranchIcon,
  play: PlayIcon,
  tag: TagIcon,
  "user-check": UserCheckIcon,
  settings: SettingsIcon,
  shield: ShieldIcon,
  "layout-grid": LayoutGridIcon,
  handshake: HandshakeIcon,
  package: PackageIcon,
  wallet: WalletIcon,
  "bar-chart-3": BarChart3Icon,
  "life-buoy": LifeBuoyIcon,
  plug: PlugIcon,
  "file-text": FileTextIcon,
  folder: FolderIcon,
  lock: LockIcon,
  bell: BellIcon,
  key: KeyIcon,
  layers: LayersIcon,
  activity: ActivityIcon,
  globe: GlobeIcon,
  briefcase: BriefcaseIcon,
  calendar: CalendarIcon,
  "check-circle": CheckCircle2Icon,
  clock: ClockIcon,
  inbox: InboxIcon,
  archive: ArchiveIcon,
  sparkles: SparklesIcon,
}

export function AppIcon({
  name,
  className,
}: Readonly<{
  name?: IconName
  className?: string
}>) {
  const IconComponent = name ? (ICON_MAP[name] ?? BoxIcon) : BoxIcon
  return <IconComponent className={className} />
}
