// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"
import { FilesResourceSidebar } from "./files-resource-sidebar"

const resources: FileOwnerTypeResource[] = [
  {
    ownerType: "Personal",
    label: "Personal Drive",
    description: "Private uploads",
    icon: "hard-drive",
    slug: "personal",
    canUpload: true,
  },
  {
    ownerType: "Chat",
    label: "Chat Attachments",
    description: "Files from chat",
    icon: "message-square",
    slug: "chat",
    canUpload: false,
  },
]

const storageSummary = {
  totalBytes: 4096,
  totalCount: 5,
  countsByCategory: {
    Image: 2,
    Document: 2,
    Archive: 1,
  },
  countsByOwnerType: {
    Personal: 3,
    Chat: 0,
  },
}

afterEach(() => {
  cleanup()
})

describe("FilesResourceSidebar", () => {
  it("renders resources, system views, counts, and storage footer", async () => {
    const user = userEvent.setup()
    const onSelectView = vi.fn()

    render(
      <FilesResourceSidebar
        resources={resources}
        activeViewId="Personal"
        storageSummary={storageSummary}
        onSelectView={onSelectView}
      />
    )

    expect(screen.getByText("5 items")).toBeInTheDocument()
    expect(screen.getByText("4.00 KB")).toBeInTheDocument()
    expect(screen.getByText("2 images")).toBeInTheDocument()
    expect(screen.getByText("2 docs")).toBeInTheDocument()
    expect(screen.getByText("1 archives")).toBeInTheDocument()

    const personalBtn = screen.getByRole("button", { name: /Personal Drive/i })
    expect(personalBtn).toHaveAttribute("aria-current", "page")

    await user.click(screen.getByRole("button", { name: /Chat Attachments/i }))
    expect(onSelectView).toHaveBeenCalledWith("Chat")

    await user.click(screen.getByRole("button", { name: /All My Files/i }))
    expect(onSelectView).toHaveBeenCalledWith("all")

    await user.click(screen.getByRole("button", { name: /Shared with me/i }))
    expect(onSelectView).toHaveBeenCalledWith("shared")

    await user.click(screen.getByRole("button", { name: /Trash/i }))
    expect(onSelectView).toHaveBeenCalledWith("trash")
  })
})
