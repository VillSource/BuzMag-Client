import { useTranslation } from "react-i18next"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function WorkerReasonField({
  value,
  onChange,
  placeholder,
}: Readonly<{
  value: string
  onChange: (value: string) => void
  placeholder?: string
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{t("people.text_f219cc0614")}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}
