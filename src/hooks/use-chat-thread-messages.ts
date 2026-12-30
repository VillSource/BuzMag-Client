import * as React from "react"
import { useQueries } from "@tanstack/react-query"
import { listChannelMessages } from "@/api/generated/clients/chat/listChannelMessages"
import { useListChannelMessages } from "@/api/generated/hooks/chat/useListChannelMessages"
import { listMessageRepliesQueryOptions } from "@/api/generated/hooks/chat/useListMessageReplies"
import { toast } from "@/components/ui/toast"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"
import i18n from "@/lib/i18n"
import {
  collectScannedPagesForTarget,
  type OlderReplyDiscoveryResult,
  useChannelLiveReplies,
  useOlderMessagesRealtimePatch,
  useOlderReplyParentsDiscovery,
} from "@/hooks/use-chat-older-reply-discovery"
import { parseMessagesList, parseMessagesPage } from "@/lib/chat/chat-api-parsers"
import {
  collectReplyParentIds,
  filterVisibleReplies,
  findOldestTopLevelId,
  indexMessagesById,
  mergeDeduplicatedMessages,
  mergeReplyParentsIndex,
  resolvePromotedHasOlder,
  type ScopedOlderState,
} from "@/lib/chat/chat-thread-merge"
import type { NormalizedChatMessage, ParsedMessagesPage } from "@/lib/chat/chat-types"

export const CHAT_MESSAGES_PAGE_SIZE = 40

const EMPTY_MESSAGES: NormalizedChatMessage[] = []

function buildRepliesQueryConfig(id: string) {
  return Object.assign(listMessageRepliesQueryOptions({ path: { id }, query: { pageSize: 50 } }), {
    staleTime: 30_000,
    select: parseMessagesList,
  })
}

function combineReplyQueries(results: Array<{ data: unknown }>): NormalizedChatMessage[] {
  const collected = results.flatMap((q) =>
    q.data ? (q.data as NormalizedChatMessage[]) : EMPTY_MESSAGES
  )
  return collected.length > 0 ? collected : EMPTY_MESSAGES
}

function useInlineRepliesForParents(parentIds: string[]): NormalizedChatMessage[] {
  const queries = React.useMemo(() => parentIds.map(buildRepliesQueryConfig), [parentIds])
  return useQueries({ queries, combine: combineReplyQueries })
}

function useThreadRepliesAndParents(options: {
  channelId: string | undefined
  baseMessages: NormalizedChatMessage[]
  discovery: OlderReplyDiscoveryResult
  targetMessageId?: string
}) {
  const { channelId, baseMessages, discovery, targetMessageId } = options
  const liveReplies = useChannelLiveReplies(channelId)
  const parentIds = React.useMemo(
    () => collectReplyParentIds(baseMessages, discovery.replyParents, liveReplies),
    [baseMessages, discovery.replyParents, liveReplies]
  )
  const fetchedReplies = useInlineRepliesForParents(parentIds)

  return React.useMemo(() => {
    const allReplies = mergeDeduplicatedMessages([liveReplies, fetchedReplies])
    const visibleReplies = filterVisibleReplies(allReplies, baseMessages, targetMessageId)
    const messages = mergeDeduplicatedMessages([baseMessages, visibleReplies])
    const messagesById = indexMessagesById(messages)
    const replyParentsById = mergeReplyParentsIndex(discovery.scannedById, messagesById)
    return { messages, messagesById, replyParentsById }
  }, [baseMessages, discovery.scannedById, fetchedReplies, liveReplies, targetMessageId])
}

async function fetchOlderChannelPage(options: {
  channelId: string
  beforeId: string
  signal: AbortSignal
  isStale: () => boolean
  setOlderState: React.Dispatch<React.SetStateAction<ScopedOlderState>>
  onError: () => void
}) {
  const { channelId, beforeId, signal, isStale, setOlderState, onError } = options
  try {
    const raw = await listChannelMessages({
      path: { id: channelId },
      query: { before: beforeId, pageSize: CHAT_MESSAGES_PAGE_SIZE },
      signal,
      throwOnError: true,
    }).unwrap()
    if (isStale()) {
      return
    }
    const page = parseMessagesPage(raw, CHAT_MESSAGES_PAGE_SIZE)
    setOlderState((prev) => ({
      channelId,
      items: mergeDeduplicatedMessages([
        page.items,
        prev.channelId === channelId ? prev.items : [],
      ]),
      hasOlder: page.hasMore && page.items.length > 0,
    }))
  } catch (err) {
    if (isStale()) {
      return
    }
    onError()
    toast.add({
      type: "error",
      title: i18n.t("chatUi.feedback.loadOlderFailed"),
      description: formatApiErrorMessage(err, i18n.t("chatUi.feedback.tryAgain")),
    })
  }
}

