import { describe, expect, it } from "vitest"
import {
  FALLBACK_BRAND_LOGOS,
  FALLBACK_BRAND_NAME,
  FALLBACK_TENANT_LOGO_CONFIG,
  StaticTenantLogoAdapter,
  type ITenantLogoAdapter,
  type LogoVariant,
} from "@/adapters/tenant-logo-adapter"

const EXPECTED_VARIANTS: LogoVariant[] = [
  "icon",
  "wordmark",
  "stacked",
  "horizontal",
  "horizontal-tagline",
]

describe("adapters/tenant-logo-adapter", () => {
  it("provides valid root-relative asset paths for every logo variant", () => {
    for (const variant of EXPECTED_VARIANTS) {
      const url = FALLBACK_BRAND_LOGOS[variant]
      expect(typeof url).toBe("string")
      expect(url.startsWith("/logos/")).toBe(true)
      expect(url.endsWith(".png")).toBe(true)
    }
  })

  it("defines non-premium fallback config with brand name and monochrome flag", () => {
    expect(FALLBACK_TENANT_LOGO_CONFIG.isPremiumBranding).toBe(false)
    expect(FALLBACK_TENANT_LOGO_CONFIG.brandName).toBe(FALLBACK_BRAND_NAME)
    expect(FALLBACK_BRAND_NAME.trim().length).toBeGreaterThan(0)
    expect(FALLBACK_TENANT_LOGO_CONFIG.monochrome).toBe(true)
  })

  it("returns fallback config for missing, empty, or arbitrary tenant IDs without leaking mutation", async () => {
    const adapter: ITenantLogoAdapter = new StaticTenantLogoAdapter()
    const [withoutId, emptyId, customId] = await Promise.all([
      adapter.getTenantLogo(),
      adapter.getTenantLogo(""),
      adapter.getTenantLogo("tenant-xyz"),
    ])

    expect(withoutId).toEqual(FALLBACK_TENANT_LOGO_CONFIG)
    expect(emptyId).toEqual(FALLBACK_TENANT_LOGO_CONFIG)
    expect(customId).toEqual(FALLBACK_TENANT_LOGO_CONFIG)

    withoutId.brandName = "Mutated Brand"
    withoutId.isPremiumBranding = true

    const fresh = await adapter.getTenantLogo("tenant-xyz")
    expect(fresh.brandName).toBe(FALLBACK_BRAND_NAME)
    expect(fresh.isPremiumBranding).toBe(false)
  })
})
