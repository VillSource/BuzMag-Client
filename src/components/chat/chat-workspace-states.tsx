import { AlertCircleIcon, ArrowLeftIcon, MessageSquareIcon, RefreshCwIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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

export function ChatThreadLoadingState() {
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <Skeleton className="h-12 w-full" />
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
        <Spinner className="size-5" />
        <span>Loading conversation...</span>
      </div>
    </div>
  )
}

export function ChatThreadNotFoundState({
  onBack,
  onRetry,
}: {
  onBack?: () => void
  onRetry?: () => void
}) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Alert variant="destructive">
          <AlertCircleIcon className="size-4" />
          <AlertTitle>Conversation unavailable</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3">
            <span>
              This conversation could not be loaded or you no longer have access
              to it.
            </span>
            <div className="flex flex-wrap gap-2">
              {onRetry && (
                <Button size="sm" variant="outline" onClick={onRetry}>
                  <RefreshCwIcon className="size-3.5" />
                  Retry
                </Button>
              )}
              {onBack && (
                <Button size="sm" variant="secondary" onClick={onBack}>
                  <ArrowLeftIcon className="size-3.5" />
                  Back to chats
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}
