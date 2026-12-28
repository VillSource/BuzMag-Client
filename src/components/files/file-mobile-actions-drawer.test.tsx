// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { FileItemActionsMenuProps } from "@/components/files/file-item-actions-menu"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { MobileFileActionsDrawer } from "./file-mobile-actions-drawer"

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Chat",
    ownerId: "room-1",
    originalFileName: "photo.jpg",
    contentType: "image/jpeg",
    sizeBytes: 1024,
    visibility: "Public",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: "https://cdn.example.com/photo.jpg",
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Image",
    ...overrides,
  }
}

function makeMenuProps(
  overrides: Partial<FileItemActionsMenuProps> = {}
): FileItemActionsMenuProps {
  return {
    file: makeFile(),
    isTrashView: false,
    canMutate: true,
    onPreview: vi.fn(),
    onDownload: vi.fn(),
    onInspect: vi.fn(),
    onCopyPublicUrl: vi.fn(),
    onToggleVisibility: vi.fn(),
    onRequestDelete: vi.fn(),
    onRestore: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("MobileFileActionsDrawer", () => {
  it("renders nothing when closed", () => {
    render(
      <MobileFileActionsDrawer
        props={makeMenuProps()}
        nextVisibility="Private"
        open={false}
        onOpenChange={vi.fn()}
      />
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("closes drawer and calls action handler for standard actions", async () => {
    const user = userEvent.setup()
    const props = makeMenuProps()
    const onOpenChange = vi.fn()

    render(
      <MobileFileActionsDrawer
        props={props}
        nextVisibility="Private"
        open
        onOpenChange={onOpenChange}
      />
    )

    expect(screen.getByText("photo.jpg")).toBeInTheDocument()
    expect(screen.getByText("Chat")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Preview" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(props.onPreview).toHaveBeenCalledWith(props.file)

    await user.click(screen.getByRole("button", { name: "Copy public link" }))
    expect(props.onCopyPublicUrl).toHaveBeenCalledWith(props.file)

    await user.click(screen.getByRole("button", { name: "Make Private" }))
    expect(props.onToggleVisibility).toHaveBeenCalledWith(props.file, "Private")

    await user.click(screen.getByRole("button", { name: "Move to Trash" }))
    expect(props.onRequestDelete).toHaveBeenCalledWith(props.file)
  })

  it("disables busy actions and hides mutation rows when canMutate is false", () => {
    const props = makeMenuProps({
      file: makeFile({ visibility: "Private", publicUrl: null }),
      canMutate: false,
      isDownloading: true,
    })

    render(
      <MobileFileActionsDrawer props={props} nextVisibility="Public" open onOpenChange={vi.fn()} />
    )

    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Copy public link" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Make/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Move to Trash" })).not.toBeInTheDocument()
  })

  it("renders trash view actions and respects isRestoring", async () => {
    const user = userEvent.setup()
    const props = makeMenuProps({ isTrashView: true, isRestoring: false })
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <MobileFileActionsDrawer
        props={props}
        nextVisibility="Public"
        open
        onOpenChange={onOpenChange}
      />
    )

    expect(screen.queryByRole("button", { name: "Preview" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Restore file" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(props.onRestore).toHaveBeenCalledWith(props.file)

    rerender(
      <MobileFileActionsDrawer
        props={{ ...props, isRestoring: true }}
        nextVisibility="Public"
        open
        onOpenChange={onOpenChange}
      />
    )
    expect(screen.getByRole("button", { name: "Restore file" })).toBeDisabled()
  })
})
