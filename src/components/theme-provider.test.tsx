// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useTheme } from "@/components/theme-context"
import { ThemeProvider } from "@/components/theme-provider"

const STORAGE_KEY = "buzmag-theme"

function mockMatchMedia(matchesDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mql = {
    matches: matchesDark,
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((_event: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === "function") {
        listeners.add(listener as (event: MediaQueryListEvent) => void)
      }
    }),
    removeEventListener: vi.fn((_event: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === "function") {
        listeners.delete(listener as (event: MediaQueryListEvent) => void)
      }
    }),
    dispatchEvent: vi.fn(() => true),
  }
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => mql)
  )
  return { mql, listeners }
}

function ThemeControls() {
  const { theme, setTheme, toggleTheme } = useTheme()
  return (
    <div>
      <span data-testid="current-theme">{theme}</span>
      <button type="button" onClick={() => setTheme("dark")}>
        Set Dark
      </button>
      <button type="button" onClick={() => setTheme("light")}>
        Set Light
      </button>
      <button type="button" onClick={toggleTheme}>
        Toggle
      </button>
    </div>
  )
}

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.classList.remove("dark")
  mockMatchMedia(false)
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  document.documentElement.classList.remove("dark")
  vi.restoreAllMocks()
})

describe("ThemeProvider", () => {
  it("initializes to light mode when storage is empty and system prefers light", () => {
    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>
    )

    expect(screen.getByTestId("current-theme")).toHaveTextContent("light")
    expect(document.documentElement).not.toHaveClass("dark")
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("light")
  })

  it("initializes to dark mode when system prefers dark and storage is empty", () => {
    mockMatchMedia(true)

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>
    )

    expect(screen.getByTestId("current-theme")).toHaveTextContent("dark")
    expect(document.documentElement).toHaveClass("dark")
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("dark")
  })

  it("prefers valid stored theme over system media query preference", () => {
    mockMatchMedia(true)
    window.localStorage.setItem(STORAGE_KEY, "light")

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>
    )

    expect(screen.getByTestId("current-theme")).toHaveTextContent("light")
    expect(document.documentElement).not.toHaveClass("dark")
  })

  it("falls back to system preference when stored value is corrupted", () => {
    mockMatchMedia(true)
    window.localStorage.setItem(STORAGE_KEY, "neon-purple")

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>
    )

    expect(screen.getByTestId("current-theme")).toHaveTextContent("dark")
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("dark")
  })

  it("supports setTheme and toggleTheme and persists changes to localStorage and html class", async () => {
    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>
    )

    await user.click(screen.getByRole("button", { name: "Set Dark" }))
    expect(screen.getByTestId("current-theme")).toHaveTextContent("dark")
    expect(document.documentElement).toHaveClass("dark")
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("dark")

    await user.click(screen.getByRole("button", { name: "Toggle" }))
    expect(screen.getByTestId("current-theme")).toHaveTextContent("light")
    expect(document.documentElement).not.toHaveClass("dark")
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("light")

    await user.click(screen.getByRole("button", { name: "Set Light" }))
    expect(screen.getByTestId("current-theme")).toHaveTextContent("light")
  })

  it("does not crash when localStorage throws a SecurityError", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage disabled", "SecurityError")
    })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage disabled", "SecurityError")
    })

    expect(() =>
      render(
        <ThemeProvider>
          <ThemeControls />
        </ThemeProvider>
      )
    ).not.toThrow()

    consoleError.mockRestore()
  })

  it("does not crash when window.matchMedia is unavailable", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubGlobal("matchMedia", undefined)

    expect(() =>
      render(
        <ThemeProvider>
          <ThemeControls />
        </ThemeProvider>
      )
    ).not.toThrow()

    consoleError.mockRestore()
  })
})
