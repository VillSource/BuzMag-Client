import { createFileRoute } from "@tanstack/react-router"
import { FilesEmptyRoute } from "@/components/files/routes/files-route-pages"

export const Route = createFileRoute("/files/$view")({
  component: FilesEmptyRoute,
})
