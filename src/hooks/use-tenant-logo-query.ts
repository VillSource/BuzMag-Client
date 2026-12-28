import { useQuery } from "@tanstack/react-query"
import { tenantLogoAdapter } from "@/adapters"
import {
  FALLBACK_BRAND_LOGOS,
  FALLBACK_BRAND_NAME,
  FALLBACK_TENANT_LOGO_CONFIG,
  type LogoVariant,
  type TenantLogoConfig,
  type TenantLogoVariantSource,
} from "@/adapters/tenant-logo-adapter"
import { isSafeRootRelativeUrl } from "@/lib/safe-url"

export const tenantLogoQueryKeys = {
  all: ["tenant", "logo"] as const,
  byTenant: (tenantId?: string) => ["tenant", "logo", tenantId?.trim() || "default"] as const,
}

export interface UseTenantLogoQueryOptions {
  tenantId?: string
  enabled?: boolean
}

export function useTenantLogoQuery(options: UseTenantLogoQueryOptions = {}) {
  const { enabled = true } = options
  const tenantId = options.tenantId?.trim()

  return useQuery({
    queryKey: tenantLogoQueryKeys.byTenant(tenantId),
    queryFn: () => tenantLogoAdapter.getTenantLogo(tenantId),
    enabled: enabled && Boolean(tenantId),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    placeholderData: FALLBACK_TENANT_LOGO_CONFIG,
  })
}

export interface ResolvedLogoAsset {
  src: string
  alt: string
  isFallback: boolean
  isMonochrome: boolean
}

export interface ResolveLogoAssetOptions {
  variant: LogoVariant
  preferLightArtwork: boolean
  config?: TenantLogoConfig
  disableTenantLogo?: boolean
}

function readLogoUrl(value: string | null | undefined): string | null {
  const url = value?.trim()
  if (!url) return null
  if (/^https?:\/\//i.test(url) && URL.canParse(url)) return url
  return isSafeRootRelativeUrl(url) ? url : null
}

function pickVariantUrl(
  source: TenantLogoVariantSource | undefined,
  preferLightArtwork: boolean
): string | null {
  if (!source) {
    return null
  }
  if (typeof source === "string") {
    return readLogoUrl(source)
  }
  const [preferred, alternate] = preferLightArtwork
    ? [source.dark, source.light]
    : [source.light, source.dark]
  return readLogoUrl(preferred) ?? readLogoUrl(alternate)
}

export function resolveLogoAsset(options: ResolveLogoAssetOptions): ResolvedLogoAsset {
  const { variant, preferLightArtwork, config, disableTenantLogo } = options
  const fallback: ResolvedLogoAsset = {
    src: FALLBACK_BRAND_LOGOS[variant],
    alt: FALLBACK_BRAND_NAME,
    isFallback: true,
    isMonochrome: true,
  }

  if (disableTenantLogo || !config?.isPremiumBranding) {
    return fallback
  }

  const customSrc = pickVariantUrl(config.variants?.[variant], preferLightArtwork)
  if (!customSrc) {
    return fallback
  }

  return {
    src: customSrc,
    alt: config.brandName?.trim() || FALLBACK_BRAND_NAME,
    isFallback: false,
    isMonochrome: Boolean(config.monochrome),
  }
}
