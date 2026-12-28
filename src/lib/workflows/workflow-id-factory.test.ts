import { beforeEach, describe, expect, it, vi } from "vitest"

const mockGetByDefId = vi.hoisted(() => vi.fn())

vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1: mockGetByDefId,
  })
)

import {
  generateUniqueWorkflowId,
  generateWorkflowId,
  isValidWorkflowId,
  isWorkflowIdAvailable,
} from "@/lib/workflows/workflow-id-factory"

describe("workflow-id-factory (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("generateWorkflowId produces valid wf- + 11 alphanumeric ids", () => {
    const id = generateWorkflowId()
    expect(isValidWorkflowId(id)).toBe(true)
    expect(id).toMatch(/^wf-[a-zA-Z0-9]{11}$/)
    expect(isValidWorkflowId("wf-short")).toBe(false)
    expect(isValidWorkflowId("bad-12345678901")).toBe(false)
    expect(isValidWorkflowId("wf-1234567890!")).toBe(false)
  })

  it("isWorkflowIdAvailable returns true on empty response or 404, false when found, and rethrows other errors", async () => {
    mockGetByDefId.mockReturnValueOnce({ unwrap: async () => null })
    expect(await isWorkflowIdAvailable("wf-aaaaaaaaaaa")).toBe(true)

    mockGetByDefId.mockReturnValueOnce({ unwrap: async () => ({ definitionId: "wf-aaaaaaaaaaa" }) })
    expect(await isWorkflowIdAvailable("wf-aaaaaaaaaaa")).toBe(false)

    mockGetByDefId.mockReturnValueOnce({
      unwrap: async () => {
        throw { status: 404 }
      },
    })
    expect(await isWorkflowIdAvailable("wf-aaaaaaaaaaa")).toBe(true)

    mockGetByDefId.mockReturnValueOnce({
      unwrap: async () => {
        throw { response: { status: 404 } }
      },
    })
    expect(await isWorkflowIdAvailable("wf-aaaaaaaaaaa")).toBe(true)

    mockGetByDefId.mockReturnValueOnce({
      unwrap: async () => {
        throw { status: 500 }
      },
    })
    await expect(isWorkflowIdAvailable("wf-aaaaaaaaaaa")).rejects.toEqual({ status: 500 })
  })

  it("generateUniqueWorkflowId retries collisions and throws after maxAttempts", async () => {
    mockGetByDefId
      .mockReturnValueOnce({ unwrap: async () => ({ id: "exists" }) })
      .mockReturnValueOnce({ unwrap: async () => null })

    const id = await generateUniqueWorkflowId({ maxAttempts: 3 })
    expect(isValidWorkflowId(id)).toBe(true)
    expect(mockGetByDefId).toHaveBeenCalledTimes(2)

    mockGetByDefId.mockReturnValue({ unwrap: async () => ({ id: "exists" }) })
    await expect(generateUniqueWorkflowId({ maxAttempts: 2 })).rejects.toThrow(
      /Could not generate a unique workflow ID/
    )
  })
})