function useLoadOlderMessagesAction(options: {
  channelId: string | undefined
  oldestTopLevelId: string | null
  discovery: OlderReplyDiscoveryResult
  setOlderState: React.Dispatch<React.SetStateAction<ScopedOlderState>>
}) {
  const { channelId, oldestTopLevelId, discovery, setOlderState } = options
  const [loadingChannelId, setLoadingChannelId] = React.useState<string | null>(null)
  const [errorChannelId, setErrorChannelId] = React.useState<string | null>(null)
  const abortRef = React.useRef<AbortController | null>(null)
  const activeChannelRef = React.useRef(channelId)

  React.useEffect(() => {
    activeChannelRef.current = channelId
    return () => {
      abortRef.current?.abort()
      abortRef.current = null
    }
  }, [channelId])

  const loadOlderMessages = React.useCallback(
    async (jumpTargetId?: string) => {
      if (!channelId || !oldestTopLevelId || loadingChannelId === channelId) {
        return
      }
      const promoted = jumpTargetId
        ? collectScannedPagesForTarget(discovery.scannedPages, jumpTargetId)
        : null
      if (promoted) {
        setOlderState((prev) => ({
          channelId,
          items: mergeDeduplicatedMessages([
            promoted.items,
            prev.channelId === channelId ? prev.items : [],
          ]),
          hasOlder: resolvePromotedHasOlder(prev, channelId, promoted),
        }))
        return
      }
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setLoadingChannelId(channelId)
      setErrorChannelId((cur) => (cur === channelId ? null : cur))
      await fetchOlderChannelPage({
        channelId,
        beforeId: oldestTopLevelId,
        signal: controller.signal,
        isStale: () => controller.signal.aborted || activeChannelRef.current !== channelId,
        setOlderState,
        onError: () => setErrorChannelId(channelId),
      })
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      setLoadingChannelId((cur) => (cur === channelId ? null : cur))
    },
    [channelId, discovery.scannedPages, loadingChannelId, oldestTopLevelId, setOlderState]
  )

  return {
    isLoadingOlder: Boolean(channelId && loadingChannelId === channelId),
    olderLoadError: Boolean(channelId && errorChannelId === channelId),
    loadOlderMessages,
  }
}

function useScopedOlderMessages(channelId: string | undefined) {
  const [olderState, setOlderState] = React.useState<ScopedOlderState>({
    channelId,
    items: [],
    hasOlder: null,
  })
  const isCurrentChannel = olderState.channelId === channelId
  const olderMessages = React.useMemo(
    () => (isCurrentChannel ? olderState.items : []),
    [isCurrentChannel, olderState.items]
  )
  const hasOlderOverride = isCurrentChannel ? olderState.hasOlder : null
  useOlderMessagesRealtimePatch(olderMessages.length > 0, setOlderState)
  return { olderMessages, hasOlderOverride, setOlderState }
}

export function useChannelMessagesThread(channelId: string | undefined, targetMessageId?: string) {
  const { olderMessages, hasOlderOverride, setOlderState } = useScopedOlderMessages(channelId)

  const latestQuery = useListChannelMessages<ParsedMessagesPage>(
    {
      path: { id: channelId ?? "" },
      query: { pageSize: CHAT_MESSAGES_PAGE_SIZE },
    },
    {
      query: {
        enabled: Boolean(channelId),
        staleTime: 30_000,
        select: (raw) => parseMessagesPage(raw, CHAT_MESSAGES_PAGE_SIZE),
      },
    }
  )

  const latestData = latestQuery.data
  const latestItems = React.useMemo(() => latestData?.items ?? [], [latestData?.items])
  const latestHasMore = latestData?.hasMore ?? false
  const discovery = useOlderReplyParentsDiscovery({
    channelId,
    anchorBeforeId: findOldestTopLevelId(latestItems),
    anchorBelongsToChannel: latestItems[0]?.channelId === channelId,
    latestHasMore,
  })

  const baseMessages = React.useMemo(
    () => mergeDeduplicatedMessages([olderMessages, latestItems]),
    [latestItems, olderMessages]
  )
  const { messages, messagesById, replyParentsById } = useThreadRepliesAndParents({
    channelId,
    baseMessages,
    discovery,
    targetMessageId,
  })
  const { isLoadingOlder, olderLoadError, loadOlderMessages } = useLoadOlderMessagesAction({
    channelId,
    oldestTopLevelId: findOldestTopLevelId(baseMessages),
    discovery,
    setOlderState,
  })

  return {
    messages,
    messagesById,
    replyParentsById,
    isLoading: latestQuery.isLoading,
    isFetching: latestQuery.isFetching,
    isError: latestQuery.isError,
    refetch: latestQuery.refetch,
    hasMore: hasOlderOverride ?? latestHasMore,
    isLoadingOlder,
    olderLoadError,
    loadOlderMessages,
  }
}
