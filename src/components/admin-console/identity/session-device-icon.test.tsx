// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { SessionDeviceIcon } from "./session-device-icon"

afterEach(() => {
  cleanup()
})

describe("SessionDeviceIcon", () => {
  it.each(["Mobile", "phone", "Tablet", "Desktop", "PC", "Unknown"])(
    "renders icon SVG for %s device type",
    (deviceType) => {
      const { container } = render(<SessionDeviceIcon deviceType={deviceType} />)
      expect(container.querySelector("svg")).toBeInTheDocument()
    }
  )
})
