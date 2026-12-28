// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { OrganizationContextProvider } from "@/components/organization/shared/org-context-provider"
import {
  ORG_LE_STORAGE_KEY,
  useOrganizationContext,
} from "@/lib/organization/org-legal-entity-context"

function Consumer() {
  const { activeLegalEntityRefId, setActiveLegalEntityRefId } = useOrganizationContext()
  return (
    <div>
      <span data-testid="active-le">{activeLegalEntityRefId}</span>
      <button type="button" onClick={() => setActiveLegalEntityRefId("le-42")}>
        Select LE 42
      </button>
      <button type="button" onClick={() => setActiveLegalEntityRefId("")}>
        Clear LE
      </button>
    </div>
  )
}

describe("OrganizationContextProvider", () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("defaults to 'all' when sessionStorage is empty and updates on selection", async () => {
    const user = userEvent.setup()
    render(
      <OrganizationContextProvider>
        <Consumer />
      </OrganizationContextProvider>
    )

    expect(screen.getByTestId("active-le")).toHaveTextContent("all")

    await user.click(screen.getByRole("button", { name: "Select LE 42" }))
    expect(screen.getByTestId("active-le")).toHaveTextContent("le-42")
    expect(window.sessionStorage.getItem(ORG_LE_STORAGE_KEY)).toBe("le-42")
  })

  it("normalizes empty string selections back to 'all'", async () => {
    const user = userEvent.setup()
    window.sessionStorage.setItem(ORG_LE_STORAGE_KEY, "le-99")
    render(
      <OrganizationContextProvider>
        <Consumer />
      </OrganizationContextProvider>
    )

    expect(screen.getByTestId("active-le")).toHaveTextContent("le-99")

    await user.click(screen.getByRole("button", { name: "Clear LE" }))
    expect(screen.getByTestId("active-le")).toHaveTextContent("all")
    expect(window.sessionStorage.getItem(ORG_LE_STORAGE_KEY)).toBe("all")
  })

  it("swallows sessionStorage write errors in restricted contexts", async () => {
    const user = userEvent.setup()
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError")
    })

    render(
      <OrganizationContextProvider>
        <Consumer />
      </OrganizationContextProvider>
    )

    await user.click(screen.getByRole("button", { name: "Select LE 42" }))
    expect(screen.getByTestId("active-le")).toHaveTextContent("le-42")
  })
})
