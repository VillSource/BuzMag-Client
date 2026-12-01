export type LogoVariant =
  | "icon"
  | "wordmark"
  | "stacked"
  | "horizontal"
  | "horizontal-tagline"

export interface LogoThemeSources {
  /** Artwork URL intended for light surfaces (typically dark ink). */
  light?: string | null
  /** Artwork URL intended for dark surfaces (typically light ink). */
  dark?: string | null
}

export type TenantLogoVariantSource = string | LogoThemeSources | null

export interface TenantLogoConfig {
  /**
   * True when the tenant has an active premium subscription with custom branding enabled.
   * Non-premium tenants always render the default BuzMag fallback logos.
   */
  isPremiumBranding: boolean
  /** Brand display name used for accessible alt text when custom branding is active. */
  brandName?: string
  /**
   * Optional per-variant custom logo URLs provided by the tenant branding API.
   * Any variant omitted here falls back to the corresponding bundled BuzMag asset.
   */
  variants?: Partial<Record<LogoVariant, TenantLogoVariantSource>>
  /**
   * When true, custom logo assets are monochrome black artwork on a transparent
   * background and can invert automatically on dark or primary-filled surfaces.
   * Defaults to false so multi-color tenant logos are never inverted.
   */
  monochrome?: boolean
}

export const FALLBACK_BRAND_NAME = "BuzMag"

export const FALLBACK_BRAND_LOGOS: Readonly<Record<LogoVariant, string>> = {
  icon: "/logos/buzmag-icon.png",
  wordmark: "/logos/buzmag-wordmark.png",
  stacked: "/logos/buzmag-stacked.png",
  horizontal: "/logos/buzmag-horizontal.png",
  "horizontal-tagline": "/logos/buzmag-horizontal-tagline.png",
}

export const FALLBACK_TENANT_LOGO_CONFIG: TenantLogoConfig = {
  isPremiumBranding: false,
  brandName: FALLBACK_BRAND_NAME,
  monochrome: true,
}

/**
 * Adapter contract for fetching tenant branding / custom logo configuration.
 *
 * Phase 1 uses `StaticTenantLogoAdapter`, which returns the non-premium fallback
 * configuration so the bundled BuzMag logos in `public/logos/` are rendered.
 *
 * Next phase: implement `ApiTenantLogoAdapter` (calling the tenant branding API
 * or Kubb-generated client) and swap the singleton export in `src/adapters/index.ts`.
 */
export interface ITenantLogoAdapter {
  getTenantLogo(tenantId?: string): Promise<TenantLogoConfig>
}

export class StaticTenantLogoAdapter implements ITenantLogoAdapter {
  async getTenantLogo(): Promise<TenantLogoConfig> {
    return { ...FALLBACK_TENANT_LOGO_CONFIG }
  }
}
