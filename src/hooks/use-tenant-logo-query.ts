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

export const tenantLogoQueryKeys = {
  all: ["tenant", "logo"] as const,
  byTenant: (tenantId?: string) =>
    ["tenant", "logo", tenantId ?? "default"] as const,
}

export interface UseTenantLogoQueryOptions {
  tenantId?: string
  enabled?: boolean
}

export function useTenantLogoQuery(options: UseTenantLogoQueryOptions = {}) {
  const { tenantId, enabled = true } = options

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

function pickVariantUrl(
  source: TenantLogoVariantSource | undefined,
  preferLightArtwork: boolean
): string | null {
  if (!source) {
    return null
  }
  if (typeof source === "string") {
    const trimmed = source.trim()
    return trimmed.length > 0 ? trimmed : null
  }
  const preferred = preferLightArtwork
    ? (source.dark ?? source.light)
    : (source.light ?? source.dark)
  const trimmed = preferred?.trim() ?? ""
  return trimmed.length > 0 ? trimmed : null
}

export function resolveLogoAsset(
  options: ResolveLogoAssetOptions
): ResolvedLogoAsset {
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
    alt: config.brandName ?? FALLBACK_BRAND_NAME,
    isFallback: false,
    isMonochrome: Boolean(config.monochrome),
  }
}
