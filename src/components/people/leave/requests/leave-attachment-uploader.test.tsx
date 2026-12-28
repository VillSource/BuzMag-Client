// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LeaveAttachmentUploader } from "@/components/people/leave/requests/leave-attachment-uploader"

const mockMutateAsync = vi.fn()
const mockToastAdd = vi.fn()
const mockUseUpload = vi.fn()

vi.mock("@/hooks/use-files-queries", () => ({
  useUploadFilePipelineMutation: () => mockUseUpload(),
}))

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: (...args: unknown[]) => mockToastAdd(...args),
  },
}))

describe("LeaveAttachmentUploader", () => {
  beforeEach(() => {
    mockUseUpload.mockReturnValue({
      isPending: false,
      mutateAsync: mockMutateAsync,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows Required badge when required is true", () => {
    render(
      <LeaveAttachmentUploader employeeId="emp-1" attachmentRefs={[]} required onChange={vi.fn()} />
    )
    expect(screen.getByText("Required")).toBeInTheDocument()
  })

  it("handles mixed upload results, keeping succeeded files and toasting errors", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    mockMutateAsync
      .mockResolvedValueOnce({ id: "file-1" })
      .mockRejectedValueOnce(new Error("Upload failed"))

    const { container } = render(
      <LeaveAttachmentUploader
        employeeId="emp-1"
        attachmentRefs={["existing-1"]}
        onChange={onChange}
      />
    )

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const good = new File(["ok"], "doctor-note.pdf", { type: "application/pdf" })
    const bad = new File(["nope"], "bad.pdf", { type: "application/pdf" })

    await user.upload(input, [good, bad])

    expect(onChange).toHaveBeenCalledWith(["existing-1", "file-1"])
    expect(mockToastAdd).toHaveBeenCalledTimes(1)
    expect(mockToastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        title: "Upload failed (bad.pdf)",
      })
    )
  })

  it("removes an attachment ref when its remove button is clicked", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <LeaveAttachmentUploader
        employeeId="emp-1"
        attachmentRefs={["file-a", "file-b"]}
        onChange={onChange}
      />
    )

    const removeButtons = screen.getAllByRole("button", { name: "Remove attachment" })
    await user.click(removeButtons[0])

    expect(onChange).toHaveBeenCalledWith(["file-b"])
  })

  it("disables upload button while upload is pending", () => {
    mockUseUpload.mockReturnValue({
      isPending: true,
      mutateAsync: mockMutateAsync,
    })

    render(<LeaveAttachmentUploader employeeId="emp-1" attachmentRefs={[]} onChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: /upload file/i })).toBeDisabled()
  })
})
