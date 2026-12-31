// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioTopBar } from "./studio-top-bar"

afterEach(() => {
  cleanup()
})

describe("StudioTopBar", () => {
  it("edits workflow name, triggers Run and Publish, and opens overflow menu", async () => {
    const user = userEvent.setup()
    const onChangeName = vi.fn()
    const onPublish = vi.fn()
    const onOpenTestRun = vi.fn()
    const onOpenInspectorTab = vi.fn()
    const onRetract = vi.fn()

    render(
      <StudioTopBar
        model={{
          definitionId: "d1",
          name: "My Flow",
          version: 2,
          isPublished: true,
          isReadonly: false,
          root: { type: "Elsa.Flowchart" },
        }}
        isMobile={false}
        saveStatus="saved"
        lastSavedAt={new Date()}
        isEditableFlowchart
        showToolbox
        showInspector
        onBack={vi.fn()}
        onChangeName={onChangeName}
        onPublish={onPublish}
        onRetrySave={vi.fn()}
        onRetract={onRetract}
        onOpenTestRun={onOpenTestRun}
        onClone={vi.fn()}
        onExportJson={vi.fn()}
        onOpenInspectorTab={onOpenInspectorTab}
      />
    )

    await user.type(screen.getByLabelText("Workflow name"), "!")
    expect(onChangeName).toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Run" }))
    await user.click(screen.getByRole("button", { name: "Publish" }))
    expect(onOpenTestRun).toHaveBeenCalledTimes(1)
    expect(onPublish).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "More studio actions" }))
    await user.click(await screen.findByRole("menuitem", { name: "JSON Definition" }))
    expect(onOpenInspectorTab).toHaveBeenCalledWith("json")
  })
})
