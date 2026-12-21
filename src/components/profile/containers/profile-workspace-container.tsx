import * as React from "react"
import {
  ProfilePasswordSecuritySection,
  ProfileWorkspaceAccessSection,
} from "@/components/profile/profile-access-sections"
import { ProfileSessionsSection } from "@/components/profile/profile-sessions-section"
import {
  ProfileEmploymentSection,
  ProfilePayrollSection,
  ProfilePreferencesSection,
} from "@/components/profile/profile-erp-sections"
import type { ProfileSectionId } from "@/components/profile/profile-nav"
import { ProfilePublicSection } from "@/components/profile/profile-public-section"
import { ProfileRevokeAllDialog } from "@/components/profile/profile-revoke-all-dialog"
import {
  ProfileSettingsSidebar,
  ProfileSettingsTopBar,
} from "@/components/profile/profile-settings-sidebar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useProfileMutations } from "@/hooks/use-profile-mutations"
import { useProfileQueries } from "@/hooks/use-profile-queries"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function ProfileActiveSectionContent({
  activeSection,
  viewModel,
  isLoadingSessions,
  mutations,
  onRequestRevokeAll,
}: {
  activeSection: ProfileSectionId
  viewModel: ProfileViewModel
  isLoadingSessions: boolean
  mutations: ReturnType<typeof useProfileMutations>
  onRequestRevokeAll: () => void
}) {
  switch (activeSection) {
    case "public-profile":
      return (
        <ProfilePublicSection
          key={viewModel.identity.id || "public"}
          viewModel={viewModel}
          isSaving={mutations.isUpdatingProfile}
          isUpdatingImage={mutations.isUpdatingImage}
          onSave={mutations.updateProfile}
          onUploadImage={(file) =>
            mutations.uploadAndSetProfileImage(file, viewModel.identity.id)
          }
          onRemoveImage={mutations.removeProfileImage}
        />
      )
    case "employment":
      return <ProfileEmploymentSection viewModel={viewModel} />
    case "preferences":
      return <ProfilePreferencesSection viewModel={viewModel} />
    case "payroll":
      return <ProfilePayrollSection viewModel={viewModel} />
    case "security":
      return (
        <ProfilePasswordSecuritySection
          viewModel={viewModel}
          isChangingPassword={mutations.isChangingPassword}
          onChangePassword={mutations.changePassword}
        />
      )
    case "sessions":
      return (
        <ProfileSessionsSection
          sessions={viewModel.sessions}
          isLoading={isLoadingSessions}
          isRevokingSession={mutations.isRevokingSession}
          isRevokingAll={mutations.isRevokingAll}
          onRevokeSession={mutations.revokeSession}
          onRequestRevokeAll={onRequestRevokeAll}
        />
      )
    case "access":
      return <ProfileWorkspaceAccessSection viewModel={viewModel} />
  }
}

export function ProfileWorkspaceContainer() {
  const [activeSection, setActiveSection] =
    React.useState<ProfileSectionId>("public-profile")
  const [revokeAllOpen, setRevokeAllOpen] = React.useState(false)

  const { viewModel, isLoadingProfile, isLoadingSessions, refetchAll } =
    useProfileQueries()
  const mutations = useProfileMutations()

  if (isLoadingProfile && !viewModel.fallbackUser) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-14 w-full" />
        <div className="flex gap-8">
          <Skeleton className="hidden h-72 w-56 md:block" />
          <Skeleton className="h-96 flex-1" />
        </div>
      </div>
    )
  }

  return (
    <>
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6">
          <ProfileSettingsTopBar
            viewModel={viewModel}
            isRefreshing={isLoadingProfile || isLoadingSessions}
            onRefresh={refetchAll}
          />

          <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
            <ProfileSettingsSidebar
              activeSection={activeSection}
              onSelectSection={setActiveSection}
            />

            <div className="min-w-0 flex-1 pb-8">
              <ProfileActiveSectionContent
                activeSection={activeSection}
                viewModel={viewModel}
                isLoadingSessions={isLoadingSessions}
                mutations={mutations}
                onRequestRevokeAll={() => setRevokeAllOpen(true)}
              />
            </div>
          </div>
        </div>
      </ScrollArea>

      <ProfileRevokeAllDialog
        open={revokeAllOpen}
        onOpenChange={setRevokeAllOpen}
        isRevoking={mutations.isRevokingAll}
        onConfirm={mutations.revokeAllSessions}
      />
    </>
  )
}
