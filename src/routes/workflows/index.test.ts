import { isRedirect } from "@tanstack/react-router"
import { describe, expect, it } from "vitest"
import { Route } from "./index"

function invokeBeforeLoad(): unknown {
  const beforeLoad = Route.options.beforeLoad as (() => unknown) | undefined
  expect(beforeLoad).toBeDefined()
  try {
    beforeLoad?.()
  } catch (err) {
    return err
  }
  return undefined
}

describe("/workflows/ route", () => {
  it("redirects to /workflows/definitions with replace: true", () => {
    const thrown = invokeBeforeLoad()
    expect(isRedirect(thrown)).toBe(true)
    if (isRedirect(thrown)) {
      expect(thrown.options.to).toBe("/workflows/definitions")
      expect(thrown.options.replace).toBe(true)
    }
  })
})
