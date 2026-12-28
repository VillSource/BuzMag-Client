// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"

const {
  useActivitiesMock,
  useExpressionsMock,
  useVarTypesMock,
  useDriversMock,
  useActivationMock,
  useIncidentMock,
  optionsClientMock,
} = vi.hoisted(() => ({
  useActivitiesMock: vi.fn(),
  useExpressionsMock: vi.fn(),
  useVarTypesMock: vi.fn(),
  useDriversMock: vi.fn(),
  useActivationMock: vi.fn(),
  useIncidentMock: vi.fn(),
  optionsClientMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsActivityDescriptorsListList",
  () => ({
    useElsaWorkflowsApiEndpointsActivityDescriptorsListList: useActivitiesMock,
  })
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList",
  () => ({
    useElsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList: useExpressionsMock,
  })
)
vi.mock("@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsVariableTypesListList", () => ({
  useElsaWorkflowsApiEndpointsVariableTypesListList: useVarTypesMock,
}))
vi.mock("@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsStorageDriversListList", () => ({
  useElsaWorkflowsApiEndpointsStorageDriversListList: useDriversMock,
}))
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList",
  () => ({
    useElsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList: useActivationMock,
  })
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsIncidentStrategiesListList",
  () => ({
    useElsaWorkflowsApiEndpointsIncidentStrategiesListList: useIncidentMock,
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityDescriptorOptionsGetGet",
  () => ({
    elsaWorkflowsApiEndpointsActivityDescriptorOptionsGetGet: (args: unknown) => ({
      unwrap: () => optionsClientMock(args),
    }),
  })
)

import { useActivityPropertyOptions, useWorkflowCatalog } from "@/hooks/use-workflow-catalog"

describe("use-workflow-catalog", () => {
  const refetchCatalog = vi.fn()

  beforeEach(() => {
    refetchCatalog.mockReset()
    optionsClientMock.mockReset()
    useActivitiesMock.mockReset().mockReturnValue({
      data: {
        items: [{ typeName: "Elsa.WriteLine", displayName: "Write Line", category: "Console" }],
      },
      isLoading: false,
      isError: false,
      refetch: refetchCatalog,
    })
    useExpressionsMock.mockReset().mockReturnValue({ data: { items: [] } })
    useVarTypesMock.mockReset().mockReturnValue({ data: { items: [] } })
    useDriversMock.mockReset().mockReturnValue({ data: { items: [] } })
    useActivationMock.mockReset().mockReturnValue({ data: { items: [] } })
    useIncidentMock.mockReset().mockReturnValue({ data: { items: [] } })
  })

  afterEach(() => {
    cleanup()
  })

  it("builds descriptorMap and provides fallback variableType and storageDriver options when empty", () => {
    const { result } = renderHook(() => useWorkflowCatalog())
    expect(result.current.descriptors.some((d) => d.typeName === "Elsa.WriteLine")).toBe(true)
    expect(result.current.descriptors.length).toBeGreaterThanOrEqual(1)
    expect(result.current.descriptorMap.has("Elsa.WriteLine")).toBe(true)
    expect(result.current.variableTypeOptions.length).toBeGreaterThanOrEqual(5)
    expect(result.current.storageDriverOptions.length).toBeGreaterThanOrEqual(2)

    act(() => {
      result.current.refetchCatalog()
    })
    expect(refetchCatalog).toHaveBeenCalledTimes(1)
  })

  it("disables property options when missing params and retries with alternate property casing", async () => {
    const disabled = renderHook(
      () => useActivityPropertyOptions({ activityTypeName: "Elsa.Http", enabled: true }),
      { wrapper: createQueryWrapper() }
    )
    expect(disabled.result.current.fetchStatus).toBe("idle")

    optionsClientMock
      .mockRejectedValueOnce(new Error("case mismatch"))
      .mockResolvedValueOnce({ items: [{ text: "GET", value: "GET" }] })

    const retry = renderHook(
      () =>
        useActivityPropertyOptions({
          activityTypeName: "Elsa.Http",
          propertyName: "method",
          enabled: true,
        }),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => {
      expect(retry.result.current.isSuccess).toBe(true)
    })
    expect(optionsClientMock).toHaveBeenCalledTimes(2)
    expect(optionsClientMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ path: { activityTypeName: "Elsa.Http", propertyName: "Method" } })
    )
  })
})
