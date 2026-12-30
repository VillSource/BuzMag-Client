import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import type { UpdateLegalEntityProfileRequest } from "@/api/generated/types/UpdateLegalEntityProfileRequest"
import {
  LegalEntityBranchesTab,
  LegalEntityProfileTab,
} from "@/components/organization/legal-entities/legal-entity-detail-tabs"
import { LegalEntityOverviewTab } from "@/components/organization/legal-entities/legal-entity-overview-tab"
import {
  OrgDetailSkeleton,
  OrgErrorState,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface LegalEntityDetailContentProps {
  entity: LegalEntityDetailResponse | undefined
  isLoading: boolean
  isError: boolean
  isSavingProfile: boolean
  onRetry: () => void
  onEdit: (entity: LegalEntityDetailResponse) => void
  onDelete: (entity: LegalEntityDetailResponse) => void
  onSaveProfile: (refId: string, body: UpdateLegalEntityProfileRequest) => Promise<unknown>
}

export function LegalEntityDetailContent({
  entity,
  isLoading,
  isError,
  isSavingProfile,
  onRetry,
  onEdit,
  onDelete,
  onSaveProfile,
}: Readonly<LegalEntityDetailContentProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={8} />
  }

  if (isError || !entity) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.ka7b2d2f38b", {
          defaultValue: "Could not load legal entity",
        })}
        description={_adminOrgT("organization.text.k04b28b8b42", {
          defaultValue: "Verify your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">
            {_adminOrgT("organization.text.k0efc2e6be4", { defaultValue: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="profile">
            {_adminOrgT("organization.text.kff4fc0276e", { defaultValue: "Profile" })}
          </TabsTrigger>
          <TabsTrigger value="branches">
            {_adminOrgT("organization.text.kf578227926", { defaultValue: "Branches" })}
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {entity.branches.length}
            </Badge>
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <LegalEntityOverviewTab entity={entity} onEdit={onEdit} onDelete={onDelete} />
      </TabsContent>
      <TabsContent value="profile" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <LegalEntityProfileTab
            key={entity.refId}
            entity={entity}
            isSaving={isSavingProfile}
            onSave={onSaveProfile}
          />
        </ScrollArea>
      </TabsContent>
      <TabsContent value="branches" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <LegalEntityBranchesTab entity={entity} />
        </ScrollArea>
      </TabsContent>
    </Tabs>
  )
}
