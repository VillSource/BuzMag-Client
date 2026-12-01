import * as React from "react"
import { useQueries } from "@tanstack/react-query"
import { listChannelMessages } from "@/api/generated/clients/chat/listChannelMessages"
import { useListChannelMessages } from "@/api/generated/hooks/chat/useListChannelMessages"
import { listMessageRepliesQueryOptions } from "@/api/generated/hooks/chat/useListMessageReplies"
import {
  collectScannedPagesForTarget,
  type OlderReplyDiscoveryResult,
  useChannelLiveReplies,
  useOlderMessagesRealtimePatch,
  useOlderReplyParentsDiscovery,
} from "@/hooks/use-chat-older-reply-discovery"
import {
  parseMessagesList,
  parseMessagesPage,
} from "@/lib/chat/chat-api-parsers"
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
import type {
  NormalizedChatMessage,
  ParsedMessagesPage,
} from "@/lib/chat/chat-types"

export const CHAT_MESSAGES_PAGE_SIZE = 40

function buildRepliesQueryConfig(id: string) {
  return Object.assign(
    listMessageRepliesQueryOptions({ path: { id }, query: { pageSize: 50 } }),
    { staleTime: 30_000 }
  )
}

function useInlineRepliesForParents(
  parentIds: string[]
): NormalizedChatMessage[] {
  const replyQueries = useQueries({
    queries: parentIds.map(buildRepliesQueryConfig),
  })

  return React.useMemo(() => {
    const collected: NormalizedChatMessage[] = []
    for (const q of replyQueries) {
      if (q.data !== undefined) {
        collected.push(...parseMessagesList(q.data))
      }
    }
    return collected
  }, [replyQueries])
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
    () =>
      collectReplyParentIds(baseMessages, discovery.replyParents, liveReplies),
    [baseMessages, discovery.replyParents, liveReplies]
  )
  const fetchedReplies = useInlineRepliesForParents(parentIds)

  return React.useMemo(() => {
    const allReplies = mergeDeduplicatedMessages([liveReplies, fetchedReplies])
    const visibleReplies = filterVisibleReplies(
      allReplies,
      baseMessages,
      targetMessageId
    )
    const messages = mergeDeduplicatedMessages([baseMessages, visibleReplies])
    const messagesById = indexMessagesById(messages)
    const replyParentsById = mergeReplyParentsIndex(
      discovery.scannedById,
      messagesById
    )
    return { messages, messagesById, replyParentsById }
  }, [
    baseMessages,
    discovery.scannedById,
    fetchedReplies,
    liveReplies,
    targetMessageId,
  ])
}

function useLoadOlderMessagesAction(options: {
  channelId: string | undefined
  oldestTopLevelId: string | null
  discovery: OlderReplyDiscoveryResult
  setOlderState: React.Dispatch<React.SetStateAction<ScopedOlderState>>
}) {
  const { channelId, oldestTopLevelId, discovery, setOlderState } = options
  const [isLoadingOlder, setIsLoadingOlder] = React.useState(false)
  const loadingOlderRef = React.useRef(false)

  const loadOlderMessages = React.useCallback(
    async (jumpTargetId?: string) => {
      if (!channelId || !oldestTopLevelId || loadingOlderRef.current) {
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
      loadingOlderRef.current = true
      setIsLoadingOlder(true)
      try {
        const raw = await listChannelMessages({
          path: { id: channelId },
          query: {
            before: oldestTopLevelId,
            pageSize: CHAT_MESSAGES_PAGE_SIZE,
          },
          throwOnError: true,
        }).unwrap()
        const page = parseMessagesPage(raw, CHAT_MESSAGES_PAGE_SIZE)
        setOlderState((prev) => ({
          channelId,
          items: mergeDeduplicatedMessages([
            page.items,
            prev.channelId === channelId ? prev.items : [],
          ]),
          hasOlder: page.hasMore && page.items.length > 0,
        }))
      } finally {
        loadingOlderRef.current = false
        setIsLoadingOlder(false)
      }
    },
    [channelId, discovery.scannedPages, oldestTopLevelId, setOlderState]
  )

  return { isLoadingOlder, loadOlderMessages }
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

export function useChannelMessagesThread(
  channelId: string | undefined,
  targetMessageId?: string
) {
  const { olderMessages, hasOlderOverride, setOlderState } =
    useScopedOlderMessages(channelId)

  const latestQuery = useListChannelMessages<ParsedMessagesPage>(
    {
      path: { id: channelId ?? "" },
      query: { pageSize: CHAT_MESSAGES_PAGE_SIZE },
    },
    {
      query: {
        enabled: Boolean(channelId),
        select: (raw) => parseMessagesPage(raw, CHAT_MESSAGES_PAGE_SIZE),
      },
    }
  )

  const latestData = latestQuery.data
  const latestItems = React.useMemo(
    () => latestData?.items ?? [],
    [latestData?.items]
  )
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
  const { messages, messagesById, replyParentsById } =
    useThreadRepliesAndParents({
      channelId,
      baseMessages,
      discovery,
      targetMessageId,
    })
  const { isLoadingOlder, loadOlderMessages } = useLoadOlderMessagesAction({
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
    isError: latestQuery.isError,
    refetch: latestQuery.refetch,
    hasMore: hasOlderOverride ?? latestHasMore,
    isLoadingOlder,
    loadOlderMessages,
  }
}
