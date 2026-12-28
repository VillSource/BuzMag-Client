import { isRedirect } from "@tanstack/react-router"
import { describe, expect, it } from "vitest"
import { Route } from "./index"

function parseSearch(search: Record<string, unknown>) {
  const validator = Route.options.validateSearch as
    | ((input: Record<string, unknown>) => Record<string, unknown>)
    | undefined
  expect(validator).toBeDefined()
  return validator?.(search)
}

function invokeBeforeLoad(search: { tab?: "jobs" | "families" | "grades" }): unknown {
  const beforeLoad = Route.options.beforeLoad as
    | ((args: { search: { tab?: "jobs" | "families" | "grades" } }) => unknown)
    | undefined
  expect(beforeLoad).toBeDefined()
  try {
    beforeLoad?.({ search })
  } catch (err) {
    return err
  }
  return undefined
}

describe("/organization/job-architecture/ route", () => {
  it("accepts valid tab search values", () => {
    expect(parseSearch({ tab: "jobs" })).toEqual({ tab: "jobs" })
    expect(parseSearch({ tab: "families" })).toEqual({ tab: "families" })
    expect(parseSearch({ tab: "grades" })).toEqual({ tab: "grades" })
  })

  it("drops missing, empty, invalid, and wrong-typed tab values", () => {
    expect(parseSearch({})).toEqual({})
    expect(parseSearch({ tab: "" })).toEqual({})
    expect(parseSearch({ tab: "   " })).toEqual({})
    expect(parseSearch({ tab: "other" })).toEqual({})
    expect(parseSearch({ tab: "JOBS" })).toEqual({})
    expect(parseSearch({ tab: 123 })).toEqual({})
    expect(parseSearch({ tab: null, extra: "drop" })).toEqual({})
  })

  it("redirects families tab to /organization/job-families", () => {
    const thrown = invokeBeforeLoad({ tab: "families" })
    expect(isRedirect(thrown)).toBe(true)
    if (isRedirect(thrown)) {
      expect(thrown.options.to).toBe("/organization/job-families")
    }
  })

  it("redirects grades tab to /organization/job-grades", () => {
    const thrown = invokeBeforeLoad({ tab: "grades" })
    expect(isRedirect(thrown)).toBe(true)
    if (isRedirect(thrown)) {
      expect(thrown.options.to).toBe("/organization/job-grades")
    }
  })

  it("redirects jobs tab and default search to /organization/jobs", () => {
    const jobsRedirect = invokeBeforeLoad({ tab: "jobs" })
    expect(isRedirect(jobsRedirect)).toBe(true)
    if (isRedirect(jobsRedirect)) {
      expect(jobsRedirect.options.to).toBe("/organization/jobs")
    }

    const defaultRedirect = invokeBeforeLoad({})
    expect(isRedirect(defaultRedirect)).toBe(true)
    if (isRedirect(defaultRedirect)) {
      expect(defaultRedirect.options.to).toBe("/organization/jobs")
    }
  })
})
