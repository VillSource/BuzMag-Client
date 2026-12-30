import { LanguagesIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { languages } from "@/lib/languages"

export function LanguageSelector() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5">
      <span className="flex items-center gap-3 text-sm font-medium">
        <LanguagesIcon className="size-4 text-muted-foreground" />
        {t("language")}
      </span>
      <div role="group" aria-label={t("selectLanguage")} className="flex gap-1">
        {languages.map(({ code, label }) => (
          <Button
            key={code}
            size="sm"
            variant={language === code ? "secondary" : "ghost"}
            aria-pressed={language === code}
            onClick={() => void i18n.changeLanguage(code)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  )
}
