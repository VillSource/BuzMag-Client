import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeftRight,
  BarChart3,
  Bolt,
  BookOpen,
  Boxes,
  Building2,
  Calculator,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  Database,
  Inbox,
  FileText,
  FolderKanban,
  Gauge,
  Handshake,
  Landmark,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LineChart,
  MapPin,
  Package,
  PieChart,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
  Truck,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { cn } from '@/core/utils/cn';

/** Backend modules reference Lucide icons by name; the shell resolves them here. */
const ICON_MAP: Record<string, LucideIcon> = {
  ArrowLeftRight,
  BarChart3,
  Bolt,
  BookOpen,
  Boxes,
  Building2,
  Calculator,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  Database,
  Inbox,
  FileText,
  FolderKanban,
  Gauge,
  Handshake,
  Landmark,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LineChart,
  MapPin,
  Package,
  PieChart,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
  Truck,
  UserCog,
  Users,
  Wallet,
};

interface ModuleIconProps {
  name?: string;
  className?: string;
  strokeWidth?: number;
}

export function ModuleIcon({ name, className, strokeWidth = 1.9 }: ModuleIconProps) {
  const Icon = (name ? ICON_MAP[name] : undefined) ?? LayoutGrid;
  return <Icon className={cn('size-4', className)} strokeWidth={strokeWidth} aria-hidden="true" />;
}
