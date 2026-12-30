import { WorkerModalFooter } from "@/components/people/workers/worker-modal-footer"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { LifecycleKindFields } from "@/components/people/workers/worker-lifecycle-kind-fields"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { usePeopleWorkerMutations } from "@/hooks/use-people-workers"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
  type WorkerLifecycleKind,
} from "@/lib/people/people-api-parsers"

const TITLE_KEYS: Record<WorkerLifecycleKind, string> = {
  "confirm-probation": "peopleUi.workers.lifecycle.titles.confirmProbation",
  "extend-probation": "peopleUi.workers.lifecycle.titles.extendProbation",
  leave: "peopleUi.workers.lifecycle.titles.leave",
  "return-leave": "peopleUi.workers.lifecycle.titles.returnLeave",
  suspend: "peopleUi.workers.lifecycle.titles.suspend",
  reinstate: "peopleUi.workers.lifecycle.titles.reinstate",
  terminate: "peopleUi.workers.lifecycle.titles.terminate",
  rehire: "peopleUi.workers.lifecycle.titles.rehire",
  "cancel-pre-hire": "peopleUi.workers.lifecycle.titles.cancelPreHire",
}

export function WorkerLifecycleModal({
  kind,
  worker,
  mutations,
  onClose,
}: Readonly<{
  kind: WorkerLifecycleKind | null
  worker: WorkRelationshipDetailDto | null
  mutations: ReturnType<typeof usePeopleWorkerMutations>
  onClose: () => void
}>) {
  if (!kind || !worker) {
    return null
  }
  return (
    <WorkerLifecycleInner
      key={`${worker.referenceId}:${kind}`}
      kind={kind}
      worker={worker}
      mutations={mutations}
      onClose={onClose}
    />
  )
}

async function executeLifecycleTransition(opts: {
  kind: WorkerLifecycleKind
  refId: string
  dateUtc: string | null
  reason: string | null
  termCategory: string
  eligibleRehire: boolean
  rehireCategory: string
  rehirePositionId: string
  mutations: ReturnType<typeof usePeopleWorkerMutations>
}) {
  const { kind, refId, dateUtc, reason, mutations } = opts
  if (kind === "cancel-pre-hire") {
    return mutations.cancelPreHire(refId, { reason })
  }
  if (!dateUtc) {
    return
  }
  if (kind === "extend-probation") {
    return mutations.extendProbation(refId, { newProbationEndDateUtc: dateUtc, reason })
  }
  if (kind === "terminate") {
    return mutations.terminateWorker(refId, {
      terminationDateUtc: dateUtc,
      terminationCategory: opts.termCategory,
      isEligibleForRehire: opts.eligibleRehire,
      reason,
    })
  }
  if (kind === "rehire") {
    return mutations.rehireWorker(refId, {
      rehireDateUtc: dateUtc,
      engagementCategory: opts.rehireCategory,
      initialPrimaryPosition: opts.rehirePositionId
        ? { positionRefId: opts.rehirePositionId, ftePercentage: 100 }
        : null,
      reason,
    })
  }
  const simpleMap = {
    "confirm-probation": mutations.confirmProbation,
    leave: mutations.startLeave,
    "return-leave": mutations.returnFromLeave,
    suspend: mutations.suspendWorker,
    reinstate: mutations.reinstateWorker,
  } as const
  return simpleMap[kind](refId, { effectiveDateUtc: dateUtc, reason })
}

function LifecycleDateField({
  kind,
  value,
  onChange,
}: Readonly<{
  kind: WorkerLifecycleKind
  value: string
  onChange: (value: string) => void
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <Label>
        {kind === "extend-probation"
          ? t("people.conditional.ka8b58e5d64")
          : t("people.conditional.kfef2dd9409")}
      </Label>
      <PeopleDatePicker value={value} onChange={onChange} clearable={false} />
    </div>
  )
}

function WorkerLifecycleInner({
  kind,
  worker,
  mutations,
  onClose,
}: Readonly<{
  kind: WorkerLifecycleKind
  worker: WorkRelationshipDetailDto
  mutations: ReturnType<typeof usePeopleWorkerMutations>
  onClose: () => void
}>) {
  const { t: tPeople } = useTranslation()

  const [dateVal, setDateVal] = React.useState(todayDateInputValue)
  const [termCategory, setTermCategory] = React.useState("Voluntary")
  const [eligibleRehire, setEligibleRehire] = React.useState(true)
  const [rehireCategory, setRehireCategory] = React.useState(worker.engagementCategory)
  const [rehirePositionId, setRehirePositionId] = React.useState("")
  const [reason, setReason] = React.useState("")

  const needsDate = kind !== "cancel-pre-hire"
  const canSubmit = !needsDate || dateVal.trim().length > 0
  const isDestructive = kind === "terminate" || kind === "cancel-pre-hire"

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!canSubmit || mutations.isTransitionPending) {
      return
    }
    try {
      await executeLifecycleTransition({
        kind,
        refId: worker.referenceId,
        dateUtc: fromDateInputValue(dateVal),
        reason: normalizeNullableText(reason),
        termCategory,
        eligibleRehire,
        rehireCategory,
        rehirePositionId,
        mutations,
      })
      onClose()
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !mutations.isTransitionPending && !n && onClose()}
      title={tPeople(TITLE_KEYS[kind])}
      description={`${worker.workerCode} — ${worker.fullName}`}
      footer={
        <WorkerModalFooter
          form="worker-lifecycle-form"
          pending={mutations.isTransitionPending}
          disabled={!canSubmit}
          onClose={onClose}
          submitKey="people.text_04a212215e"
          destructive={isDestructive}
        />
      }
    >
      <form
        id="worker-lifecycle-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        {needsDate && <LifecycleDateField kind={kind} value={dateVal} onChange={setDateVal} />}
        <LifecycleKindFields
          kind={kind}
          legalEntityRefId={worker.legalEntityRefId}
          termCategory={termCategory}
          onTermCategory={setTermCategory}
          eligibleRehire={eligibleRehire}
          onEligibleRehire={setEligibleRehire}
          rehireCategory={rehireCategory}
          onRehireCategory={setRehireCategory}
          rehirePositionId={rehirePositionId}
          onRehirePositionId={setRehirePositionId}
        />
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_53913303e3")}</Label>
          <Input
            placeholder={tPeople("people.text_1d064d9756")}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
