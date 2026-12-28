// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getCurrentUserProfileQueryKey } from "@/api/generated/hooks/identity/useGetCurrentUserProfile"
import { getMySessionsQueryKey } from "@/api/generated/hooks/identity/useGetMySessions"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  toastAddMock,
  uploadMutateAsyncMock,
  setImageMutateAsyncMock,
  revokeSessionMutateMock,
  revokeAllMutateMock,
  updateProfileMutateAsyncMock,
  changePasswordMutateAsyncMock,
  capturedOptions,
} = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  uploadMutateAsyncMock: vi.fn(),
  setImageMutateAsyncMock: vi.fn(),
  revokeSessionMutateMock: vi.fn(),
  revokeAllMutateMock: vi.fn(),
  updateProfileMutateAsyncMock: vi.fn(),
  changePasswordMutateAsyncMock: vi.fn(),
  capturedOptions: {
    setImage: {} as Record<string, (...args: unknown[]) => void>,
    revokeSession: {} as Record<string, (...args: unknown[]) => void>,
    revokeAll: {} as Record<string, (...args: unknown[]) => void>,
    updateProfile: {} as Record<string, (...args: unknown[]) => void>,
    changePassword: {} as Record<string, (...args: unknown[]) => void>,
  },
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAddMock },
}))

vi.mock("@/hooks/use-files-queries", () => ({
  useUploadFilePipelineMutation: () => ({
    mutateAsync: uploadMutateAsyncMock,
    isPending: false,
  }),
}))

vi.mock("@/api/generated/hooks/identity/useSetProfileImage", () => ({
  useSetProfileImage: (opts: { mutation: Record<string, (...args: unknown[]) => void> }) => {
    capturedOptions.setImage = opts.mutation
    return {
      mutateAsync: async (vars: unknown) => {
        try {
          const res = await setImageMutateAsyncMock(vars)
          opts.mutation.onSuccess?.(res, vars)
          return res
        } catch (err) {
          opts.mutation.onError?.(err, vars)
          throw err
        }
      },
      isPending: false,
      isError: false,
    }
  },
}))

vi.mock("@/api/generated/hooks/identity/useRevokeSession", () => ({
  useRevokeSession: (opts: { mutation: Record<string, (...args: unknown[]) => void> }) => {
    capturedOptions.revokeSession = opts.mutation
    return { mutate: revokeSessionMutateMock, isPending: false }
  },
}))

vi.mock("@/api/generated/hooks/identity/useRevokeAllSessions", () => ({
  useRevokeAllSessions: (opts: { mutation: Record<string, (...args: unknown[]) => void> }) => {
    capturedOptions.revokeAll = opts.mutation
    return { mutate: revokeAllMutateMock, isPending: false }
  },
}))

vi.mock("@/api/generated/hooks/identity/useUpdateUserProfile", () => ({
  useUpdateUserProfile: (opts: { mutation: Record<string, (...args: unknown[]) => void> }) => {
    capturedOptions.updateProfile = opts.mutation
    return { mutateAsync: updateProfileMutateAsyncMock, isPending: false }
  },
}))

vi.mock("@/api/generated/hooks/identity/useChangePassword", () => ({
  useChangePassword: (opts: { mutation: Record<string, (...args: unknown[]) => void> }) => {
    capturedOptions.changePassword = opts.mutation
    return { mutateAsync: changePasswordMutateAsyncMock, isPending: false }
  },
}))

import { useProfileMutations } from "@/hooks/use-profile-mutations"

describe("useProfileMutations", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    uploadMutateAsyncMock.mockReset()
    setImageMutateAsyncMock.mockReset()
    revokeSessionMutateMock.mockReset()
    revokeAllMutateMock.mockReset()
    updateProfileMutateAsyncMock.mockReset()
    changePasswordMutateAsyncMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("uploads a profile picture, sets publicUrl, invalidates profile cache, and toasts success", async () => {
    const qc = createTestQueryClient()
    qc.setQueryData(getCurrentUserProfileQueryKey(), {})
    uploadMutateAsyncMock.mockResolvedValue({ publicUrl: "https://cdn.example/avatar.png" })
    setImageMutateAsyncMock.mockResolvedValue({})

    const { result } = renderHook(() => useProfileMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    const file = new File(["img"], "avatar.png", { type: "image/png" })
    await act(async () => {
      await result.current.uploadAndSetProfileImage(file, "u-1")
    })

    expect(uploadMutateAsyncMock).toHaveBeenCalledWith({
      file,
      ownerType: "User",
      ownerId: "u-1",
      visibility: "Public",
    })
    expect(setImageMutateAsyncMock).toHaveBeenCalledWith({
      body: { imageUrl: "https://cdn.example/avatar.png" },
    })
    expect(qc.getQueryState(getCurrentUserProfileQueryKey())?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Profile picture updated",
    })
  })

  it("toasts error when upload returns no publicUrl and removes profile image cleanly", async () => {
    uploadMutateAsyncMock.mockResolvedValue({ publicUrl: "" })
    setImageMutateAsyncMock.mockResolvedValue({})
    const { result } = renderHook(() => useProfileMutations(), {
      wrapper: createQueryWrapper(),
    })

    await act(async () => {
      await result.current.uploadAndSetProfileImage(new File(["x"], "a.png"))
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        title: "Failed to upload profile picture",
      })
    )

    toastAddMock.mockClear()
    await act(async () => {
      await result.current.removeProfileImage()
    })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Profile picture removed",
    })
  })

  it("dispatches only a single error toast when setProfileImage rejects after upload succeeds", async () => {
    uploadMutateAsyncMock.mockResolvedValue({ publicUrl: "https://cdn.example/a.png" })
    setImageMutateAsyncMock.mockRejectedValue(new Error("Save failed"))

    const { result } = renderHook(() => useProfileMutations(), {
      wrapper: createQueryWrapper(),
    })

    await act(async () => {
      await result.current.uploadAndSetProfileImage(new File(["x"], "a.png"))
    })

    expect(toastAddMock).toHaveBeenCalledTimes(1)
  })

  it("wires profile, password, and session mutation callbacks correctly", async () => {
    const qc = createTestQueryClient()
    qc.setQueryData(getCurrentUserProfileQueryKey(), {})
    qc.setQueryData(getMySessionsQueryKey(), [])

    const { result } = renderHook(() => useProfileMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      result.current.revokeSession("s-1")
      result.current.revokeAllSessions()
      void result.current.updateProfile({ firstName: "Ada" } as never)
      void result.current.changePassword({ currentPassword: "a", newPassword: "b" } as never)
      capturedOptions.revokeSession.onSuccess?.()
      capturedOptions.revokeAll.onSuccess?.()
      capturedOptions.updateProfile.onSuccess?.()
      capturedOptions.changePassword.onSuccess?.()
      capturedOptions.changePassword.onError?.(new Error("Wrong password"))
    })

    expect(revokeSessionMutateMock).toHaveBeenCalledWith({ path: { sessionId: "s-1" } })
    expect(revokeAllMutateMock).toHaveBeenCalledWith({ body: {} })
    expect(qc.getQueryState(getMySessionsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(getCurrentUserProfileQueryKey())?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "success", title: "Session revoked" })
    )
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "success", title: "Password changed" })
    )
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Failed to change password" })
    )
  })
})
