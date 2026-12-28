import { describe, expect, it } from "vitest"
import { FALLBACK_BRAND_LOGOS, FALLBACK_BRAND_NAME } from "@/adapters/tenant-logo-adapter"
import { resolveLogoAsset, tenantLogoQueryKeys } from "@/hooks/use-tenant-logo-query"

describe("tenantLogoQueryKeys", () => {
  it("scopes cache keys by tenantId and uses 'default' when omitted", () => {
    expect(tenantLogoQueryKeys.all).toEqual(["tenant", "logo"])
    expect(tenantLogoQueryKeys.byTenant()).toEqual(["tenant", "logo", "default"])
    expect(tenantLogoQueryKeys.byTenant("t-1")).toEqual(["tenant", "logo", "t-1"])
    expect(tenantLogoQueryKeys.byTenant("t-1")).not.toEqual(tenantLogoQueryKeys.byTenant("t-2"))
  })

  it("normalizes empty or whitespace-only tenantId to 'default'", () => {
    expect(tenantLogoQueryKeys.byTenant("")).toEqual(["tenant", "logo", "default"])
    expect(tenantLogoQueryKeys.byTenant("   ")).toEqual(["tenant", "logo", "default"])
  })
})

describe("resolveLogoAsset", () => {
  it("returns fallback when config is missing, non-premium, or tenant logo is disabled", () => {
    const expectedFallback = {
      src: FALLBACK_BRAND_LOGOS.wordmark,
      alt: FALLBACK_BRAND_NAME,
      isFallback: true,
      isMonochrome: true,
    }

    expect(resolveLogoAsset({ variant: "wordmark", preferLightArtwork: false })).toEqual(
      expectedFallback
    )
    expect(
      resolveLogoAsset({
        variant: "wordmark",
        preferLightArtwork: false,
        config: {
          isPremiumBranding: false,
          brandName: "Acme",
          variants: { wordmark: "https://cdn.example.com/acme.png" },
        },
      })
    ).toEqual(expectedFallback)
    expect(
      resolveLogoAsset({
        variant: "wordmark",
        preferLightArtwork: false,
        disableTenantLogo: true,
        config: {
          isPremiumBranding: true,
          brandName: "Acme",
          variants: { wordmark: "https://cdn.example.com/acme.png" },
        },
      })
    ).toEqual(expectedFallback)
  })

  it("returns trimmed custom string URL with monochrome defaulting to false", () => {
    expect(
      resolveLogoAsset({
        variant: "icon",
        preferLightArtwork: false,
        config: {
          isPremiumBranding: true,
          brandName: "Acme Corp",
          variants: { icon: "  https://cdn.example.com/icon.svg  " },
        },
      })
    ).toEqual({
      src: "https://cdn.example.com/icon.svg",
      alt: "Acme Corp",
      isFallback: false,
      isMonochrome: false,
    })
  })

  it("selects dark artwork when preferLightArtwork is true and light artwork when false", () => {
    const config = {
      isPremiumBranding: true,
      brandName: "Acme",
      monochrome: true,
      variants: {
        horizontal: {
          light: "https://cdn.example.com/light.png",
          dark: "https://cdn.example.com/dark.png",
        },
      },
    }

    expect(
      resolveLogoAsset({
        variant: "horizontal",
        preferLightArtwork: true,
        config,
      }).src
    ).toBe("https://cdn.example.com/dark.png")
    expect(
      resolveLogoAsset({
        variant: "horizontal",
        preferLightArtwork: false,
        config,
      }).src
    ).toBe("https://cdn.example.com/light.png")
  })

  it("falls back to fallback brand logo for missing, null, or whitespace-only variant URLs", () => {
    for (const badSource of [null, undefined, "", "   "]) {
      const result = resolveLogoAsset({
        variant: "stacked",
        preferLightArtwork: false,
        config: {
          isPremiumBranding: true,
          variants: { stacked: badSource },
        },
      })
      expect(result.isFallback).toBe(true)
      expect(result.src).toBe(FALLBACK_BRAND_LOGOS.stacked)
    }
  })

  it("falls back to the opposite theme URL when the preferred URL is empty or whitespace-only", () => {
    const darkBlank = resolveLogoAsset({
      variant: "horizontal",
      preferLightArtwork: true,
      config: {
        isPremiumBranding: true,
        brandName: "Acme",
        variants: {
          horizontal: {
            dark: "   ",
            light: "https://cdn.example.com/light.png",
          },
        },
      },
    })
    expect(darkBlank.isFallback).toBe(false)
    expect(darkBlank.src).toBe("https://cdn.example.com/light.png")

    const lightBlank = resolveLogoAsset({
      variant: "horizontal",
      preferLightArtwork: false,
      config: {
        isPremiumBranding: true,
        brandName: "Acme",
        variants: {
          horizontal: {
            light: "",
            dark: "https://cdn.example.com/dark.png",
          },
        },
      },
    })
    expect(lightBlank.isFallback).toBe(false)
    expect(lightBlank.src).toBe("https://cdn.example.com/dark.png")
  })

  it("falls back to default brand name when config.brandName is empty or whitespace-only", () => {
    const result = resolveLogoAsset({
      variant: "icon",
      preferLightArtwork: false,
      config: {
        isPremiumBranding: true,
        brandName: "   ",
        variants: { icon: "https://cdn.example.com/icon.png" },
      },
    })
    expect(result.alt).toBe(FALLBACK_BRAND_NAME)
  })

  it("rejects dangerous javascript: URLs from tenant logo config", () => {
    const result = resolveLogoAsset({
      variant: "icon",
      preferLightArtwork: false,
      config: {
        isPremiumBranding: true,
        brandName: "Evil",
        variants: { icon: "javascript:alert(1)" },
      },
    })
    expect(result.isFallback).toBe(true)
    expect(result.src).toBe(FALLBACK_BRAND_LOGOS.icon)
  })
})
