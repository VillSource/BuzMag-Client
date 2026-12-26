import { Trash2Icon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Spinner } from "@/components/ui/spinner"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export interface FileDeleteDialogProps {
  file: NormalizedFileAsset | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirmDelete: (file: NormalizedFileAsset) => void
}

export function FileDeleteDialog({
  file,
  isPending,
  onOpenChange,
  onConfirmDelete,
}: Readonly<FileDeleteDialogProps>) {
  return (
    <AlertDialog
      open={Boolean(file)}
      onOpenChange={(nextOpen) => {
        if (!isPending) {
          onOpenChange(nextOpen)
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Trash2Icon className="text-destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle>Move file to Trash?</AlertDialogTitle>
          <AlertDialogDescription>
            {file ? (
              <>
                <span className="font-medium break-all text-foreground">
                  {file.originalFileName}
                </span>{" "}
                will be soft-deleted and moved to Trash. It can be restored
                before retention cleanup.
              </>
            ) : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending || !file}
            onClick={() => {
              if (file) {
                onConfirmDelete(file)
              }
            }}
          >
            {isPending && <Spinner className="size-3.5" />}
            Move to Trash
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
