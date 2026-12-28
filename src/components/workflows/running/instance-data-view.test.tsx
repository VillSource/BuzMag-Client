// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { InstanceDataView } from "./instance-data-view"

afterEach(() => {
  cleanup()
})

describe("InstanceDataView", () => {
  const instance = {
    id: "inst-1",
    status: "Running" as const,
    workflowState: {
      properties: { tenant: "acme" },
      input: { amount: 42 },
      output: {},
    },
  }
  const variables = [
    { id: "v1", name: "OrderId", value: "ORD-1" },
    { id: "v2", name: "EmptyNote", value: "" },
  ]

  it("filters variables and toggles populated-only mode", async () => {
    const user = userEvent.setup()
    render(<InstanceDataView instance={instance} variables={variables} />)

    expect(screen.getByText("OrderId")).toBeInTheDocument()
    expect(screen.getByText("EmptyNote")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "All" }))
    expect(screen.queryByText("EmptyNote")).not.toBeInTheDocument()

    await user.type(screen.getByPlaceholderText("Filter variables..."), "zzz")
    expect(screen.getByText("No variables match your current filter.")).toBeInTheDocument()
  })

  it("switches to Input, Output, and Props tabs", async () => {
    const user = userEvent.setup()
    render(<InstanceDataView instance={instance} variables={variables} />)

    await user.click(screen.getByRole("button", { name: "Input (1)" }))
    expect(screen.getByText("amount")).toBeInTheDocument()
    expect(screen.getByText("42")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Output" }))
    expect(screen.getByText("No workflow output has been produced yet.")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Props (1)" }))
    expect(screen.getByText("tenant")).toBeInTheDocument()
  })
})
