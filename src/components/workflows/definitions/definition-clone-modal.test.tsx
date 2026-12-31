// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DefinitionCloneModal } from "./definition-clone-modal"

const source = {
  id: "src-v1",
  definitionId: "src",
  name: "Original",
  root: { type: "Elsa.Sequence", nodeId: "src-v1:Root" },
  variables: [{ id: "order" }],
}
const target = {
  id: "dest-v4",
  definitionId: "dest",
  name: "Destination",
  version: 4,
  description: "Keep this",
  isPublished: true,
  root: { type: "Elsa.Flowchart" },
}
const navigate = vi.fn()
const saveDefinition = vi.fn()
const refetch = vi.fn()
let mobile = false

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mobile }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (value: string) => value }))
vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionsList: ({ searchTerm }: { searchTerm: string }) => ({
    paged: {
      totalCount: 3,
      items: [source, target, { definitionId: "sys", name: "System", isReadonly: true }].filter(
        (item) => item.name.includes(searchTerm)
      ),
    },
  }),
  useWorkflowDefinitionDetail: () => ({ data: target, refetch }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

async function chooseExisting(isMobile: boolean) {
  mobile = isMobile
  refetch.mockResolvedValue({ data: target })
  const user = userEvent.setup()
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <DefinitionCloneModal draft={source} saveDefinition={saveDefinition} onClose={vi.fn()} />
    </QueryClientProvider>
  )
  await user.click(screen.getByRole("button", { name: "Existing workflow" }))
  expect(screen.queryByRole("button", { name: /Original|System/ })).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: /Destination/ }))
  expect(saveDefinition).not.toHaveBeenCalled()
  return user
}

describe("Clone into an existing workflow", () => {
  it.each([false, true])(
    "keeps the destination identity and saves only after review (mobile %s)",
    async (isMobile) => {
      const user = await chooseExisting(isMobile)
      await user.click(screen.getByRole("button", { name: "Replace draft & open Studio" }))
      expect(saveDefinition).toHaveBeenCalledTimes(1)
      expect(saveDefinition).toHaveBeenCalledWith({
        publish: false,
        model: expect.objectContaining({
          id: "dest-v4",
          definitionId: "dest",
          name: "Destination",
          description: "Keep this",
          version: 4,
          isPublished: false,
          variables: source.variables,
          root: { type: "Elsa.Sequence", nodeId: "dest:Root" },
        }),
      })
      expect(navigate).toHaveBeenCalledWith({
        to: "/workflows/definitions/$definitionId",
        params: { definitionId: "dest" },
      })
    }
  )

  it("stops when the destination has a newer version", async () => {
    const user = await chooseExisting(false)
    refetch.mockResolvedValue({ data: { ...target, version: 5 } })
    await user.click(screen.getByRole("button", { name: "Replace draft & open Studio" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("destination changed")
    expect(saveDefinition).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  it("preserves a new draft name when switching modes", async () => {
    const user = await chooseExisting(false)
    await user.click(screen.getByRole("button", { name: "New workflow" }))
    await user.type(screen.getByDisplayValue("Copy of Original"), " 2")
    await user.click(screen.getByRole("button", { name: "Existing workflow" }))
    await user.click(screen.getByRole("button", { name: "New workflow" }))
    expect(screen.getByDisplayValue("Copy of Original 2")).toBeVisible()
    expect(saveDefinition).not.toHaveBeenCalled()
  })
})
