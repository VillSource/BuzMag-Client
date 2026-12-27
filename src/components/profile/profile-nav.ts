import {
  BriefcaseIcon,
  KeyRoundIcon,
  LaptopIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UserIcon,
  WalletIcon,
} from "lucide-react"
import type { ComponentType } from "react"

export type ProfileSectionId =
  | "public-profile"
  | "employment"
  | "preferences"
  | "payroll"
  | "security"
  | "sessions"
  | "access"

export interface ProfileNavItem {
  id: ProfileSectionId
  label: string
  icon: ComponentType<{ className?: string }>
}

export interface ProfileNavGroup {
  label?: string
  items: ProfileNavItem[]
}

export const PROFILE_NAV_GROUPS: ProfileNavGroup[] = [
  {
    items: [
      { id: "public-profile", label: "Public profile", icon: UserIcon },
      { id: "employment", label: "Employment & org", icon: BriefcaseIcon },
      {
        id: "preferences",
        label: "Work & preferences",
        icon: SlidersHorizontalIcon,
      },
      { id: "payroll", label: "Payroll & tax", icon: WalletIcon },
    ],
  },
  {
    label: "Access",
    items: [
      { id: "security", label: "Password & auth", icon: KeyRoundIcon },
      { id: "sessions", label: "Sessions", icon: LaptopIcon },
      { id: "access", label: "Tenant & permissions", icon: ShieldCheckIcon },
    ],
  },
]

export { Building2Icon as PROFILE_HEADER_ICON } from "lucide-react"
