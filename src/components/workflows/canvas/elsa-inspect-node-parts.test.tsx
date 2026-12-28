// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  InspectCardFooter,
  InspectOrderChip,
  InspectStateCardBody,
  InspectStatusPill,
  InspectWaitingChips,
} from "./elsa-inspect-node-parts"

afterEach(() => {
  cleanup()
})

describe("elsa-inspect-node-parts", () => {
  it("renders status pill in normal and compact modes", () => {
    const { rerender } = render(<InspectStatusPill status="waiting" />)
    expect(screen.getByText(/waiting/i)).toBeInTheDocument()
    rerender(<InspectStatusPill status="waiting" compact />)
    expect(screen.getByText("Waiting")).toBeInTheDocument()
  })

  it("hides InspectOrderChip when no visitOrder and visitCount <= 1", () => {
    const { container } = render(<InspectOrderChip visitCount={1} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("caps waiting chips at 3 and shows overflow count", () => {
    render(
      <InspectWaitingChips
        actions={[
          { id: "1", label: "Approve", kind: "user" },
          { id: "2", label: "Timeout", kind: "timer" },
          { id: "3", label: "Webhook", kind: "event" },
          { id: "4", label: "Escalate", kind: "user" },
        ]}
      />
    )
    expect(screen.getByText("Approve")).toBeInTheDocument()
    expect(screen.getByText("+1 more")).toBeInTheDocument()
  })

  it("hides footer for unreached nodes and shows Elapsed for waiting nodes", () => {
    const { rerender, container } = render(
      <InspectCardFooter meta={{ status: "unreached", visitCount: 0 }} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(<InspectCardFooter meta={{ status: "waiting", visitCount: 1, durationMs: 5000 }} />)
    expect(screen.getByText("Elapsed")).toBeInTheDocument()
  })

  it("renders InspectStateCardBody with role tag, entry/exit, and fault message", () => {
    render(
      <InspectStateCardBody
        label="Review"
        isInitial
        isTerminal={false}
        entryName="Notify"
        exitName="Cleanup"
        inspectMeta={{
          status: "faulted",
          visitOrder: 2,
          visitCount: 2,
          faultMessage: "Timeout exceeded",
        }}
      />
    )
    expect(screen.getByText("Start")).toBeInTheDocument()
    expect(screen.getByText("Review")).toBeInTheDocument()
    expect(screen.getByText("Notify")).toBeInTheDocument()
    expect(screen.getByText("Cleanup")).toBeInTheDocument()
    expect(screen.getByText("Timeout exceeded")).toBeInTheDocument()
    expect(screen.getByText("Visited 2 times")).toBeInTheDocument()
  })
})
