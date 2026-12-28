// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import { PersonDetailContent } from "@/components/people/persons/person-detail-content"

vi.mock("@/components/people/persons/person-workforce-tab", () => ({
  PersonWorkforceTab: ({ personRefId }: { personRefId: string }) => (
    <div data-testid="workforce-tab">{personRefId}</div>
  ),
}))

vi.mock("@/components/people/persons/person-sensitive-tab", () => ({
  PersonSensitiveTab: ({ personRefId }: { personRefId: string }) => (
    <div data-testid="sensitive-tab">{personRefId}</div>
  ),
}))

function createPerson(overrides?: Partial<PersonDetailDto>): PersonDetailDto {
  return {
    referenceId: "per-1",
    title: "Ms.",
    fullName: "Jane Doe",
    internationalTitle: "Ms.",
    internationalFullName: "Jane Doe",
    nickname: "Janey",
    primaryWorkEmail: "jane@co.com",
    workPhone: "02-111-2222",
    userId: null,
    isActive: true,
    createdOnUtc: "2026-01-10T00:00:00Z",
    nameHistory: [
      {
        referenceId: "nh-1",
        title: "Ms.",
        fullName: "Jane Roe",
        internationalFullName: "Jane Roe",
        effectiveFrom: "2020-01-01T00:00:00Z",
        effectiveTo: "2025-12-31T00:00:00Z",
        changeReason: "Marriage",
      },
    ],
    ...overrides,
  } as PersonDetailDto
}

describe("PersonDetailContent", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <PersonDetailContent
        item={undefined}
        isLoading={false}
        isError
        onRetry={onRetry}
        onEditContact={vi.fn()}
        onChangeLegalName={vi.fn()}
        onBindUser={vi.fn()}
        onUnbindUser={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("Could not load person profile")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders Overview actions, name history, and switches tabs", async () => {
    const user = userEvent.setup()
    const item = createPerson()
    const onEditContact = vi.fn()
    const onBindUser = vi.fn()
    const onToggleActive = vi.fn()
    const onDelete = vi.fn()

    render(
      <PersonDetailContent
        item={item}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEditContact={onEditContact}
        onChangeLegalName={vi.fn()}
        onBindUser={onBindUser}
        onUnbindUser={vi.fn()}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
      />
    )

    expect(screen.getByText("Unbound")).toBeInTheDocument()
    expect(screen.getByText("Reason: Marriage")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /edit contact/i }))
    expect(onEditContact).toHaveBeenCalledWith(item)

    await user.click(screen.getByRole("button", { name: /bind user/i }))
    expect(onBindUser).toHaveBeenCalledWith(item)

    await user.click(screen.getByRole("button", { name: /deactivate/i }))
    expect(onToggleActive).toHaveBeenCalledWith(item)

    await user.click(screen.getByRole("button", { name: /delete/i }))
    expect(onDelete).toHaveBeenCalledWith(item)

    await user.click(screen.getByRole("tab", { name: /workforce/i }))
    expect(screen.getByTestId("workforce-tab")).toHaveTextContent("per-1")

    await user.click(screen.getByRole("tab", { name: /sensitive/i }))
    expect(screen.getByTestId("sensitive-tab")).toHaveTextContent("per-1")
  })

  it("shows Unbind user and Activate when person is bound and inactive", () => {
    render(
      <PersonDetailContent
        item={createPerson({ userId: "usr-42", isActive: false })}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEditContact={vi.fn()}
        onChangeLegalName={vi.fn()}
        onBindUser={vi.fn()}
        onUnbindUser={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: /unbind user/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /activate/i })).toBeInTheDocument()
    expect(screen.getByText("usr-42")).toBeInTheDocument()
  })
})
