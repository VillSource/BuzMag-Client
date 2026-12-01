import { cva } from "class-variance-authority"
import type { LogoVariant } from "@/adapters/tenant-logo-adapter"
import { cn } from "@/lib/utils"

export type LogoSurface = "transparent" | "filled" | "muted" | "outline"
export type LogoShape = "rounded" | "pill" | "circle" | "square"
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl"
export type LogoTone = "auto" | "light" | "dark"

const containerVariants = cva(
  "inline-flex shrink-0 items-center justify-center select-none overflow-hidden",
  {
    variants: {
      surface: {
        transparent: "",
        filled: "bg-primary text-primary-foreground shadow-xs",
        muted: "bg-muted text-foreground",
        outline: "border border-border bg-background text-foreground shadow-xs",
      },
      shape: {
        rounded: "rounded-lg",
        pill: "rounded-full",
        circle: "rounded-full",
        square: "rounded-none",
      },
    },
    defaultVariants: {
      surface: "transparent",
      shape: "rounded",
    },
  }
)

const ICON_SURFACE_SIZE: Record<LogoSize, string> = {
  xs: "size-6 p-1",
  sm: "size-8 p-1.5",
  md: "size-10 p-2",
  lg: "size-12 p-2.5",
  xl: "size-14 p-2.5",
}

const ICON_PLAIN_SIZE: Record<LogoSize, string> = {
  xs: "size-5",
  sm: "size-6",
  md: "size-8",
  lg: "size-10",
  xl: "size-14",
}

const LOCKUP_SURFACE_PADDING: Record<LogoSize, string> = {
  xs: "px-2 py-1",
  sm: "px-2.5 py-1.5",
  md: "px-3 py-2",
  lg: "px-4 py-2.5",
  xl: "px-5 py-3",
}

const WIDE_IMAGE_HEIGHT: Record<LogoSize, string> = {
  xs: "h-5",
  sm: "h-6",
  md: "h-8",
  lg: "h-10",
  xl: "h-12",
}

const STACKED_IMAGE_HEIGHT: Record<LogoSize, string> = {
  xs: "h-8",
  sm: "h-11",
  md: "h-14",
  lg: "h-20",
  xl: "h-24",
}

function getContainerSizeClass(
  variant: LogoVariant,
  surface: LogoSurface,
  size: LogoSize
): string {
  if (variant === "icon") {
    return surface === "transparent"
      ? ICON_PLAIN_SIZE[size]
      : ICON_SURFACE_SIZE[size]
  }
  return surface === "transparent" ? "" : LOCKUP_SURFACE_PADDING[size]
}

export function getLogoContainerClassName(options: {
  variant: LogoVariant
  surface: LogoSurface
  shape: LogoShape
  size: LogoSize
  className?: string
}): string {
  const { variant, surface, shape, size, className } = options
  const isTransparent = surface === "transparent"
  return cn(
    containerVariants({
      surface,
      shape: isTransparent ? undefined : shape,
    }),
    isTransparent && "rounded-none",
    getContainerSizeClass(variant, surface, size),
    className
  )
}

export function getLogoImageSizeClass(
  variant: LogoVariant,
  size: LogoSize
): string {
  if (variant === "icon") {
    return "size-full object-contain"
  }
  const heightClass =
    variant === "stacked" ? STACKED_IMAGE_HEIGHT[size] : WIDE_IMAGE_HEIGHT[size]
  return cn(heightClass, "w-auto object-contain")
}

export function getMonochromeFilterClass(
  tone: LogoTone,
  isFilledPrimary: boolean
): string {
  if (tone === "dark") {
    return "invert"
  }
  if (tone === "light") {
    return "invert-0"
  }
  return isFilledPrimary ? "invert dark:invert-0" : "dark:invert"
}

export function resolvePreferLightArtwork(
  tone: LogoTone,
  appIsDark: boolean,
  isFilledPrimary: boolean
): boolean {
  if (tone === "dark") {
    return true
  }
  if (tone === "light") {
    return false
  }
  return isFilledPrimary ? !appIsDark : appIsDark
}
