import * as React from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react"
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { Document, Page, pdfjs } from "react-pdf"
import "react-pdf/dist/Page/AnnotationLayer.css"
import "react-pdf/dist/Page/TextLayer.css"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const MIN_SCALE = 0.5
const MAX_SCALE = 3
const SCALE_STEP = 0.25
const MAX_BASE_WIDTH = 900
const HORIZONTAL_PADDING = 32

function useContainerWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = React.useState(0)

  React.useEffect(() => {
    const node = ref.current
    if (!node) {
      return
    }
    const update = () => {
      setWidth(Math.max(0, node.clientWidth - HORIZONTAL_PADDING))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])

  return width
}

function PdfLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16">
      <Spinner className="size-6" />
      <span className="text-xs text-muted-foreground">Loading PDF...</span>
    </div>
  )
}

function PdfErrorFallback({
  previewUrl,
  onRetry,
}: {
  previewUrl: string
  onRetry: () => void
}) {
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <Alert variant="destructive" className="max-w-md">
        <AlertTitle>Failed to load PDF</AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            The PDF could not be rendered inline. It may be corrupted or blocked
            by cross-origin settings.
          </span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCwIcon className="size-3.5" />
              Retry
            </Button>
            <Button
              size="sm"
              render={
                <a href={previewUrl} target="_blank" rel="noopener noreferrer" />
              }
            >
              <ExternalLinkIcon className="size-3.5" />
              Open in new tab
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  )
}

function PdfToolbar({
  pageNumber,
  numPages,
  scale,
  onPageChange,
  onScaleChange,
}: {
  pageNumber: number
  numPages: number
  scale: number
  onPageChange: (next: number) => void
  onScaleChange: (next: number) => void
}) {
  return (
    <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-10 flex justify-center px-3 pb-[env(safe-area-inset-bottom)]">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border bg-background/90 px-2 py-1 shadow-lg backdrop-blur-md">
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={pageNumber <= 1}
          aria-label="Previous page"
          onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <span className="min-w-16 text-center text-xs font-medium tabular-nums">
          {pageNumber} / {numPages}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={pageNumber >= numPages}
          aria-label="Next page"
          onClick={() => onPageChange(Math.min(numPages, pageNumber + 1))}
        >
          <ChevronRightIcon className="size-4" />
        </Button>

        <div className="mx-1 h-4 w-px bg-border" />

        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={scale <= MIN_SCALE}
          aria-label="Zoom out"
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
          aria-label="Reset zoom"
          onClick={() => onScaleChange(1)}
        >
          {Math.round(scale * 100)}%
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          disabled={scale >= MAX_SCALE}
          aria-label="Zoom in"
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

export interface PdfPreviewViewerProps {
  previewUrl: string
  fullScreen?: boolean
}

export default function PdfPreviewViewer({
  previewUrl,
  fullScreen = false,
}: PdfPreviewViewerProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const containerWidth = useContainerWidth(scrollRef)
  const [numPages, setNumPages] = React.useState(0)
  const [pageNumber, setPageNumber] = React.useState(1)
  const [scale, setScale] = React.useState(1)
  const [retryKey, setRetryKey] = React.useState(0)

  React.useEffect(() => {
    if (!fullScreen || numPages <= 1) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        setPageNumber((p) => Math.max(1, p - 1))
      } else if (event.key === "ArrowRight") {
        setPageNumber((p) => Math.min(numPages, p + 1))
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [fullScreen, numPages])

  const baseWidth =
    containerWidth > 0 ? Math.min(containerWidth, MAX_BASE_WIDTH) : undefined
  const frameClass = fullScreen
    ? "relative h-full w-full overflow-hidden bg-muted/30"
    : "relative h-[60vh] overflow-hidden rounded-xl border bg-muted/20"

  const handleLoadSuccess = ({ numPages: total }: { numPages: number }) => {
    setNumPages(total)
    setPageNumber((current) => Math.min(Math.max(1, current), total))
  }

  return (
    <div className={frameClass}>
      <div
        ref={scrollRef}
        className="flex h-full w-full items-start justify-center overflow-auto px-4 pt-4 pb-20"
      >
        <Document
          key={`${previewUrl}-${retryKey}`}
          file={previewUrl}
          loading={<PdfLoadingFallback />}
          error={
            <PdfErrorFallback
              previewUrl={previewUrl}
              onRetry={() => setRetryKey((k) => k + 1)}
            />
          }
          onLoadSuccess={handleLoadSuccess}
          className="flex justify-center"
        >
          <Page
            pageNumber={pageNumber}
            width={baseWidth}
            scale={scale}
            loading={<PdfLoadingFallback />}
            className="overflow-hidden rounded-md bg-white shadow-md"
          />
        </Document>
      </div>

      {numPages > 0 && (
        <PdfToolbar
          pageNumber={pageNumber}
          numPages={numPages}
          scale={scale}
          onPageChange={setPageNumber}
          onScaleChange={setScale}
        />
      )}
    </div>
  )
}
