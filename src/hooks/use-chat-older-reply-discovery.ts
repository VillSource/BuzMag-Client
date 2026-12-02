import * as React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { listChannelMessages } from "@/api/generated/clients/chat/listChannelMessages"
import {
  normalizeChatMessage,
  parseMessagesPage,
} from "@/lib/chat/chat-api-parsers"
import {
  markOlderDeleted,
  patchOlderMessageReactions,
  type ScopedOlderState,
} from "@/lib/chat/chat-thread-merge"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"
import {
  type ChatMessageRealtimeDto,
  useAppHubEventHandlers,
} from "@/lib/realtime"

const SCAN_PAGE_SIZE = 40
const MAX_BACKGROUND_SCAN_PAGES = 10

export interface ScannedHistoryPage {
  items: NormalizedChatMessage[]
  hasMore: boolean
}

export interface OlderReplyDiscoveryResult {
  scannedPages: ScannedHistoryPage[]
  replyParents: NormalizedChatMessage[]
  scannedById: Map<string, NormalizedChatMessage>
}

const EMPTY_DISCOVERY: OlderReplyDiscoveryResult = {
  scannedPages: [],
  replyParents: [],
  scannedById: new Map(),
}

export function chatLiveRepliesQueryKey(channelId: string) {
  return ["chat-live-replies", channelId] as const
}

export function chatOlderReplyDiscoveryQueryKey(channelId: string) {
  return ["chat-older-reply-parents", channelId] as const
}

function indexScannedPage(
  items: NormalizedChatMessage[],
  replyParents: NormalizedChatMessage[],
  scannedById: Map<string, NormalizedChatMessage>
) {
  for (const msg of items) {
    scannedById.set(msg.id, msg)
    if (!msg.parentMessageId && msg.replyCount > 0) {
      replyParents.push(msg)
    }
  }
}

function resolveNextScanCursor(
  page: { hasMore: boolean; oldestMessageId: string | null },
  currentCursor: string
): string | null {
  if (!page.hasMore || !page.oldestMessageId) {
    return null
  }
  return page.oldestMessageId === currentCursor ? null : page.oldestMessageId
}

async function scanPageStep(options: {
  channelId: string
  cursor: string
  remainingPages: number
  acc: OlderReplyDiscoveryResult
  signal?: AbortSignal
}): Promise<OlderReplyDiscoveryResult> {
  const { channelId, cursor, remainingPages, acc, signal } = options
  if (remainingPages <= 0 || signal?.aborted) {
    return acc
  }
  const raw = await listChannelMessages({
    path: { id: channelId },
    query: { before: cursor, pageSize: SCAN_PAGE_SIZE },
    signal,
    throwOnError: true,
  }).unwrap()

  const page = parseMessagesPage(raw, SCAN_PAGE_SIZE)
  if (page.items.length === 0) {
    return acc
  }
  acc.scannedPages.push({ items: page.items, hasMore: page.hasMore })
  indexScannedPage(page.items, acc.replyParents, acc.scannedById)

  const nextCursor = resolveNextScanCursor(page, cursor)
  if (!nextCursor) {
    return acc
  }
  return scanPageStep({
    channelId,
    cursor: nextCursor,
    remainingPages: remainingPages - 1,
    acc,
    signal,
  })
}

function scanOlderPagesForReplyParents(options: {
  channelId: string
  startBeforeId: string
  signal?: AbortSignal
}): Promise<OlderReplyDiscoveryResult> {
  return scanPageStep({
    channelId: options.channelId,
    cursor: options.startBeforeId,
    remainingPages: MAX_BACKGROUND_SCAN_PAGES,
    acc: {
      scannedPages: [],
      replyParents: [],
      scannedById: new Map(),
    },
    signal: options.signal,
  })
}

export function useOlderReplyParentsDiscovery(options: {
  channelId: string | undefined
  anchorBeforeId: string | null
  anchorBelongsToChannel: boolean
  latestHasMore: boolean
}): OlderReplyDiscoveryResult {
  const { channelId, anchorBeforeId, anchorBelongsToChannel, latestHasMore } =
    options

  const enabled = Boolean(
    channelId && anchorBeforeId && anchorBelongsToChannel && latestHasMore
  )

  const query = useQuery<OlderReplyDiscoveryResult>({
    queryKey: chatOlderReplyDiscoveryQueryKey(channelId ?? ""),
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      scanOlderPagesForReplyParents({
        channelId: channelId ?? "",
        startBeforeId: anchorBeforeId ?? "",
        signal,
      }),
  })

  return query.data ?? EMPTY_DISCOVERY
}

export function useChannelLiveReplies(
  channelId: string | undefined
): NormalizedChatMessage[] {
  const queryClient = useQueryClient()
  const key = React.useMemo(
    () => chatLiveRepliesQueryKey(channelId ?? ""),
    [channelId]
  )

  const query = useQuery<NormalizedChatMessage[]>({
    queryKey: key,
    enabled: Boolean(channelId),
    staleTime: Infinity,
    gcTime: 10 * 60_000,
    queryFn: () => queryClient.getQueryData<NormalizedChatMessage[]>(key) ?? [],
  })

  return React.useMemo(() => query.data ?? [], [query.data])
}

export function collectScannedPagesForTarget(
  scannedPages: ScannedHistoryPage[],
  targetMessageId: string
): { items: NormalizedChatMessage[]; hasMore: boolean } | null {
  const matchIdx = scannedPages.findIndex((page) =>
    page.items.some((m) => m.id === targetMessageId)
  )
  if (matchIdx === -1) {
    return null
  }
  const items: NormalizedChatMessage[] = []
  for (let i = 0; i <= matchIdx; i += 1) {
    items.push(...scannedPages[i].items)
  }
  return {
    items,
    hasMore: scannedPages[matchIdx].hasMore,
  }
}

export function useOlderMessagesRealtimePatch(
  enabled: boolean,
  setState: React.Dispatch<React.SetStateAction<ScopedOlderState>>
) {
  const replaceMessage = React.useCallback(
    (dto: ChatMessageRealtimeDto) => {
      const next = normalizeChatMessage(dto)
      if (!next) {
        return
      }
      setState((prev) => ({
        ...prev,
        items: prev.items.map((m) => (m.id === next.id ? next : m)),
      }))
    },
    [setState]
  )

  useAppHubEventHandlers(
    {
      ChatMessageEdited: replaceMessage,
      ChatMessagePinned: replaceMessage,
      ChatMessageUnpinned: replaceMessage,
      ChatMessageDeleted: ({ messageId }) => {
        const deletedAt = new Date().toISOString()
        setState((prev) => ({
          ...prev,
          items: prev.items.map((m) =>
            markOlderDeleted(m, messageId, deletedAt)
          ),
        }))
      },
      ChatReactionChanged: (payload) => {
        setState((prev) => ({
          ...prev,
          items: prev.items.map((m) => patchOlderMessageReactions(m, payload)),
        }))
      },
    },
    enabled
  )
}
