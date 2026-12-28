// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { ShellChromeProvider } from "@/components/shell/shell-chrome-provider"

afterEach(() => {
  cleanup()
})

function ChromeStateProbe() {
  const chrome = useShellChrome()
  return (
    <div>
      <span data-testid="collapsed">{String(chrome.isSecondaryNavCollapsed)}</span>
      <span data-testid="command">{String(chrome.isCommandOpen)}</span>
      <span data-testid="notifications">{String(chrome.isDesktopNotificationsOpen)}</span>
      <span data-testid="immersive">{String(chrome.isMobileImmersive)}</span>
      <button type="button" onClick={chrome.toggleSecondaryNav}>
        Toggle Nav
      </button>
      <button type="button" onClick={() => chrome.setCommandOpen(true)}>
        Open Command
      </button>
      <button type="button" onClick={() => chrome.setDesktopNotificationsOpen(true)}>
        Open Notifications
      </button>
      <button type="button" onClick={() => chrome.setMobileImmersive(true)}>
        Set Immersive
      </button>
    </div>
  )
}

describe("ShellChromeProvider", () => {
  it("provides default chrome state and updates via actions", async () => {
    const user = userEvent.setup()
    render(
      <ShellChromeProvider>
        <ChromeStateProbe />
      </ShellChromeProvider>
    )

    expect(screen.getByTestId("collapsed")).toHaveTextContent("false")
    expect(screen.getByTestId("command")).toHaveTextContent("false")
    expect(screen.getByTestId("notifications")).toHaveTextContent("false")
    expect(screen.getByTestId("immersive")).toHaveTextContent("false")

    await user.click(screen.getByRole("button", { name: "Toggle Nav" }))
    expect(screen.getByTestId("collapsed")).toHaveTextContent("true")

    await user.click(screen.getByRole("button", { name: "Open Command" }))
    expect(screen.getByTestId("command")).toHaveTextContent("true")

    await user.click(screen.getByRole("button", { name: "Open Notifications" }))
    expect(screen.getByTestId("notifications")).toHaveTextContent("true")

    await user.click(screen.getByRole("button", { name: "Set Immersive" }))
    expect(screen.getByTestId("immersive")).toHaveTextContent("true")
  })

  it("toggles command palette with Cmd+K / Ctrl+K and secondary nav with Cmd+B / Ctrl+B", () => {
    render(
      <ShellChromeProvider>
        <ChromeStateProbe />
      </ShellChromeProvider>
    )

    fireEvent.keyDown(window, { key: "k", metaKey: true })
    expect(screen.getByTestId("command")).toHaveTextContent("true")

    fireEvent.keyDown(window, { key: "K", ctrlKey: true })
    expect(screen.getByTestId("command")).toHaveTextContent("false")

    fireEvent.keyDown(window, { key: "b", ctrlKey: true })
    expect(screen.getByTestId("collapsed")).toHaveTextContent("true")

    fireEvent.keyDown(window, { key: "B", metaKey: true })
    expect(screen.getByTestId("collapsed")).toHaveTextContent("false")
  })

  it("ignores bare K/B keys without meta or ctrl modifier", () => {
    render(
      <ShellChromeProvider>
        <ChromeStateProbe />
      </ShellChromeProvider>
    )

    fireEvent.keyDown(window, { key: "k" })
    fireEvent.keyDown(window, { key: "b" })

    expect(screen.getByTestId("command")).toHaveTextContent("false")
    expect(screen.getByTestId("collapsed")).toHaveTextContent("false")
  })

  it("calls preventDefault on handled shortcuts", () => {
    render(
      <ShellChromeProvider>
        <ChromeStateProbe />
      </ShellChromeProvider>
    )

    const kEvent = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      cancelable: true,
    })
    window.dispatchEvent(kEvent)
    expect(kEvent.defaultPrevented).toBe(true)

    const bEvent = new KeyboardEvent("keydown", {
      key: "b",
      metaKey: true,
      cancelable: true,
    })
    window.dispatchEvent(bEvent)
    expect(bEvent.defaultPrevented).toBe(true)
  })
})
