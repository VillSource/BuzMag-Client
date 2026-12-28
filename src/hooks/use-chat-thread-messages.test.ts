import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import { CHAT_MESSAGES_PAGE_SIZE } from "@/hooks/use-chat-thread-messages"

describe("CHAT_MESSAGES_PAGE_SIZE", () => {
  it("is a positive integer page size suitable for incremental loading", () => {
    expect(CHAT_MESSAGES_PAGE_SIZE).toBe(40)
    expect(Number.isInteger(CHAT_MESSAGES_PAGE_SIZE)).toBe(true)
    expect(CHAT_MESSAGES_PAGE_SIZE).toBeGreaterThan(0)
  })
})
