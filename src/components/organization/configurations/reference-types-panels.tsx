import * as React from "react"
import { BookOpenIcon, LockIcon } from "lucide-react"
import {
  DelegationTypesTable,
  DocumentTypesTable,
  FunctionTypesTable,
  JobLevelCategoriesTable,
} from "@/components/organization/configurations/reference-types-tables"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgSearchInput,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useOrgCostCenterFunctionTypes,
  useOrgDelegationTypes,
  useOrgDocumentTypes,
  useOrgJobLevelCategories,
} from "@/hooks/use-org-lookups"

function ReadOnlyBanner({ count }: Readonly<{ count: number }>) {
  return (
    <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
      <Badge variant="outline" className="gap-1 font-normal">
        <LockIcon className="size-3" />
        System-managed
      </Badge>
      <span className="hidden sm:inline">{count} entries</span>
    </div>
  )
}

function ReferenceTabState({
  isLoading,
  isError,
  count,
  emptyTitle,
  onRetry,
  children,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  count: number
  emptyTitle: string
  onRetry: () => void
  children: React.ReactNode
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load reference types"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (count === 0) {
    return (
      <OrgEmptyState
        icon={<BookOpenIcon />}
        title={emptyTitle}
        description="No system reference entries matched the current filter."
      />
    )
  }
  return <>{children}</>
}

export function FunctionTypesPanel() {
  const [keyword, setKeyword] = React.useState("")
  const query = useOrgCostCenterFunctionTypes(true)
  const filtered = React.useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) {
      return query.items
    }
    return query.items.filter((item) =>
      [item.key, item.displayName, item.financialStatementLine].some((s) =>
        s.toLowerCase().includes(q)
      )
    )
  }, [keyword, query.items])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <OrgSearchInput
          value={keyword}
          placeholder="Filter accounting function types..."
          onChange={setKeyword}
          className="min-w-44 flex-1 sm:max-w-xs"
        />
        <ReadOnlyBanner count={filtered.length} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ReferenceTabState
          isLoading={query.isLoading}
          isError={query.isError}
          count={filtered.length}
          emptyTitle="No accounting function types found"
          onRetry={() => void query.refetch()}
        >
          <FunctionTypesTable items={filtered} />
        </ReferenceTabState>
      </div>
    </div>
  )
}

export function JobLevelCategoriesPanel() {
  const [keyword, setKeyword] = React.useState("")
  const query = useOrgJobLevelCategories(true)
  const filtered = React.useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) {
      return query.items
    }
    return query.items.filter((item) =>
      [item.key, item.displayName].some((s) => s.toLowerCase().includes(q))
    )
  }, [keyword, query.items])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <OrgSearchInput
          value={keyword}
          placeholder="Filter job level categories..."
          onChange={setKeyword}
          className="min-w-44 flex-1 sm:max-w-xs"
        />
        <ReadOnlyBanner count={filtered.length} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ReferenceTabState
          isLoading={query.isLoading}
          isError={query.isError}
          count={filtered.length}
          emptyTitle="No job level categories found"
          onRetry={() => void query.refetch()}
        >
          <JobLevelCategoriesTable items={filtered} />
        </ReferenceTabState>
      </div>
    </div>
  )
}

export function DocumentTypesPanel() {
  const [keyword, setKeyword] = React.useState("")
  const [moduleFilter, setModuleFilter] = React.useState("all")
  const debouncedKeyword = useDebouncedValue(keyword, 250)
  const allQuery = useOrgDocumentTypes(undefined, true)
  const filteredQuery = useOrgDocumentTypes(
    { keyword: debouncedKeyword, module: moduleFilter },
    true
  )
  const modules = React.useMemo(
    () =>
      Array.from(
        new Set(allQuery.items.map((item) => item.moduleName))
      ).toSorted((a, b) => a.localeCompare(b)),
    [allQuery.items]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <OrgSearchInput
          value={keyword}
          placeholder="Search document types..."
          onChange={setKeyword}
          className="min-w-44 flex-1 sm:max-w-xs"
        />
        <Select
          value={moduleFilter}
          onValueChange={(v) => setModuleFilter(v ?? "all")}
        >
          <SelectTrigger className="w-40" aria-label="Module filter">
            <SelectValue placeholder="All modules" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All modules</SelectItem>
            {modules.map((mod) => (
              <SelectItem key={mod} value={mod}>
                {mod}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ReadOnlyBanner count={filteredQuery.items.length} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ReferenceTabState
          isLoading={filteredQuery.isLoading}
          isError={filteredQuery.isError}
          count={filteredQuery.items.length}
          emptyTitle="No document types found"
          onRetry={() => void filteredQuery.refetch()}
        >
          <DocumentTypesTable items={filteredQuery.items} />
        </ReferenceTabState>
      </div>
    </div>
  )
}

export function DelegationTypesPanel() {
  const [keyword, setKeyword] = React.useState("")
  const query = useOrgDelegationTypes(true)
  const filtered = React.useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) {
      return query.items
    }
    return query.items.filter((item) =>
      [item.key, item.displayName].some((s) => s.toLowerCase().includes(q))
    )
  }, [keyword, query.items])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <OrgSearchInput
          value={keyword}
          placeholder="Filter delegation types..."
          onChange={setKeyword}
          className="min-w-44 flex-1 sm:max-w-xs"
        />
        <ReadOnlyBanner count={filtered.length} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ReferenceTabState
          isLoading={query.isLoading}
          isError={query.isError}
          count={filtered.length}
          emptyTitle="No delegation types found"
          onRetry={() => void query.refetch()}
        >
          <DelegationTypesTable items={filtered} />
        </ReferenceTabState>
      </div>
    </div>
  )
}
