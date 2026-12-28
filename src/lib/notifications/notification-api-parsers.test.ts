import { afterEach, describe, expect, it, vi } from "vitest"
import {
  mapRealtimeNotificationToItem,
  normalizeNotificationItem,
  parseNotificationsListResponse,
  parseUnreadNotificationCountResponse,
} from "@/lib/notifications/notification-api-parsers"

describe("notification-api-parsers (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  describe("normalizeNotificationItem", () => {
    it("returns null for non-records, arrays, or missing/blank id", () => {
      expect(normalizeNotificationItem(null)).toBeNull()
      expect(normalizeNotificationItem(undefined)).toBeNull()
      expect(normalizeNotificationItem([])).toBeNull()
      expect(normalizeNotificationItem("str")).toBeNull()
      expect(normalizeNotificationItem({})).toBeNull()
      expect(normalizeNotificationItem({ id: "   " })).toBeNull()
      expect(normalizeNotificationItem({ id: 42 })).toBeNull()
    })

    it("normalizes fields, falls back across aliases, and computes relative timestamp and initials", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-01T12:00:00Z"))

      const item = normalizeNotificationItem({
        id: " n-1 ",
        title: "New Comment",
        description: "Alice replied",
        createdOnUtc: "2026-06-01T11:55:00Z",
        readAtUtc: "2026-06-01T11:56:00Z",
        source: "chat.service",
        link: "/chat/general",
        type: "chat.message",
      })

      expect(item).toMatchObject({
        id: "n-1",
        title: "New Comment",
        description: "Alice replied",
        read: true,
        link: "/chat/general",
        source: "chat.service",
        type: "chat.message",
        createdAtUtc: "2026-06-01T11:55:00Z",
        moduleId: "chat",
        actorInitials: "CS",
      })
      expect(item?.timestamp).toContain("5 minutes ago")
    })

    it("defaults title to Notification, timestamp to Just now on invalid date, and infers approvals for workflow.task", () => {
      const item = normalizeNotificationItem({
        id: "n-2",
        createdAtUtc: "invalid-date",
        type: "workflow.task",
      })
      expect(item).toMatchObject({
        id: "n-2",
        title: "Notification",
        description: "",
        timestamp: "Just now",
        read: false,
        moduleId: "approvals",
        menuId: "awaiting",
        actorInitials: "NO",
      })
    })

    it("resolves isRead precedence: isRead > read > readAtUtc", () => {
      expect(normalizeNotificationItem({ id: "a", isRead: false, read: true })?.read).toBe(false)
      expect(normalizeNotificationItem({ id: "b", read: true })?.read).toBe(true)
      expect(normalizeNotificationItem({ id: "c", readAtUtc: "2026-06-01T00:00:00Z" })?.read).toBe(
        true
      )
      expect(normalizeNotificationItem({ id: "d", readAtUtc: "  " })?.read).toBe(false)
    })

    it("infers module location from link prefixes and source fallback", () => {
      expect(normalizeNotificationItem({ id: "1", link: "/files/123" })?.moduleId).toBe("files")
      expect(normalizeNotificationItem({ id: "2", link: "/approvals/9" })?.moduleId).toBe(
        "approvals"
      )
      expect(normalizeNotificationItem({ id: "3", source: "CHAT" })?.moduleId).toBe("chat")
      expect(normalizeNotificationItem({ id: "4", source: "unknown" })?.moduleId).toBeUndefined()
    })
  })

  describe("parseNotificationsListResponse", () => {
    it("extracts arrays from raw array, items, data, and notifications wrappers", () => {
      expect(parseNotificationsListResponse([{ id: "1" }, null, { bad: true }])).toHaveLength(1)
      expect(parseNotificationsListResponse({ items: [{ id: "1" }] })).toHaveLength(1)
      expect(parseNotificationsListResponse({ data: [{ id: "1" }] })).toHaveLength(1)
      expect(parseNotificationsListResponse({ notifications: [{ id: "1" }] })).toHaveLength(1)
      expect(parseNotificationsListResponse(null)).toEqual([])
      expect(parseNotificationsListResponse({})).toEqual([])
    })
  })

  describe("parseUnreadNotificationCountResponse", () => {
    it("clamps numbers and wrapper aliases at >= 0", () => {
      expect(parseUnreadNotificationCountResponse(7)).toBe(7)
      expect(parseUnreadNotificationCountResponse(-2)).toBe(0)
      expect(parseUnreadNotificationCountResponse(Number.NaN)).toBe(0)
      expect(parseUnreadNotificationCountResponse({ unreadCount: 4 })).toBe(4)
      expect(parseUnreadNotificationCountResponse({ data: { count: "9" } })).toBe(9)
      expect(parseUnreadNotificationCountResponse({ total: -5 })).toBe(0)
      expect(parseUnreadNotificationCountResponse({ total: "abc" })).toBe(0)
      expect(parseUnreadNotificationCountResponse(null)).toBe(0)
    })
  })

  describe("mapRealtimeNotificationToItem", () => {
    it("maps payload as unread notification with inferred location and initials", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-01T12:00:00Z"))

      const item = mapRealtimeNotificationToItem({
        id: "rt-1",
        title: "Approval Needed",
        body: "Leave request #42",
        link: "/approvals/42",
        source: "hr workflow",
        type: "workflow.task",
        createdAtUtc: "2026-06-01T12:00:00Z",
      })
      expect(item).toMatchObject({
        id: "rt-1",
        title: "Approval Needed",
        description: "Leave request #42",
        read: false,
        moduleId: "approvals",
        actorInitials: "HW",
      })
    })
  })

  describe("defect audit (black-box)", () => {
    it("trims whitespace-only realtime notification titles to 'Notification'", () => {
      const item = mapRealtimeNotificationToItem({
        id: "rt-ws",
        title: "   ",
        body: "Body",
        createdAtUtc: "2026-06-01T12:00:00Z",
      })
      expect(item.title).toBe("Notification")
    })

    it("truncates fractional unread notification counts to an integer", () => {
      expect(parseUnreadNotificationCountResponse({ unreadCount: 3.7 })).toBe(3)
    })

    it("does not falsely match unrelated route prefixes as module paths", () => {
      expect(
        normalizeNotificationItem({ id: "p-1", link: "/chatroom/1" })?.moduleId
      ).toBeUndefined()
      expect(
        normalizeNotificationItem({ id: "p-2", link: "/filesystem/1" })?.moduleId
      ).toBeUndefined()
      expect(
        normalizeNotificationItem({ id: "p-3", link: "/approvals-archive" })?.moduleId
      ).toBeUndefined()
    })

    it("rejects dangerous javascript: links in normalized notifications", () => {
      const item = normalizeNotificationItem({
        id: "xss-1",
        link: "javascript:alert(1)",
      })
      expect(item?.link).toBeNull()
    })
  })
})
