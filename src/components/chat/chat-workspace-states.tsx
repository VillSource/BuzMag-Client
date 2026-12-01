import { MessageSquareIcon } from "lucide-react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

export function ChatWorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-0 flex-1 gap-4 p-4 animate-in fade-in-0 duration-200"
    >
      <div className="flex w-full flex-col gap-3 md:w-72 md:shrink-0">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-24" />
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Spinner className="size-3.5" />
            <span>Loading chats...</span>
          </div>
        </div>
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
      <div className="hidden flex-1 flex-col gap-3 md:flex">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="w-full flex-1" />
      </div>
    </div>
  )
}

export function ChatEmptyThreadState() {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>Select a conversation</EmptyTitle>
          <EmptyDescription>
            Choose a thread from the list to view messages. Unread threads stay
            unread until you open them.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
