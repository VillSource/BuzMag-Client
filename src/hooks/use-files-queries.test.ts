import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import { filesExtraQueryKeys } from "@/hooks/use-files-queries"

describe("filesExtraQueryKeys", () => {
  it("defines a stable namespaced tuple for ownerTypes", () => {
    expect(filesExtraQueryKeys.ownerTypes).toEqual(["files", "owner-types"])
  })
})
