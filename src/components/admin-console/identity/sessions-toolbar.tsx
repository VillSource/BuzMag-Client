import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { HistoryIcon, RefreshCwIcon, XIcon } from "lucide-react"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useIsMobile } from "@/hooks/use-mobile"

export interface SessionsToolbarProps {
  search: string
  includeInactive: boolean
  isFetching: boolean
  onSearchChange: (value: string) => void
  onIncludeInactiveChange: (value: boolean) => void
  onRefresh: () => void
  onReset: () => void
}

export function SessionsToolbar({
  search,
  includeInactive,
  isFetching,
  onSearchChange,
  onIncludeInactiveChange,
  onRefresh,
  onReset,
}: Readonly<SessionsToolbarProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <AdminSearchInput
          value={search}
          placeholder={_adminOrgT("adminConsole.text.ke2b85e071b", {
            defaultValue: "Search user, email, or IP...",
          })}
          onChange={onSearchChange}
          className="min-w-0 flex-1"
        />
        <Button
          type="button"
          variant={includeInactive ? "secondary" : "outline"}
          size="icon"
          aria-label={_adminOrgT("adminConsole.text.k259d82c329", {
            defaultValue: "Toggle inactive sessions",
          })}
          aria-pressed={includeInactive}
          className="shrink-0"
          onClick={() => onIncludeInactiveChange(!includeInactive)}
        >
          <HistoryIcon />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={_adminOrgT("adminConsole.text.kfd90adfa88", {
            defaultValue: "Refresh sessions",
          })}
          disabled={isFetching}
          className="shrink-0"
          onClick={onRefresh}
        >
          <RefreshCwIcon className={isFetching ? "animate-spin" : undefined} />
        </Button>
      </div>
    )
  }

  const hasFilters = search.trim().length > 0 || includeInactive

  return (
    <div className="flex flex-wrap items-center gap-3 border-b px-6 py-2.5">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.ke2b85e071b", {
          defaultValue: "Search user, email, or IP...",
        })}
        onChange={onSearchChange}
        className="min-w-52 flex-1 sm:max-w-xs"
      />
      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none">
        <Switch
          size="sm"
          checked={includeInactive}
          onCheckedChange={(checked) => onIncludeInactiveChange(Boolean(checked))}
        />
        <span>
          {_adminOrgT("adminConsole.text.k1ccb2702ae", { defaultValue: "Include inactive" })}
        </span>
      </label>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={onReset}>
          <XIcon />
          {_adminOrgT("adminConsole.text.k719ea396ad", { defaultValue: "Clear" })}
        </Button>
      )}
    </div>
  )
}
