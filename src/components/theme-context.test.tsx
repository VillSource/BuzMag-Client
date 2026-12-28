// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ThemeContext, type ThemeContextValue, useTheme } from "@/components/theme-context"

function ThemeConsumer() {
  const { theme } = useTheme()
  return <span data-testid="theme-value">{theme}</span>
}

const DARK_THEME_VALUE: ThemeContextValue = {
  theme: "dark",
  setTheme: vi.fn(),
  toggleTheme: vi.fn(),
}

afterEach(() => {
  cleanup()
})

describe("useTheme", () => {
  it("returns the provided theme context value", () => {
    render(
      <ThemeContext.Provider value={DARK_THEME_VALUE}>
        <ThemeConsumer />
      </ThemeContext.Provider>
    )

    expect(screen.getByTestId("theme-value")).toHaveTextContent("dark")
  })

  it("throws an explicit error when called outside ThemeProvider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<ThemeConsumer />)).toThrow("useTheme must be used within a ThemeProvider.")

    consoleError.mockRestore()
  })
})
