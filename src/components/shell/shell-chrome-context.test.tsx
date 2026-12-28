// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useImmersiveMobileShell, useShellChrome } from "@/components/shell/shell-chrome-context"
import { ShellChromeProvider } from "@/components/shell/shell-chrome-provider"

afterEach(() => {
  cleanup()
})

function ImmersiveProbe({ active }: Readonly<{ active: boolean }>) {
  useImmersiveMobileShell(active)
  const { isMobileImmersive } = useShellChrome()
  return <span data-testid="immersive">{String(isMobileImmersive)}</span>
}

function OutsideConsumer() {
  useShellChrome()
  return null
}

function Harness({ mounted, active }: Readonly<{ mounted: boolean; active: boolean }>) {
  const { isMobileImmersive } = useShellChrome()
  return (
    <div>
      <span data-testid="parent-immersive">{String(isMobileImmersive)}</span>
      {mounted && <ImmersiveProbe active={active} />}
    </div>
  )
}

describe("shell-chrome-context", () => {
  it("throws when useShellChrome is used outside ShellChromeProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      expect(() => render(<OutsideConsumer />)).toThrow(
        "useShellChrome must be used within a ShellChromeProvider."
      )
    } finally {
      spy.mockRestore()
    }
  })

  it("sets isMobileImmersive true when active and resets to false on unmount", () => {
    const { rerender } = render(
      <ShellChromeProvider>
        <Harness mounted={true} active={true} />
      </ShellChromeProvider>
    )

    expect(screen.getByTestId("parent-immersive")).toHaveTextContent("true")

    rerender(
      <ShellChromeProvider>
        <Harness mounted={true} active={false} />
      </ShellChromeProvider>
    )

    expect(screen.getByTestId("parent-immersive")).toHaveTextContent("false")

    rerender(
      <ShellChromeProvider>
        <Harness mounted={true} active={true} />
      </ShellChromeProvider>
    )
    expect(screen.getByTestId("parent-immersive")).toHaveTextContent("true")

    rerender(
      <ShellChromeProvider>
        <Harness mounted={false} active={true} />
      </ShellChromeProvider>
    )
    expect(screen.getByTestId("parent-immersive")).toHaveTextContent("false")
  })
})
