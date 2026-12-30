import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ExternalLinkIcon, RefreshCwIcon } from "lucide-react"
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { Document, Page, pdfjs } from "react-pdf"
import "react-pdf/dist/Page/AnnotationLayer.css"
import "react-pdf/dist/Page/TextLayer.css"
import { PdfPreviewToolbar } from "@/components/files/pdf-preview-toolbar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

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

function useVisiblePageObserver({
  scrollRef,
  pageRefs,
  numPages,
  onPageVisible,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>
  pageRefs: React.RefObject<Map<number, HTMLDivElement>>
  numPages: number
  onPageVisible: (page: number) => void
}) {
  React.useEffect(() => {
    const root = scrollRef.current
    if (!root || numPages <= 0) {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .toSorted((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!best) {
          return
        }
        const page = Number((best.target as HTMLElement).dataset.pageNumber)
        if (Number.isInteger(page) && page >= 1) {
          onPageVisible(page)
        }
      },
      { root, threshold: [0.25, 0.5, 0.75] }
    )
    pageRefs.current.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [scrollRef, pageRefs, numPages, onPageVisible])
}

function PdfLoadingFallback() {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16">
      <Spinner className="size-6" />
      <span className="text-xs text-muted-foreground">
        {_filesExtraT("filesExtra.text.k3f59edc19d", { defaultValue: "Loading PDF..." })}
      </span>
    </div>
  )
}

function PdfErrorFallback({
  previewUrl,
  onRetry,
}: Readonly<{
  previewUrl: string
  onRetry: () => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <Alert variant="destructive" className="max-w-md">
        <AlertTitle>
          {_filesExtraT("filesExtra.text.k8e6d5b34f5", { defaultValue: "Failed to load PDF" })}
        </AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            {_filesExtraT("filesExtra.text.k444465bbdc", {
              defaultValue:
                "The PDF could not be rendered inline. It may be corrupted or blocked by cross-origin settings.",
            })}
          </span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCwIcon className="size-3.5" />
              {_filesExtraT("filesExtra.text.k9f5cd8a2e8", { defaultValue: "Retry" })}
            </Button>
            <Button
              size="sm"
              render={<a href={previewUrl} target="_blank" rel="noopener noreferrer" />}
            >
              <ExternalLinkIcon className="size-3.5" />
              {_filesExtraT("filesExtra.text.k71bf47a728", { defaultValue: "Open in new tab" })}
            </Button>
          </div>
        </AlertDescription>
      </Alert>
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
}: Readonly<PdfPreviewViewerProps>) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const pageRefs = React.useRef<Map<number, HTMLDivElement>>(new Map())
  const containerWidth = useContainerWidth(scrollRef)
  const [numPages, setNumPages] = React.useState(0)
  const [currentPage, setCurrentPage] = React.useState(1)
  const [scale, setScale] = React.useState(1)
  const [retryKey, setRetryKey] = React.useState(0)

  useVisiblePageObserver({
    scrollRef,
    pageRefs,
    numPages,
    onPageVisible: setCurrentPage,
  })

  const handleJumpToPage = (page: number) => {
    const target = Math.min(numPages, Math.max(1, page))
    setCurrentPage(target)
    pageRefs.current.get(target)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    })
  }

  const baseWidth = containerWidth > 0 ? Math.min(containerWidth, MAX_BASE_WIDTH) : undefined
  const frameClass = fullScreen
    ? "relative h-full w-full overflow-hidden bg-muted/30"
    : "relative h-[60vh] overflow-hidden rounded-xl border bg-muted/20"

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
            <PdfErrorFallback previewUrl={previewUrl} onRetry={() => setRetryKey((k) => k + 1)} />
          }
          onLoadSuccess={({ numPages: total }) => {
            setNumPages(total)
            setCurrentPage(1)
          }}
          className="flex flex-col items-center gap-4"
        >
          {Array.from({ length: numPages }, (_, index) => {
            const pageNum = index + 1
            return (
              <div
                key={`page-${pageNum}`}
                data-page-number={pageNum}
                ref={(el) => {
                  if (el) {
                    pageRefs.current.set(pageNum, el)
                  } else {
                    pageRefs.current.delete(pageNum)
                  }
                }}
                className="scroll-mt-4"
              >
                <Page
                  pageNumber={pageNum}
                  width={baseWidth}
                  scale={scale}
                  loading={<PdfLoadingFallback />}
                  className="overflow-hidden rounded-md bg-white shadow-md"
                />
              </div>
            )
          })}
        </Document>
      </div>

      {numPages > 0 && (
        <PdfPreviewToolbar
          currentPage={currentPage}
          numPages={numPages}
          scale={scale}
          onJumpToPage={handleJumpToPage}
          onScaleChange={setScale}
        />
      )}
    </div>
  )
}
