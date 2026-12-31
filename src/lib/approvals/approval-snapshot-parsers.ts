import i18n from "@/lib/i18n"
import { isSafeRootRelativeUrl } from "@/lib/safe-url"

export function formatApprovalTimestamp(isoUtc: string | null | undefined): string {
  if (!isoUtc) {
    return "—"
  }
  const date = new Date(isoUtc)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat(
    i18n.resolvedLanguage === "th" ? "th-TH-u-ca-gregory" : undefined,
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(date)
}

export function parseOpenReviewCount(value: number | string): number {
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0
}

export function isSafeInternalSourceUrl(url: string | null | undefined): url is string {
  return isSafeRootRelativeUrl(url)
}
