// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatEmptyRoute, ChatRouteLayout } from "@/components/chat/routes/chat-route-pages"

const useMatchMock = vi.fn()
const useLocationMock = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useMatch: (opts: unknown) => useMatchMock(opts),
  useLocation: () => useLocationMock(),
  Outlet: () => <div data-testid="outlet" />,
}))

vi.mock("@/components/chat/containers/chat-workspace-container", () => ({
  ChatWorkspaceContainer: ({
    conversationId,
    highlightedMessageId,
  }: {
    conversationId?: string
    highlightedMessageId?: string
  }) => (
    <div data-testid="workspace-container">
      <span>{conversationId ?? "no-conv"}</span>
      <span>{highlightedMessageId ?? "no-msg"}</span>
    </div>
  ),
}))

describe("chat-route-pages", () => {
  afterEach(cleanup)

  it("extracts messageId from location.search object", () => {
    useMatchMock.mockReturnValue({ params: { conversationId: "ch-1" } })
    useLocationMock.mockReturnValue({ search: { messageId: "  m-42  " }, searchStr: "" })

    render(<ChatRouteLayout />)
    expect(screen.getByTestId("workspace-container")).toHaveTextContent("ch-1")
    expect(screen.getByTestId("workspace-container")).toHaveTextContent("m-42")
    expect(screen.getByTestId("outlet")).toBeInTheDocument()
  })

  it("falls back to parsing messageId from location.searchStr", () => {
    useMatchMock.mockReturnValue(undefined)
    useLocationMock.mockReturnValue({ search: {}, searchStr: "?messageId=m-99" })

    render(<ChatRouteLayout />)
    expect(screen.getByTestId("workspace-container")).toHaveTextContent("no-conv")
    expect(screen.getByTestId("workspace-container")).toHaveTextContent("m-99")
  })

  it("ignores blank messageId values and renders null for ChatEmptyRoute", () => {
    useMatchMock.mockReturnValue(undefined)
    useLocationMock.mockReturnValue({ search: { messageId: "   " }, searchStr: "" })

    render(<ChatRouteLayout />)
    expect(screen.getByTestId("workspace-container")).toHaveTextContent("no-msg")

    const { container } = render(<ChatEmptyRoute />)
    expect(container).toBeEmptyDOMElement()
  })
})
