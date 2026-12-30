import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon } from "lucide-react"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const STATUS_OPTIONS = [{ value: "active" }, { value: "inactive" }] as const

export function TemplatesToolbar({
  keyword,
  onKeywordChange,
  scheduleMode,
  onScheduleModeChange,
  status,
  onStatusChange,
  scheduleModeOptions,
  onCreate,
}: Readonly<{
  keyword: string
  onKeywordChange: (value: string) => void
  scheduleMode: string | null
  onScheduleModeChange: (value: string | null) => void
  status: string | null
  onStatusChange: (value: string | null) => void
  scheduleModeOptions: { value: string; label: string }[]
  onCreate: () => void
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
          placeholder={t("people.text_8d061a31d1")}
          className="w-56 sm:w-64"
        />
        <LabeledSelect
          value={scheduleMode}
          onValueChange={onScheduleModeChange}
          options={scheduleModeOptions}
          emptyOptionLabel={t("people.text_5e538143d9")}
          ariaLabel={t("people.text_43d6df2bcc")}
          className="w-40"
        />
        <LabeledSelect
          value={status}
          onValueChange={onStatusChange}
          options={STATUS_OPTIONS.map(({ value }) => ({
            value,
            label: t(`people.actions.${value}`),
          }))}
          emptyOptionLabel={t("people.text_6405179d24")}
          ariaLabel={t("people.text_f43653d7fa")}
          className="w-36"
        />
      </div>
      <Button size="sm" onClick={onCreate}>
        <PlusIcon />
        {t("people.text_dcfa462112")}
      </Button>
    </div>
  )
}
