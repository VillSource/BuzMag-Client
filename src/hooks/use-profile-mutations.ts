import i18n from "@/lib/i18n"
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
            ? i18n.t("profile.feedback.photoUpdated")
            : i18n.t("profile.feedback.photoRemoved"),
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: i18n.t("profile.feedback.photoUpdateFailed"),
          description: formatProfileError(err, i18n.t("profile.feedback.photoSaveFallback")),
        })
      },
    },
  })

  const uploadAndSetProfileImage = async (file: File, userId?: string) => {
    let imageUrl: string
    try {
      const uploaded = await uploadFileMutation.mutateAsync({
        file,
        ownerType: "User",
        ownerId: userId || null,
        visibility: "Public",
      })
      if (!uploaded?.publicUrl) {
        throw new Error(i18n.t("profile.feedback.photoMissingUrl"))
      }
      imageUrl = uploaded.publicUrl
    } catch (err) {
      toast.add({
        type: "error",
        title: i18n.t("profile.feedback.photoUploadFailed"),
        description: formatProfileError(err, i18n.t("profile.feedback.photoUploadFallback")),
      })
      return
    }

    try {
      await setProfileImageMutation.mutateAsync({ body: { imageUrl } })
    } catch {
      // The image mutation reports this failure through its onError callback.
    }
  }

  return {
    uploadAndSetProfileImage,
    removeProfileImage: () => setProfileImageMutation.mutateAsync({ body: { imageUrl: null } }),
    isUpdatingImage: uploadFileMutation.isPending || setProfileImageMutation.isPending,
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
        toast.add({ type: "success", title: i18n.t("profile.feedback.sessionRevoked") })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: i18n.t("profile.feedback.sessionRevokeFailed"),
          description: formatProfileError(err, i18n.t("profile.feedback.sessionRevokeFallback")),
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
          title: i18n.t("profile.feedback.othersRevoked"),
          description: i18n.t("profile.feedback.othersDescription"),
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: i18n.t("profile.feedback.sessionsFailed"),
          description: formatProfileError(err, i18n.t("profile.feedback.sessionsFallback")),
        })
      },
    },
  })

  return {
    revokeSession: (sessionId: string) => revokeSessionMutation.mutate({ path: { sessionId } }),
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
          title: i18n.t("profile.feedback.profileUpdated"),
          description: i18n.t("profile.feedback.profileSaved"),
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: i18n.t("profile.feedback.profileFailed"),
          description: formatProfileError(err, i18n.t("profile.feedback.profileFallback")),
        })
      },
    },
  })

  const changePasswordMutation = useChangePassword({
    mutation: {
      onSuccess: () => {
        toast.add({
          type: "success",
          title: i18n.t("profile.feedback.passwordChanged"),
          description: i18n.t("profile.feedback.passwordUpdated"),
        })
      },
      onError: (err) => {
        toast.add({
          type: "error",
          title: i18n.t("profile.feedback.passwordFailed"),
          description: formatProfileError(err, i18n.t("profile.feedback.passwordFallback")),
        })
      },
    },
  })

  return {
    updateProfile: (body: UpdateUserCommand) => updateProfileMutation.mutateAsync({ body }),
    isUpdatingProfile: updateProfileMutation.isPending,
    changePassword: (body: ChangePasswordCommand) => changePasswordMutation.mutateAsync({ body }),
    isChangingPassword: changePasswordMutation.isPending,
    ...imageMutations,
    ...sessionMutations,
  }
}
