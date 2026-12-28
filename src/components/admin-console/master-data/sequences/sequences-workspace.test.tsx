// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SequencesWorkspace } from "./sequences-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => ({ isPending: false, mutate: vi.fn() }),
}))
vi.mock("@/components/admin-console/master-data/sequences/sequence-rules-tab", () => ({
  SequenceRulesTab: () => <div data-testid="rules-tab" />,
}))
vi.mock("@/components/admin-console/master-data/sequences/document-types-tab", () => ({
  DocumentTypesTab: () => <div data-testid="doc-types-tab" />,
}))

afterEach(() => {
  cleanup()
})

describe("SequencesWorkspace", () => {
  it("switches between Sequence Rules and Document Types tabs", async () => {
    const user = userEvent.setup()
    render(<SequencesWorkspace />)

    expect(screen.getByTestId("rules-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Document Types" }))
    expect(screen.getByTestId("doc-types-tab")).toBeInTheDocument()
  })
})
