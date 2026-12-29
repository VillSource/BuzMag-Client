import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertTriangleIcon, FileTextIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { parseDocumentSnapshot } from "@/lib/approvals/approval-snapshot-parsers"

export function ApprovalDocumentSnapshotCard({
  documentSnapshot,
}: Readonly<{
  documentSnapshot: string | null | undefined
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const parsed = parseDocumentSnapshot(documentSnapshot)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileTextIcon className="size-4 text-muted-foreground" />
          {workflowT("workflows.text.document_summary", { defaultValue: "Document Summary" })}
        </CardTitle>
        <CardDescription>
          {workflowT(
            "workflows.text.snapshot_of_document_details_captured_when_this_assignment_was_created",
            {
              defaultValue:
                "Snapshot of document details captured when this assignment was created.",
            }
          )}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {parsed.isMalformed && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
            <span>
              {workflowT(
                "workflows.text.the_attached_document_snapshot_could_not_be_parsed_open_the_source_doc",
                {
                  defaultValue:
                    "The attached document snapshot could not be parsed. Open the source document to inspect full details.",
                }
              )}
            </span>
          </div>
        )}

        {!parsed.isMalformed && !parsed.hasData && (
          <p className="text-sm text-muted-foreground">
            {workflowT(
              "workflows.text.no_additional_document_snapshot_fields_were_attached_to_this_task",
              { defaultValue: "No additional document snapshot fields were attached to this task." }
            )}
          </p>
        )}

        {!parsed.isMalformed && parsed.hasData && (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {parsed.fields.map((field) => (
              <div
                key={field.key}
                className="flex flex-col gap-0.5 rounded-md border bg-muted/25 px-3 py-2"
              >
                <dt className="text-xs font-medium text-muted-foreground">{field.label}</dt>
                <dd className="text-sm break-words text-foreground">
                  {field.kind === "badge" ? (
                    <Badge variant="secondary">{field.value}</Badge>
                  ) : (
                    field.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  )
}
