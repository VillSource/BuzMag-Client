import * as React from "react"
import {
  FALLBACK_BRAND_LOGOS,
  type LogoVariant,
} from "@/adapters/tenant-logo-adapter"
import {
  getLogoContainerClassName,
  getLogoImageSizeClass,
  getMonochromeFilterClass,
  resolvePreferLightArtwork,
  type LogoShape,
  type LogoSize,
  type LogoSurface,
  type LogoTone,
} from "@/components/brand/brand-logo-styles"
import { ThemeContext } from "@/components/theme-context"
import {
  resolveLogoAsset,
  useTenantLogoQuery,
} from "@/hooks/use-tenant-logo-query"
import { cn } from "@/lib/utils"

export type { LogoShape, LogoSize, LogoSurface, LogoTone, LogoVariant }

export interface BrandLogoProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Which logo lockup variant to render. Defaults to `"horizontal"`. */
  variant?: LogoVariant
  /** Container background style. Use `"filled"` to match primary-filled brand badges. */
  surface?: LogoSurface
  /** Container corner radius when `surface` is not `"transparent"`. */
  shape?: LogoShape
  /** Size preset tuned per variant. */
  size?: LogoSize
  /**
   * Contrast mode for dark/light backgrounds:
   * - `"auto"` (default): adapts automatically to the app's light/dark theme and filled surface.
   * - `"light"`: dark ink artwork for light surfaces.
   * - `"dark"`: light ink artwork for dark surfaces.
   */
  tone?: LogoTone
  /** Tenant ID passed to `useTenantLogoQuery` for premium custom branding lookup. */
  tenantId?: string
  /** Accessible image alt text. Defaults to tenant brand name or `"BuzMag"`. */
  alt?: string
  /** Force the bundled BuzMag fallback logo without querying tenant branding. */
  disableTenantLogo?: boolean
  /** Optional classes applied directly to the inner `<img>` element. */
  imageClassName?: string
}

function resolveDisplayLogo(options: {
  variant: LogoVariant
  surface: LogoSurface
  tone: LogoTone
  appIsDark: boolean
  failedSrc: string | null
  config: ReturnType<typeof useTenantLogoQuery>["data"]
  disableTenantLogo: boolean
}) {
  const {
    variant,
    surface,
    tone,
    appIsDark,
    failedSrc,
    config,
    disableTenantLogo,
  } = options
  const isFilledPrimary = surface === "filled"
  const preferLightArtwork = resolvePreferLightArtwork(
    tone,
    appIsDark,
    isFilledPrimary
  )
  const resolved = resolveLogoAsset({
    variant,
    preferLightArtwork,
    config,
    disableTenantLogo,
  })
  const useErrorFallback = !resolved.isFallback && failedSrc === resolved.src
  const isMonochrome = useErrorFallback || resolved.isMonochrome

  return {
    src: useErrorFallback ? FALLBACK_BRAND_LOGOS[variant] : resolved.src,
    alt: resolved.alt,
    isFallback: resolved.isFallback,
    filterClass: isMonochrome
      ? getMonochromeFilterClass(tone, isFilledPrimary)
      : "",
  }
}

export function BrandLogo({
  variant = "horizontal",
  surface = "transparent",
  shape = "rounded",
  size = "md",
  tone = "auto",
  tenantId,
  alt,
  disableTenantLogo = false,
  className,
  imageClassName,
  ...props
}: Readonly<BrandLogoProps>) {
  const themeContext = React.useContext(ThemeContext)
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const { data: tenantLogoConfig } = useTenantLogoQuery({
    tenantId,
    enabled: !disableTenantLogo,
  })

  const display = resolveDisplayLogo({
    variant,
    surface,
    tone,
    appIsDark: themeContext?.theme === "dark",
    failedSrc,
    config: tenantLogoConfig,
    disableTenantLogo,
  })

  const handleImageError = () => {
    if (!display.isFallback) {
      setFailedSrc(display.src)
    }
  }

  return (
    <span
      data-slot="brand-logo"
      data-variant={variant}
      data-surface={surface}
      className={getLogoContainerClassName({
        variant,
        surface,
        shape,
        size,
        className,
      })}
      {...props}
    >
      <img
        src={display.src}
        alt={alt ?? display.alt}
        draggable={false}
        onError={handleImageError}
        className={cn(
          "pointer-events-none block max-w-full",
          getLogoImageSizeClass(variant, size),
          display.filterClass,
          imageClassName
        )}
      />
    </span>
  )
}
