import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PaperclipIcon, UploadIcon, XIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { useUploadFilePipelineMutation } from "@/hooks/use-files-queries"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"

export interface LeaveAttachmentUploaderProps {
  employeeId: string | null
  attachmentRefs: string[]
  required?: boolean
  onChange: (refs: string[]) => void
}

function AttachmentChips({
  attachmentRefs,
  labels,
  onRemove,
}: Readonly<{
  attachmentRefs: string[]
  labels: Record<string, string>
  onRemove: (ref: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (attachmentRefs.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {attachmentRefs.map((ref) => (
        <Badge key={ref} variant="secondary" className="gap-1.5 pr-1 text-xs">
          <span className="max-w-44 truncate">{labels[ref] ?? ref}</span>
          <button
            type="button"
            aria-label={tPeople("people.text_0fcc6594fc")}
            onClick={() => onRemove(ref)}
            className="rounded-full p-0.5 hover:bg-background/70"
          >
            <XIcon className="size-3" />
          </button>
        </Badge>
      ))}
    </div>
  )
}

function collectSettledUploads(
  settled: PromiseSettledResult<{ id: string | null; name: string }>[],
  fileList: File[],
  attachmentRefs: string[],
  tPeople: ReturnType<typeof useTranslation>["t"]
) {
  const nextRefs = [...attachmentRefs]
  const nextLabels: Record<string, string> = {}
  settled.forEach((outcome, idx) => {
    if (outcome.status === "fulfilled" && outcome.value.id) {
      if (!nextRefs.includes(outcome.value.id)) {
        nextRefs.push(outcome.value.id)
      }
      nextLabels[outcome.value.id] = outcome.value.name
    } else if (outcome.status === "rejected") {
      toast.add({
        type: "error",
        title: tPeople("peopleUi.leaveRequests.attachments.uploadFailedTitle", {
          fileName: fileList[idx]?.name ?? "file",
        }),
        description: formatApiErrorMessage(
          outcome.reason,
          tPeople("peopleUi.leaveRequests.attachments.uploadFailedDescription")
        ),
      })
    }
  })
  return { nextRefs, nextLabels }
}

export function LeaveAttachmentUploader({
  employeeId,
  attachmentRefs,
  required,
  onChange,
}: Readonly<LeaveAttachmentUploaderProps>) {
  const { t: tPeople } = useTranslation()

  const inputRef = React.useRef<HTMLInputElement>(null)
  const [labels, setLabels] = React.useState<Record<string, string>>({})
  const uploadMutation = useUploadFilePipelineMutation()

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const fileList = Array.from(files)
    const settled = await Promise.allSettled(
      fileList.map(async (file) => {
        const res = await uploadMutation.mutateAsync({
          file,
          ownerType: "LeaveRequest",
          ownerId: employeeId,
          visibility: "Private",
        })
        return { id: res?.id ?? null, name: file.name }
      })
    )
    const { nextRefs, nextLabels } = collectSettledUploads(
      settled,
      fileList,
      attachmentRefs,
      tPeople
    )
    if (Object.keys(nextLabels).length > 0) {
      setLabels((prev) => ({ ...prev, ...nextLabels }))
    }
    onChange(nextRefs)
    if (inputRef.current) {
      inputRef.current.value = ""
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <PaperclipIcon className="size-3.5 text-muted-foreground" />
          {tPeople("people.text_6771ade6e8")}
          {required && (
            <Badge variant="outline" className="h-4 px-1 text-[10px] text-amber-600">
              {tPeople("people.text_eed6bfb410")}
            </Badge>
          )}
        </span>
        <Button
          type="button"
          size="xs"
          variant="outline"
          disabled={uploadMutation.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {uploadMutation.isPending ? (
            <Spinner className="size-3" />
          ) : (
            <UploadIcon className="size-3" />
          )}
          {tPeople("people.text_503a3d8ca2")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>
      <AttachmentChips
        attachmentRefs={attachmentRefs}
        labels={labels}
        onRemove={(ref) => onChange(attachmentRefs.filter((item) => item !== ref))}
      />
    </div>
  )
}
