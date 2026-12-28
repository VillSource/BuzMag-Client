// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"

const { getDtsMock } = vi.hoisted(() => ({
  getDtsMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock(
  "@/api/generated/clients/elsa/elsaExpressionsJavaScriptEndpointsTypeDefinitionsGet",
  () => ({
    elsaExpressionsJavaScriptEndpointsTypeDefinitionsGet: (a: unknown) => ({
      unwrap: () => getDtsMock(a),
    }),
  })
)

import { useWorkflowJsIntellisense } from "@/hooks/use-workflow-js-intellisense"

describe("useWorkflowJsIntellisense", () => {
  beforeEach(() => {
    getDtsMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("builds localDts and skips fetching server typings when definitionId is absent", () => {
    const { result } = renderHook(
      () =>
        useWorkflowJsIntellisense({
          definitionId: null,
          variables: [{ id: "v1", name: "count", typeName: "Int32" }],
          workflowInputs: [],
          workflowOutputs: [],
        }),
      { wrapper: createQueryWrapper() }
    )

    expect(result.current.localDts).toContain("count")
    expect(result.current.serverDts).toBe("")
    expect(getDtsMock).not.toHaveBeenCalled()
  })

  it("parses JSON-wrapped and plain string server DTS payloads", async () => {
    getDtsMock.mockResolvedValueOnce(
      JSON.stringify({ typeDefinitions: "declare const x: number;" })
    )
    const wrapped = renderHook(
      () =>
        useWorkflowJsIntellisense({
          definitionId: "def-1",
          variables: [{ id: "v1", name: "x", typeName: "Int32" }],
          workflowInputs: [],
          workflowOutputs: [],
        }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() => {
      expect(wrapped.result.current.serverDts).toBe("declare const x: number;")
    })

    getDtsMock.mockResolvedValueOnce("declare const plain: string;")
    const plain = renderHook(
      () =>
        useWorkflowJsIntellisense({
          definitionId: "def-2",
          variables: [],
          workflowInputs: [],
          workflowOutputs: [],
        }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() => {
      expect(plain.result.current.serverDts).toBe("declare const plain: string;")
    })
  })
})
