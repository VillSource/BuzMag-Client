import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import { CHAT_CHANNELS_PAGE_QUERY } from "@/hooks/use-chat-queries"

describe("CHAT_CHANNELS_PAGE_QUERY", () => {
  it("defines a valid first-page bounded pagination request", () => {
    expect(CHAT_CHANNELS_PAGE_QUERY).toEqual({ page: 1, pageSize: 100 })
    expect(Number.isInteger(CHAT_CHANNELS_PAGE_QUERY.page)).toBe(true)
    expect(CHAT_CHANNELS_PAGE_QUERY.page).toBeGreaterThanOrEqual(1)
    expect(Number.isInteger(CHAT_CHANNELS_PAGE_QUERY.pageSize)).toBe(true)
    expect(CHAT_CHANNELS_PAGE_QUERY.pageSize).toBeGreaterThan(0)
    expect(CHAT_CHANNELS_PAGE_QUERY.pageSize).toBeLessThanOrEqual(100)
  })
})
