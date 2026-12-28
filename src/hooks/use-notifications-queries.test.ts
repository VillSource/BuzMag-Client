// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type * as UnreadCountMod from "@/api/generated/hooks/notifications/useGetUnreadNotificationCount"
import type * as ListNotificationsMod from "@/api/generated/hooks/notifications/useListNotifications"
import { getUnreadNotificationCountQueryKey } from "@/api/generated/hooks/notifications/useGetUnreadNotificationCount"
import { listNotificationsQueryKey } from "@/api/generated/hooks/notifications/useListNotifications"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  markReadMock,
  markAllReadMock,
  toastAddMock,
  useListNotificationsMock,
  useGetUnreadCountMock,
  useAppHubEventMock,
} = vi.hoisted(() => ({
  markReadMock: vi.fn(),
  markAllReadMock: vi.fn(),
  toastAddMock: vi.fn(),
  useListNotificationsMock: vi.fn(),
  useGetUnreadCountMock: vi.fn(),
  useAppHubEventMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

vi.mock("@/api/generated/clients/notifications/markNotificationRead", () => ({
  markNotificationRead: (args: unknown) => ({ unwrap: () => markReadMock(args) }),
}))

vi.mock("@/api/generated/clients/notifications/markAllNotificationsRead", () => ({
  markAllNotificationsRead: (args: unknown) => ({ unwrap: () => markAllReadMock(args) }),
}))

vi.mock("@/api/generated/hooks/notifications/useListNotifications", async (importOriginal) => {
  const actual = await importOriginal<typeof ListNotificationsMod>()
  return {
    ...actual,
    useListNotifications: useListNotificationsMock,
  }
})

vi.mock(
  "@/api/generated/hooks/notifications/useGetUnreadNotificationCount",
  async (importOriginal) => {
    const actual = await importOriginal<typeof UnreadCountMod>()
    return {
      ...actual,
      useGetUnreadNotificationCount: useGetUnreadCountMock,
    }
  }
)

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAddMock },
}))

vi.mock("@/lib/realtime", () => ({
  APP_HUB_EVENTS: { NotificationCreated: "NotificationCreated" },
  useAppHubEvent: useAppHubEventMock,
}))

import {
  useMarkAllNotificationsAsReadMutation,
  useMarkSingleNotificationReadMutation,
  useNotificationsListQuery,
  useNotificationsRealtimeListener,
  useUnreadNotificationCountQuery,
} from "@/hooks/use-notifications-queries"

const LIST_KEY = listNotificationsQueryKey({ query: { page: 1, pageSize: 50 } })
const COUNT_KEY = getUnreadNotificationCountQueryKey()

describe("use-notifications-queries", () => {
  beforeEach(() => {
    markReadMock.mockReset()
    markAllReadMock.mockReset()
    toastAddMock.mockReset()
    useListNotificationsMock.mockReset().mockReturnValue({ data: [] })
    useGetUnreadCountMock.mockReset().mockReturnValue({ data: 0 })
    useAppHubEventMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("configures list and unread count queries with enabled flag and select parsers", () => {
    renderHook(() => useNotificationsListQuery(false))
    renderHook(() => useUnreadNotificationCountQuery(true))

    expect(useListNotificationsMock).toHaveBeenCalledWith(
      { query: { page: 1, pageSize: 50 } },
      { query: { enabled: false, select: expect.any(Function) } }
    )
    expect(useGetUnreadCountMock).toHaveBeenCalledWith({
      query: { enabled: true, select: expect.any(Function) },
    })
  })

  it("optimistically marks a single notification read and rolls back on error", async () => {
    const qc = createTestQueryClient()
    const initialList = {
      items: [
        { id: "n1", title: "One", message: "m1", isRead: false, createdAt: "2026-01-01T00:00:00Z" },
        { id: "n2", title: "Two", message: "m2", isRead: false, createdAt: "2026-01-01T00:00:00Z" },
      ],
    }
    qc.setQueryData(LIST_KEY, initialList)
    qc.setQueryData(COUNT_KEY, { count: 2 })

    markReadMock.mockRejectedValueOnce(new Error("boom"))
    const { result } = renderHook(() => useMarkSingleNotificationReadMutation(), {
      wrapper: createQueryWrapper(qc),
    })

    await act(async () => {
      await expect(result.current.mutateAsync({ path: { id: "n1" } })).rejects.toThrow("boom")
    })

    await waitFor(() => {
      expect(qc.getQueryData(LIST_KEY)).toEqual(initialList)
      expect(qc.getQueryState(COUNT_KEY)?.isInvalidated).toBe(true)
    })
  })

  it("optimistically marks all notifications read and zeroes unread count on success", async () => {
    const qc = createTestQueryClient()
    qc.setQueryData(LIST_KEY, {
      items: [
        { id: "n1", title: "One", message: "m1", isRead: false, createdAt: "2026-01-01T00:00:00Z" },
      ],
    })
    qc.setQueryData(COUNT_KEY, { count: 1 })
    markAllReadMock.mockResolvedValue({})

    const { result } = renderHook(() => useMarkAllNotificationsAsReadMutation(), {
      wrapper: createQueryWrapper(qc),
    })

    await act(async () => {
      await result.current.mutateAsync()
    })

    expect(markAllReadMock).toHaveBeenCalledWith({ throwOnError: true })
    expect(qc.getQueryData(COUNT_KEY)).toBe(0)
    expect(qc.getQueryState(LIST_KEY)?.isInvalidated).toBe(true)
  })

  it("handles realtime NotificationCreated events, deduplicates, invalidates approvals for workflow.task, and ignores empty payloads", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(LIST_KEY, [])
    qc.setQueryData(COUNT_KEY, 1)
    qc.setQueryData(approvalQueryKeys.all, {})

    renderHook(() => useNotificationsRealtimeListener(), {
      wrapper: createQueryWrapper(qc),
    })

    const handler = useAppHubEventMock.mock.calls[0][1] as (payload: unknown) => void
    act(() => {
      handler(null)
      handler({ id: "rt-1", title: "Task assigned", body: "Please review", type: "workflow.task" })
      handler({ id: "rt-1", title: "Task assigned", body: "Please review", type: "workflow.task" })
    })

    const list = qc.getQueryData<Array<{ id: string }>>(LIST_KEY)
    expect(list).toHaveLength(1)
    expect(list?.[0].id).toBe("rt-1")
    expect(qc.getQueryData(COUNT_KEY)).toBe(2)
    expect(qc.getQueryState(approvalQueryKeys.all)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledTimes(2)
  })
})
