import { beforeEach, describe, expect, it, vi } from "vitest"
import { getChannelByIdQueryKey } from "@/api/generated/hooks/chat/useGetChannelById"
import { createTestQueryClient } from "@/test/utils"

const { toastAddSpy } = vi.hoisted(() => ({
  toastAddSpy: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAddSpy },
}))

import { invalidateChannelsCache, showChatMutationError } from "@/hooks/use-chat-channel-mutations"

describe("invalidateChannelsCache", () => {
  it("invalidates channel list and discover caches without invalidating unrelated queries", () => {
    const qc = createTestQueryClient()
    const listKey = [{ url: "/api/v1/chat/channels" }, { page: 1 }]
    const discoverKey = [{ url: "/api/v1/chat/channels/discover" }, { q: "eng" }]
    const unrelatedKey = ["unrelated", "query"]

    qc.setQueryData(listKey, ["a"])
    qc.setQueryData(discoverKey, ["b"])
    qc.setQueryData(unrelatedKey, ["c"])

    invalidateChannelsCache(qc)

    expect(qc.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(discoverKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(unrelatedKey)?.isInvalidated).toBe(false)
  })

  it("invalidates the targeted channel detail query when channelId is provided", () => {
    const qc = createTestQueryClient()
    const targetKey = getChannelByIdQueryKey({ path: { id: "chan-1" } })
    const otherKey = getChannelByIdQueryKey({ path: { id: "chan-2" } })

    qc.setQueryData(targetKey, { id: "chan-1" })
    qc.setQueryData(otherKey, { id: "chan-2" })

    invalidateChannelsCache(qc, "chan-1")

    expect(qc.getQueryState(targetKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(otherKey)?.isInvalidated).toBe(false)
  })

  it("does not request detail invalidation for empty or whitespace-only channelId", () => {
    const qc = createTestQueryClient()
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")

    invalidateChannelsCache(qc, "")
    expect(invalidateSpy).toHaveBeenCalledTimes(2)

    invalidateSpy.mockClear()
    invalidateChannelsCache(qc, "   ")
    expect(invalidateSpy).toHaveBeenCalledTimes(2)
  })
})

describe("showChatMutationError", () => {
  beforeEach(() => {
    toastAddSpy.mockClear()
  })

  it("adds an error toast with Error.message", () => {
    showChatMutationError("Send failed", new Error("Network down"))
    expect(toastAddSpy).toHaveBeenCalledWith({
      type: "error",
      title: "Send failed",
      description: "Network down",
    })
  })

  it("extracts detail/title/message from API problem objects", () => {
    showChatMutationError("Update failed", {
      detail: "Channel is archived.",
      title: "Conflict",
    })
    expect(toastAddSpy).toHaveBeenLastCalledWith({
      type: "error",
      title: "Update failed",
      description: "Channel is archived.",
    })
  })

  it("falls back to 'Please try again.' for null, undefined, blank Error, or non-string error props", () => {
    for (const err of [null, undefined, new Error("   "), { detail: 500 }, 42]) {
      showChatMutationError("Oops", err)
      expect(toastAddSpy).toHaveBeenLastCalledWith({
        type: "error",
        title: "Oops",
        description: "Please try again.",
      })
    }
  })
})
