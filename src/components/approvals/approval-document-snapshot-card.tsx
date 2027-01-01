import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"
import { Card } from "@/components/ui/card"

const pageSize = 25

function Disclosure({ label, value, depth }: { label: string; value: unknown; depth: number }) {
  return (
    <Accordion className="min-w-0">
      <AccordionItem>
        <AccordionTrigger className="min-w-0 px-2 text-muted-foreground">
          <span className="min-w-0 whitespace-pre-wrap wrap-anywhere">{label}</span>
        </AccordionTrigger>
        <AccordionContent className="min-w-0 pl-3">
          <DataValue value={value} depth={depth} />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

function DataValue({ value, depth }: { value: unknown; depth: number }) {
  const { t } = useTranslation()
  const [limit, setLimit] = useState(pageSize)
  if (value === null || typeof value !== "object" || depth >= 4) {
    return (
      <pre className="min-w-0 py-2 font-mono text-xs whitespace-pre-wrap wrap-anywhere">
        {JSON.stringify(value, null, 2)}
      </pre>
    )
  }
  const array = Array.isArray(value)
  const keys = Object.keys(value)
  if (!keys.length) return <pre className="py-2 text-xs">{array ? "[]" : "{}"}</pre>
  return (
    <div className="min-w-0 divide-y">
      {keys.slice(0, limit).map((key) => {
        const entry = (value as Record<string, unknown>)[key]
        const label = array ? t("review.item", { number: Number(key) + 1 }) : key || '""'
        if (entry !== null && typeof entry === "object") {
          return <Disclosure key={key} label={label} value={entry} depth={depth + 1} />
        }
        return (
          <dl
            key={key}
            className="grid min-w-0 gap-1 px-2 py-2 text-sm @md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            <dt className="whitespace-pre-wrap wrap-anywhere text-muted-foreground">{label}</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">
              {typeof entry === "string" && entry.trim() ? entry : JSON.stringify(entry)}
            </dd>
          </dl>
        )
      })}
      {limit < keys.length && (
        <Button variant="ghost" onClick={() => setLimit((count) => count + pageSize)}>
          {t("review.moreFields")}
        </Button>
      )}
    </div>
  )
}

export function ApprovalDocumentData({ payload, result }: { payload: unknown; result: unknown }) {
  const { t } = useTranslation()
  const hasPayload = payload !== null && payload !== undefined
  const hasResult = result !== null && result !== undefined
  if (!hasPayload && !hasResult) return null
  return (
    <Card className="@container min-w-0 gap-0 divide-y px-2 py-0">
      {hasPayload && <Disclosure label={t("review.documentData")} value={payload} depth={0} />}
      {hasResult && <Disclosure label={t("review.result")} value={result} depth={0} />}
    </Card>
  )
}
