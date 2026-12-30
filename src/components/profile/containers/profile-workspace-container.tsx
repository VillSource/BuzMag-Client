import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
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
}: Readonly<{
  activeSection: ProfileSectionId
  viewModel: ProfileViewModel
  isLoadingSessions: boolean
  mutations: ReturnType<typeof useProfileMutations>
  onRequestRevokeAll: () => void
}>) {
  switch (activeSection) {
    case "public-profile":
      return (
        <ProfilePublicSection
          key={viewModel.identity.id || "public"}
          viewModel={viewModel}
          isSaving={mutations.isUpdatingProfile}
          isUpdatingImage={mutations.isUpdatingImage}
          onSave={mutations.updateProfile}
          onUploadImage={(file) => mutations.uploadAndSetProfileImage(file, viewModel.identity.id)}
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

function ProfileWorkspaceSkeleton() {
  const { t: _profileT } = useProfileTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={_profileT("profile.text.kbbe4cbd55c", { defaultValue: "Loading profile" })}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3 border-b pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <Skeleton className="h-5 w-40 max-w-full" />
            <Skeleton className="h-3.5 w-56 max-w-full" />
          </div>
        </div>
        <Skeleton className="size-8 shrink-0 rounded-md" />
      </div>

      <div className="flex gap-2 overflow-hidden md:hidden">
        <Skeleton className="h-8 w-24 shrink-0 rounded-md" />
        <Skeleton className="h-8 w-24 shrink-0 rounded-md" />
        <Skeleton className="h-8 w-24 shrink-0 rounded-md" />
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
        <div className="hidden w-56 shrink-0 flex-col gap-4 md:flex">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="mb-1 h-3 w-16" />
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="mb-1 h-3 w-20" />
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-col gap-1.5 border-b pb-3">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          </div>
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>
    </div>
  )
}

export function ProfileWorkspaceContainer() {
  const [activeSection, setActiveSection] = React.useState<ProfileSectionId>("public-profile")
  const [revokeAllOpen, setRevokeAllOpen] = React.useState(false)

  const { viewModel, isLoadingProfile, isLoadingSessions, refetchAll } = useProfileQueries()
  const mutations = useProfileMutations()

  if (isLoadingProfile && !viewModel.fallbackUser) {
    return <ProfileWorkspaceSkeleton />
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
