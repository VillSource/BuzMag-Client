import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

const MIN_SCALE = 0.5
const MAX_SCALE = 3
const SCALE_STEP = 0.25

function PageJumpInput({
  currentPage,
  numPages,
  onJump,
}: Readonly<{
  currentPage: number
  numPages: number
  onJump: (page: number) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const [draft, setDraft] = React.useState(String(currentPage))
  const [isEditing, setIsEditing] = React.useState(false)
  const cancelJump = React.useRef(false)
  const displayValue = isEditing ? draft : String(currentPage)

  const commitJump = (raw: string) => {
    setIsEditing(false)
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isFinite(parsed)) {
      return
    }
    const target = Math.min(numPages, Math.max(1, parsed))
    onJump(target)
  }

  return (
    <div className="flex items-center gap-1 px-1 text-xs font-medium tabular-nums">
      <input
        type="text"
        inputMode="numeric"
        aria-label={_filesExtraT("filesExtra.text.k8a8ded9457", { defaultValue: "Jump to page" })}
        value={displayValue}
        onFocus={(e) => {
          setDraft(String(currentPage))
          setIsEditing(true)
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value.replaceAll(/\D/g, ""))}
        onBlur={() => {
          if (cancelJump.current) {
            cancelJump.current = false
            setIsEditing(false)
            return
          }
          commitJump(draft)
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== "Escape") {
            return
          }
          e.preventDefault()
          cancelJump.current = e.key === "Escape"
          e.currentTarget.blur()
        }}
        className="h-7 w-11 rounded-md border border-border/80 bg-background/80 px-1 text-center text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
      />
      <span className="text-muted-foreground">/ {numPages}</span>
    </div>
  )
}

export function PdfPreviewToolbar({
  currentPage,
  numPages,
  scale,
  onJumpToPage,
  onScaleChange,
}: Readonly<{
  currentPage: number
  numPages: number
  scale: number
  onJumpToPage: (page: number) => void
  onScaleChange: (next: number) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-10 flex justify-center px-3 pb-[env(safe-area-inset-bottom)]">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border bg-background/90 px-2 py-1 shadow-lg backdrop-blur-md">
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={currentPage <= 1}
          aria-label={_filesExtraT("filesExtra.text.k81f547195b", {
            defaultValue: "Previous page",
          })}
          onClick={() => onJumpToPage(Math.max(1, currentPage - 1))}
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <PageJumpInput currentPage={currentPage} numPages={numPages} onJump={onJumpToPage} />
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={currentPage >= numPages}
          aria-label={_filesExtraT("filesExtra.text.k4bfc194b68", { defaultValue: "Next page" })}
          onClick={() => onJumpToPage(Math.min(numPages, currentPage + 1))}
        >
          <ChevronRightIcon className="size-4" />
        </Button>

        <div className="mx-1 h-4 w-px bg-border" />

        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={scale <= MIN_SCALE}
          aria-label={_filesExtraT("filesExtra.text.ka4ae4b24a1", { defaultValue: "Zoom out" })}
          onClick={() =>
            onScaleChange(Math.max(MIN_SCALE, Number((scale - SCALE_STEP).toFixed(2))))
          }
        >
          <ZoomOutIcon className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 min-w-12 rounded-full px-1.5 text-xs tabular-nums"
          aria-label={_filesExtraT("filesExtra.text.ke5737972ce", { defaultValue: "Reset zoom" })}
          onClick={() => onScaleChange(1)}
        >
          {Math.round(scale * 100)}%
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={scale >= MAX_SCALE}
          aria-label={_filesExtraT("filesExtra.text.k4fc05f2763", { defaultValue: "Zoom in" })}
          onClick={() =>
            onScaleChange(Math.min(MAX_SCALE, Number((scale + SCALE_STEP).toFixed(2))))
          }
        >
          <ZoomInIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
