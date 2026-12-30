import * as React from "react"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { CheckIcon, CopyIcon } from "lucide-react"
import { formatCopyText } from "@/lib/workflows/elsa-instance-data-helpers"

export function CopyValueButton({
  value,
  title,
}: Readonly<{
  value: unknown
  title?: string
}>) {
  const { t } = useTranslation()
  const [copied, setCopied] = React.useState(false)
  const handleCopy = () => {
    void navigator.clipboard?.writeText(formatCopyText(value))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }
  return (
    <button
      type="button"
      title={title ?? t("workflowsUi.running.data.copyValue")}
      onClick={handleCopy}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {copied ? <CheckIcon className="size-3 text-emerald-500" /> : <CopyIcon className="size-3" />}
    </button>
  )
}

export function ValueDisplay({ value }: Readonly<{ value: unknown }>) {
  if (value === null || value === undefined) {
    return <span className="font-mono text-[11px] italic text-muted-foreground">null</span>
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return <span className="break-all font-mono text-[11px] text-foreground">{String(value)}</span>
  }
  return (
    <pre className="mt-1 max-h-52 overflow-auto rounded-lg border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed text-foreground">
      {JSON.stringify(value, null, 2)}
    </pre>
  )
}
