import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function AdminSearchInput({
  value,
  placeholder,
  onChange,
  className = "w-full sm:max-w-xs",
}: Readonly<{
  value: string
  placeholder: string
  onChange: (value: string) => void
  className?: string
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className={`relative ${className}`}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pr-8 pl-8"
      />
      {value.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={_adminOrgT("adminConsole.text.k67300d0fed", { defaultValue: "Clear search" })}
          onClick={() => onChange("")}
          className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
        >
          <XIcon className="size-3.5" />
        </Button>
      )}
    </div>
  )
}

export function AdminSearchBar({
  value,
  placeholder,
  onChange,
  mobileAction,
}: Readonly<{
  value: string
  placeholder: string
  onChange: (value: string) => void
  mobileAction?: React.ReactNode
}>) {
  return (
    <div className="flex items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        className="min-w-0 flex-1 sm:max-w-xs"
      />
      {mobileAction && <div className="shrink-0 md:hidden">{mobileAction}</div>}
    </div>
  )
}
