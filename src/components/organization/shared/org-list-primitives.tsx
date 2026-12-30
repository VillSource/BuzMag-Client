import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { cn } from "cn"
import {
  AlertCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

export {
  OrgDeleteDialog,
  OrgDetailRow,
} from "@/components/organization/shared/org-detail-primitives"
export {
  OrgDetailSkeleton,
  OrgListSkeleton,
  OrgNodeListSkeleton,
} from "@/components/organization/shared/org-skeletons"

export function OrgSearchInput({
  value,
  placeholder,
  onChange,
  className,
}: Readonly<{
  value: string
  placeholder: string
  onChange: (value: string) => void
  className?: string
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <InputGroup className={cn("h-8", className)}>
      <InputGroupAddon align="inline-start">
        <SearchIcon className="size-3.5 text-muted-foreground" />
      </InputGroupAddon>
      <InputGroupInput
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {value.length > 0 && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            type="button"
            size="icon-xs"
            aria-label={_adminOrgT("organization.text.k67300d0fed", {
              defaultValue: "Clear search",
            })}
            onClick={() => onChange("")}
          >
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}

export function OrgStatusBadge({ active }: Readonly<{ active: boolean }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Badge variant={active ? "default" : "secondary"}>
      {active
        ? _adminOrgT("organization.text.ka733b809d2", { defaultValue: "Active" })
        : _adminOrgT("organization.text.k09af574c7f", { defaultValue: "Inactive" })}
    </Badge>
  )
}

export function OrgErrorState({
  title,
  description,
  onRetry,
}: Readonly<{
  title: string
  description: string
  onRetry: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircleIcon className="text-destructive" />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RefreshCwIcon />
            {_adminOrgT("organization.text.k9f5cd8a2e8", { defaultValue: "Retry" })}
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

export function OrgEmptyState({
  icon,
  title,
  description,
  action,
}: Readonly<{
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}>) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">{icon}</EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {action && <EmptyContent>{action}</EmptyContent>}
      </Empty>
    </div>
  )
}

export function OrgPagination({
  pageNumber,
  totalPages,
  totalCount,
  itemLabel,
  hasPrevious,
  hasNext,
  onPageChange,
}: Readonly<{
  pageNumber: number
  totalPages: number
  totalCount: number
  itemLabel: string
  hasPrevious: boolean
  hasNext: boolean
  onPageChange: (page: number) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (totalCount === 0) {
    return null
  }
  return (
    <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground md:px-6 md:py-2.5">
      <span className="tabular-nums">
        {totalPages > 1
          ? _adminOrgT("orgUi.shared.paginationSummary", {
              pageNumber,
              totalPages,
              totalCount,
              itemLabel,
            })
          : _adminOrgT("orgUi.shared.paginationCount", { totalCount, itemLabel })}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasPrevious}
            onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
          >
            <ChevronLeftIcon />
            <span className="hidden sm:inline">
              {_adminOrgT("organization.text.k50f94286ba", { defaultValue: "Previous" })}
            </span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasNext}
            onClick={() => onPageChange(pageNumber + 1)}
          >
            <span className="hidden sm:inline">
              {_adminOrgT("organization.text.kbc981983e7", { defaultValue: "Next" })}
            </span>
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </div>
  )
}
