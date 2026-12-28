import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import { shellQueryKeys } from "@/hooks/use-shell-queries"

describe("shellQueryKeys", () => {
  it("defines a stable namespaced tuple for shell bootstrap", () => {
    expect(shellQueryKeys.bootstrap).toEqual(["shell", "bootstrap"])
  })
})
