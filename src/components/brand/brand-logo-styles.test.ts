import { describe, expect, it } from "vitest"
import {
  getLogoContainerClassName,
  getLogoImageSizeClass,
  getMonochromeFilterClass,
  resolvePreferLightArtwork,
} from "@/components/brand/brand-logo-styles"

describe("brand-logo-styles", () => {
  describe("getLogoContainerClassName", () => {
    it("applies icon plain size and forces rounded-none on transparent surface", () => {
      const result = getLogoContainerClassName({
        variant: "icon",
        surface: "transparent",
        shape: "pill",
        size: "md",
      })

      expect(result).toContain("size-8")
      expect(result).toContain("rounded-none")
      expect(result).not.toContain("rounded-full")
    })

    it("applies surface padding and shape for filled icon logo", () => {
      const result = getLogoContainerClassName({
        variant: "icon",
        surface: "filled",
        shape: "circle",
        size: "lg",
        className: "custom-cls",
      })

      expect(result).toContain("bg-primary")
      expect(result).toContain("rounded-full")
      expect(result).toContain("size-12")
      expect(result).toContain("p-2.5")
      expect(result).toContain("custom-cls")
    })

    it("applies lockup padding for non-icon variants on muted or outline surface", () => {
      const muted = getLogoContainerClassName({
        variant: "horizontal",
        surface: "muted",
        shape: "rounded",
        size: "sm",
      })
      const outline = getLogoContainerClassName({
        variant: "stacked",
        surface: "outline",
        shape: "square",
        size: "xl",
      })

      expect(muted).toContain("bg-muted")
      expect(muted).toContain("px-2.5")
      expect(muted).toContain("rounded-lg")
      expect(outline).toContain("border")
      expect(outline).toContain("px-5")
      expect(outline).toContain("rounded-none")
    })
  })

  describe("getLogoImageSizeClass", () => {
    it("returns full-size containment for icon variant", () => {
      expect(getLogoImageSizeClass("icon", "xs")).toBe("size-full object-contain")
    })

    it("returns stacked height for stacked variant", () => {
      expect(getLogoImageSizeClass("stacked", "md")).toBe("h-14 w-auto object-contain")
    })

    it("returns wide height for horizontal and wordmark variants", () => {
      expect(getLogoImageSizeClass("horizontal", "lg")).toBe("h-10 w-auto object-contain")
      expect(getLogoImageSizeClass("wordmark", "xs")).toBe("h-5 w-auto object-contain")
    })
  })

  describe("getMonochromeFilterClass", () => {
    it("returns explicit invert classes for dark and light tones", () => {
      expect(getMonochromeFilterClass("dark", false)).toBe("invert")
      expect(getMonochromeFilterClass("light", true)).toBe("invert-0")
    })

    it("returns responsive classes for auto tone based on surface fill", () => {
      expect(getMonochromeFilterClass("auto", true)).toBe("invert dark:invert-0")
      expect(getMonochromeFilterClass("auto", false)).toBe("dark:invert")
    })
  })

  describe("resolvePreferLightArtwork", () => {
    it("respects explicit tone overrides", () => {
      expect(resolvePreferLightArtwork("dark", false, false)).toBe(true)
      expect(resolvePreferLightArtwork("light", true, true)).toBe(false)
    })

    it("inverts preference on filled primary surface in auto mode", () => {
      expect(resolvePreferLightArtwork("auto", false, false)).toBe(false)
      expect(resolvePreferLightArtwork("auto", true, false)).toBe(true)
      expect(resolvePreferLightArtwork("auto", false, true)).toBe(true)
      expect(resolvePreferLightArtwork("auto", true, true)).toBe(false)
    })
  })
})
