// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { FALLBACK_BRAND_LOGOS, type TenantLogoConfig } from "@/adapters/tenant-logo-adapter"
import { ThemeContext, type ThemeContextValue } from "@/components/theme-context"
import type * as TenantLogoQueryModule from "@/hooks/use-tenant-logo-query"
import { createQueryWrapper } from "@/test/utils"

const LIGHT_THEME_VALUE: ThemeContextValue = {
  theme: "light",
  setTheme: vi.fn(),
  toggleTheme: vi.fn(),
}

const DARK_THEME_VALUE: ThemeContextValue = {
  theme: "dark",
  setTheme: vi.fn(),
  toggleTheme: vi.fn(),
}

const useTenantLogoQueryMock = vi.fn<
  (options?: { tenantId?: string; enabled?: boolean }) => {
    data: TenantLogoConfig | undefined
  }
>()

vi.mock("@/hooks/use-tenant-logo-query", async (importOriginal) => {
  const actual = await importOriginal<typeof TenantLogoQueryModule>()
  return {
    ...actual,
    useTenantLogoQuery: (options?: { tenantId?: string; enabled?: boolean }) =>
      useTenantLogoQueryMock(options),
  }
})

import { BrandLogo } from "@/components/brand/brand-logo"

function renderLogo(ui: React.ReactElement, theme: "light" | "dark" | null = "light") {
  const Wrapper = createQueryWrapper()
  if (theme === null) {
    return render(<Wrapper>{ui}</Wrapper>)
  }
  const themeValue = theme === "dark" ? DARK_THEME_VALUE : LIGHT_THEME_VALUE
  return render(
    <Wrapper>
      <ThemeContext.Provider value={themeValue}>{ui}</ThemeContext.Provider>
    </Wrapper>
  )
}

beforeEach(() => {
  useTenantLogoQueryMock.mockReturnValue({ data: undefined })
})

afterEach(() => {
  cleanup()
  useTenantLogoQueryMock.mockClear()
})

describe("BrandLogo", () => {
  it("renders bundled fallback logo and works without ThemeProvider", () => {
    renderLogo(<BrandLogo variant="horizontal" />, null)

    const img = screen.getByRole("img", { name: "BuzMag" })
    expect(img).toHaveAttribute("src", FALLBACK_BRAND_LOGOS.horizontal)
    expect(img).toHaveClass("dark:invert")
  })

  it("renders custom premium tenant logo with brand name alt text", () => {
    useTenantLogoQueryMock.mockReturnValue({
      data: {
        isPremiumBranding: true,
        brandName: "Acme Corp",
        monochrome: false,
        variants: {
          icon: {
            light: "https://cdn.example.com/acme-light.png",
            dark: "https://cdn.example.com/acme-dark.png",
          },
        },
      },
    })

    renderLogo(<BrandLogo variant="icon" tenantId="tenant-1" />, "dark")

    const img = screen.getByRole("img", { name: "Acme Corp" })
    expect(img).toHaveAttribute("src", "https://cdn.example.com/acme-dark.png")
    expect(img).not.toHaveClass("dark:invert")
  })

  it("falls back to bundled logo and monochrome filter when custom image fails to load", () => {
    useTenantLogoQueryMock.mockReturnValue({
      data: {
        isPremiumBranding: true,
        brandName: "Broken Brand",
        monochrome: false,
        variants: {
          horizontal: "https://cdn.example.com/broken.png",
        },
      },
    })

    renderLogo(<BrandLogo variant="horizontal" tenantId="tenant-2" />, "light")

    const img = screen.getByRole("img", { name: "Broken Brand" })
    expect(img).toHaveAttribute("src", "https://cdn.example.com/broken.png")

    fireEvent.error(img)

    expect(img).toHaveAttribute("src", FALLBACK_BRAND_LOGOS.horizontal)
    expect(img).toHaveClass("dark:invert")
  })

  it("does not fail or loop when fallback image fires onError", () => {
    renderLogo(<BrandLogo variant="icon" disableTenantLogo />)

    const img = screen.getByRole("img", { name: "BuzMag" })
    expect(useTenantLogoQueryMock).toHaveBeenCalledWith({
      tenantId: undefined,
      enabled: false,
    })

    fireEvent.error(img)
    expect(img).toHaveAttribute("src", FALLBACK_BRAND_LOGOS.icon)
  })

  it("uses custom alt text override when provided", () => {
    renderLogo(<BrandLogo alt="Workspace Brand" surface="filled" tone="auto" />)

    const img = screen.getByRole("img", { name: "Workspace Brand" })
    expect(img).toHaveClass("invert")
    expect(img.parentElement).toHaveAttribute("data-surface", "filled")
  })
})
