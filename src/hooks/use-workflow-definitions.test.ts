// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"

const { useListMock, getByDefIdMock, listVersionsMock } = vi.hoisted(() => ({
  useListMock: vi.fn(),
  getByDefIdMock: vi.fn(),
  listVersionsMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsListList",
  () => ({
    useElsaWorkflowsApiEndpointsWorkflowDefinitionsListList: useListMock,
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1: (
      args: unknown
    ) => ({
      unwrap: () => getByDefIdMock(args),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionListVersions",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionListVersions: (args: unknown) => ({
      unwrap: () => listVersionsMock(args),
    }),
  })
)

import {
  useWorkflowDefinitionDetail,
  useWorkflowDefinitionsList,
  useWorkflowDefinitionVersions,
} from "@/hooks/use-workflow-definitions"

describe("use-workflow-definitions", () => {
  beforeEach(() => {
    getByDefIdMock.mockReset()
    listVersionsMock.mockReset()
    useListMock.mockReset().mockReturnValue({
      data: {
        items: [
          { definitionId: "d1", isPublished: true },
          { definitionId: "d2", isPublished: false },
        ],
        totalCount: 2,
      },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("filters drafts client-side and maps statusFilter='published' to Published versionOptions", () => {
    const draft = renderHook(() =>
      useWorkflowDefinitionsList({
        page: 1,
        pageSize: 20,
        searchTerm: " leave ",
        statusFilter: "draft",
        labelId: "lbl-1",
      })
    )
    expect(draft.result.current.paged.items).toHaveLength(1)
    expect(draft.result.current.paged.totalCount).toBe(1)

    renderHook(() =>
      useWorkflowDefinitionsList({
        page: 2,
        pageSize: 10,
        searchTerm: "",
        statusFilter: "published",
        labelId: "all",
      })
    )
    expect(useListMock).toHaveBeenLastCalledWith({
      body: {
        page: 1,
        pageSize: 10,
        searchTerm: undefined,
        versionOptions: "Published",
        label: undefined,
      },
    })
  })

  it("disables detail and versions queries on null id and fetches them when present", async () => {
    const disabled = renderHook(() => useWorkflowDefinitionDetail(null), {
      wrapper: createQueryWrapper(),
    })
    expect(disabled.result.current.fetchStatus).toBe("idle")

    getByDefIdMock.mockResolvedValue({ definitionId: "d1", name: "Leave" })
    listVersionsMock.mockResolvedValue({ items: [{ version: 1 }, { version: 2 }] })

    const detail = renderHook(() => useWorkflowDefinitionDetail("d1"), {
      wrapper: createQueryWrapper(),
    })
    const versions = renderHook(() => useWorkflowDefinitionVersions("d1"), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => {
      expect(detail.result.current.data?.definitionId).toBe("d1")
      expect(versions.result.current.data).toHaveLength(2)
    })
  })
})
