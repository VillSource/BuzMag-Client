import { useQueryClient } from "@tanstack/react-query"
import { useChangePassword } from "@/api/generated/hooks/identity/useChangePassword"
import { getCurrentUserProfileQueryKey } from "@/api/generated/hooks/identity/useGetCurrentUserProfile"
import { getMySessionsQueryKey } from "@/api/generated/hooks/identity/useGetMySessions"
import { useRevokeAllSessions } from "@/api/generated/hooks/identity/useRevokeAllSessions"
import { useRevokeSession } from "@/api/generated/hooks/identity/useRevokeSession"
import { useSetProfileImage } from "@/api/generated/hooks/identity/useSetProfileImage"
import { useUpdateUserProfile } from "@/api/generated/hooks/identity/useUpdateUserProfile"
import type { ChangePasswordCommand } from "@/api/generated/types/ChangePasswordCommand"
import type { UpdateUserCommand } from "@/api/generated/types/UpdateUserCommand"
import { toast } from "@/components/ui/toast"
import { useUploadFilePipelineMutation } from "@/hooks/use-files-queries"
import { formatProfileError } from "@/lib/profile/profile-parsers"

function useProfileImageMutations() {
  const queryClient = useQueryClient()
  const uploadFileMutation = useUploadFilePipelineMutation()

  const setProfileImageMutation = useSetProfileImage({
    mutation: {
      onSuccess: (_data, variables) => {
        void queryClient.invalidateQueries({
          queryKey: getCurrentUserProfileQueryKey(),
        })
        toast.add({
          type: "success",
          title: variables.body.imageUrl
            ? "Profile picture updated"
            : "Profile picture removed",
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: "Failed to update profile picture",
          description: formatProfileError(
            err,
            "Could not save profile picture."
          ),
        })
      },
    },
  })

  const uploadAndSetProfileImage = async (file: File, userId?: string) => {
    try {
      const uploaded = await uploadFileMutation.mutateAsync({
        file,
        ownerType: "User",
        ownerId: userId || null,
        visibility: "Public",
      })
      if (!uploaded?.publicUrl) {
        throw new Error("Uploaded file did not return a public URL.")
      }
      await setProfileImageMutation.mutateAsync({
        body: { imageUrl: uploaded.publicUrl },
      })
    } catch (err) {
      if (!setProfileImageMutation.isError) {
        toast.add({
          type: "error",
          title: "Failed to upload profile picture",
          description: formatProfileError(
            err,
            "Could not upload profile picture."
          ),
        })
      }
    }
  }

  return {
    uploadAndSetProfileImage,
    removeProfileImage: () =>
      setProfileImageMutation.mutateAsync({ body: { imageUrl: null } }),
    isUpdatingImage:
      uploadFileMutation.isPending || setProfileImageMutation.isPending,
  }
}

function useProfileSessionMutations() {
  const queryClient = useQueryClient()

  const revokeSessionMutation = useRevokeSession({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: getMySessionsQueryKey(),
        })
        toast.add({ type: "success", title: "Session revoked" })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: "Failed to revoke session",
          description: formatProfileError(err, "Could not revoke session."),
        })
      },
    },
  })

  const revokeAllMutation = useRevokeAllSessions({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: getMySessionsQueryKey(),
        })
        toast.add({
          type: "success",
          title: "Other sessions revoked",
          description: "All other active sessions have been signed out.",
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: "Failed to revoke sessions",
          description: formatProfileError(err, "Could not revoke sessions."),
        })
      },
    },
  })

  return {
    revokeSession: (sessionId: string) =>
      revokeSessionMutation.mutate({ path: { sessionId } }),
    isRevokingSession: revokeSessionMutation.isPending,
    revokeAllSessions: () => revokeAllMutation.mutate({ body: {} }),
    isRevokingAll: revokeAllMutation.isPending,
  }
}

export function useProfileMutations() {
  const queryClient = useQueryClient()
  const imageMutations = useProfileImageMutations()
  const sessionMutations = useProfileSessionMutations()

  const updateProfileMutation = useUpdateUserProfile({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: getCurrentUserProfileQueryKey(),
        })
        toast.add({
          type: "success",
          title: "Profile updated",
          description: "Your personal details have been saved.",
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: "Failed to update profile",
          description: formatProfileError(err, "Could not update your profile."),
        })
      },
    },
  })

  const changePasswordMutation = useChangePassword({
    mutation: {
      onSuccess: () => {
        toast.add({
          type: "success",
          title: "Password changed",
          description: "Your password has been updated successfully.",
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: "Failed to change password",
          description: formatProfileError(
            err,
            "Could not change password. Verify your current password."
          ),
        })
      },
    },
  })

  return {
    updateProfile: (body: UpdateUserCommand) =>
      updateProfileMutation.mutateAsync({ body }),
    isUpdatingProfile: updateProfileMutation.isPending,
    changePassword: (body: ChangePasswordCommand) =>
      changePasswordMutation.mutateAsync({ body }),
    isChangingPassword: changePasswordMutation.isPending,
    ...imageMutations,
    ...sessionMutations,
  }
}
