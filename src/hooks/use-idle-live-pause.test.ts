import { describe, expect, it } from "vitest"
import { DEFAULT_LIVE_IDLE_TIMEOUT_MS } from "@/hooks/use-idle-live-pause"

describe("DEFAULT_LIVE_IDLE_TIMEOUT_MS", () => {
  it("equals 5 minutes in milliseconds and is positive and finite", () => {
    expect(DEFAULT_LIVE_IDLE_TIMEOUT_MS).toBe(300_000)
    expect(Number.isFinite(DEFAULT_LIVE_IDLE_TIMEOUT_MS)).toBe(true)
    expect(DEFAULT_LIVE_IDLE_TIMEOUT_MS).toBeGreaterThan(0)
  })
})
