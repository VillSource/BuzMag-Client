import * as React from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "@tanstack/react-router"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { WorkerStatusBadge } from "@/components/people/shared/people-primitives"
import { WorkerDetailContent } from "@/components/people/workers/worker-detail-content"
import { WorkerLifecycleModal } from "@/components/people/workers/worker-lifecycle-modal"
import { WorkerTermsModal } from "@/components/people/workers/worker-terms-modal"
import { Badge } from "@/components/ui/badge"
import { usePeopleWorkerDetailQuery, usePeopleWorkerMutations } from "@/hooks/use-people-workers"
import type { WorkerLifecycleKind } from "@/lib/people/people-api-parsers"

export function WorkerDetailPage({ refId }: Readonly<{ refId: string }>) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const detailQuery = usePeopleWorkerDetailQuery(refId)
  const mutations = usePeopleWorkerMutations()

  const [termsOpen, setTermsOpen] = React.useState(false)
  const [lifecycleKind, setLifecycleKind] = React.useState<WorkerLifecycleKind | null>(null)

  const item = detailQuery.data

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={t("people.conditional.backToWorkers")}
        onBack={() => void navigate({ to: "/people/workers" })}
        title={item ? `${item.fullName}` : t("people.conditional.workRelationshipTitle")}
        subtitle={item ? `${item.internationalFullName} · ${item.primaryWorkEmail}` : undefined}
        badges={
          item ? (
            <>
              <Badge variant="outline" className="font-mono">
                {item.workerCode}
              </Badge>
              <Badge variant="secondary">{item.workerType}</Badge>
              <WorkerStatusBadge status={item.currentStatus} />
            </>
          ) : undefined
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <WorkerDetailContent
          item={item}
          isLoading={detailQuery.isLoading}
          isError={detailQuery.isError}
          onRetry={() => void detailQuery.refetch()}
          onEditTerms={() => setTermsOpen(true)}
          onTriggerLifecycle={(_, kind) => setLifecycleKind(kind)}
        />
      </div>

      <WorkerTermsModal
        open={termsOpen}
        worker={item ?? null}
        isPending={mutations.isUpdatingTerms}
        onOpenChange={setTermsOpen}
        onSave={mutations.updateTerms}
      />
      <WorkerLifecycleModal
        kind={lifecycleKind}
        worker={item ?? null}
        mutations={mutations}
        onClose={() => setLifecycleKind(null)}
      />
    </div>
  )
}
