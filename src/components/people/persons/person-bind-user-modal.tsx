import * as React from "react"
import type { BindUserRequest } from "@/api/generated/types/BindUserRequest"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useIdentityUsersQuery } from "@/hooks/use-identity-users"
import { normalizeNullableText } from "@/lib/people/people-api-parsers"

function useActiveIdentityUserOptions(): UnifiedOptionItemDto[] {
  const usersQuery = useIdentityUsersQuery({
    pageNumber: 1,
    pageSize: 50,
    search: "",
    statusFilter: "active",
    emailFilter: "all",
    roleId: "all",
  })
  return React.useMemo(
    () =>
      usersQuery.paged.items.map((u) => ({
        value: u.id,
        label: `${u.fullName} (${u.email})`,
        description: u.userName,
        disable: false,
        metadata: {},
      })),
    [usersQuery.paged.items]
  )
}

export function PersonBindUserModal({
  open,
  person,
  isPending,
  onOpenChange,
  onBind,
}: Readonly<{
  open: boolean
  person: PersonDetailDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onBind: (personRefId: string, body: BindUserRequest) => Promise<unknown>
}>) {
  if (!open || !person) {
    return null
  }
  return (
    <PersonBindUserInner
      key={person.referenceId}
      person={person}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onBind={onBind}
    />
  )
}

function PersonBindUserInner({
  person,
  isPending,
  onOpenChange,
  onBind,
}: Readonly<{
  person: PersonDetailDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onBind: (personRefId: string, body: BindUserRequest) => Promise<unknown>
}>) {
  const userOptions = useActiveIdentityUserOptions()
  const [userId, setUserId] = React.useState("")
  const [reason, setReason] = React.useState("")

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!userId.trim() || isPending) {
      return
    }
    try {
      await onBind(person.referenceId, {
        userId: userId.trim(),
        reason: normalizeNullableText(reason),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title="Bind Identity user account"
      description={`Link ${person.fullName} to an application login user.`}
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="person-bind-user-form" disabled={!userId.trim() || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Bind user
          </Button>
        </>
      }
    >
      <form id="person-bind-user-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Select Identity user *</Label>
          <OrgLookupSelect value={userId} onValueChange={setUserId} options={userOptions} placeholder="Choose active user account..." />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pbu-id">Or enter User ID directly</Label>
          <Input id="pbu-id" value={userId} placeholder="User UUID" onChange={(e) => setUserId(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pbu-reason">Reason</Label>
          <Input id="pbu-reason" placeholder="Optional note" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
