import type { AddMembersBody } from '@/core/api/generated/types/AddMembersBody';
import type { CreateChannelCommand } from '@/core/api/generated/types/CreateChannelCommand';
import type { SendMessageBody } from '@/core/api/generated/types/SendMessageBody';
import type { UpdateChannelBody } from '@/core/api/generated/types/UpdateChannelBody';
import {
  REALTIME_EVENTS,
  type WireChatChannelMemberRead,
  type WireChatChannelRead,
  type WireChatMessageCreated,
} from '@/core/realtime/realtime-contracts';
import { realtimeHub } from '@/core/realtime/realtime-hub';
import type {
  ChatChannel,
  ChatCursorPage,
  ChatMessage,
  ChatPagedList,
  ChatSearchHit,
} from '@/modules/chat/types/chat.types';

interface TenantChatState {
  channels: ChatChannel[];
  discoverable: ChatChannel[];
  messagesByChannel: Record<string, ChatMessage[]>;
}

const tenantStates = new Map<string, TenantChatState>();

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

function toWireMessage(msg: ChatMessage): WireChatMessageCreated {
  return {
    id: msg.id,
    channelId: msg.channelId,
    authorUserId: msg.authorUserId,
    body: msg.body,
    parentMessageId: msg.parentMessageId,
    replyCount: msg.replyCount,
    editedAtUtc: msg.editedAtUtc,
    deletedAtUtc: msg.deletedAtUtc,
    createdAtUtc: msg.createdAtUtc,
    attachments: msg.attachments,
    reactions: msg.reactions,
    isPinned: msg.isPinned,
    pinnedByUserId: msg.pinnedByUserId,
    pinnedAtUtc: msg.pinnedAtUtc,
  };
}

function seedTenantState(tenantId: string, currentUserId: string): TenantChatState {
  const isNorthwind = tenantId === 'northwind-retail';
  const chGeneral = `${tenantId}-ch-general`;
  const chOps = `${tenantId}-ch-ops`;
  const chFinance = `${tenantId}-ch-finance`;
  const chLegacy = `${tenantId}-ch-legacy`;
  const dmSarah = `${tenantId}-dm-sarah`;
  const dmDavid = `${tenantId}-dm-david`;
  const dmGroup = `${tenantId}-dm-group`;

  const msgWelcomeId = `${tenantId}-msg-1`;
  const msgDeployId = `${tenantId}-msg-2`;
  const msgReply1Id = `${tenantId}-msg-2a`;
  const msgReply2Id = `${tenantId}-msg-2b`;
  const msgLatestGenId = `${tenantId}-msg-3`;
  const msgFinanceId = `${tenantId}-msg-4`;
  const msgSarahDmId = `${tenantId}-msg-5`;

  const channels: ChatChannel[] = [
    {
      id: chGeneral,
      name: 'general',
      description: isNorthwind
        ? 'พื้นที่พูดคุยหลักสำหรับทีม Northwind Retail'
        : 'Company-wide announcements, cross-team updates, and daily standups.',
      isPrivate: false,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 2,
      lastMessageAt: minutesAgo(4),
      lastMessagePreview: 'Updated Q4 warehouse allocation spreadsheet is ready for review.',
      lastReadMessageId: msgWelcomeId,
      memberCount: 5,
      memberUserIds: [currentUserId, 'usr_sarah', 'usr_david', 'usr_narin', 'usr_priya'],
      members: [
        { userId: currentUserId, role: 'owner', joinedAt: minutesAgo(43200), lastReadMessageId: msgWelcomeId },
        { userId: 'usr_sarah', role: 'admin', joinedAt: minutesAgo(43200), lastReadMessageId: msgLatestGenId },
        { userId: 'usr_david', role: 'member', joinedAt: minutesAgo(40000), lastReadMessageId: msgLatestGenId },
        { userId: 'usr_narin', role: 'member', joinedAt: minutesAgo(38000), lastReadMessageId: msgDeployId },
        { userId: 'usr_priya', role: 'moderator', joinedAt: minutesAgo(35000), lastReadMessageId: msgLatestGenId },
      ],
      currentUserRole: 'owner',
      createdAt: minutesAgo(43200),
    },
    {
      id: chOps,
      name: 'operations',
      description: 'Fulfillment SLAs, carrier escalations, and warehouse routing.',
      isPrivate: false,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: minutesAgo(95),
      lastMessagePreview: 'Bangkok DC dock 4 cleared ahead of schedule.',
      lastReadMessageId: `${tenantId}-msg-ops-1`,
      memberCount: 4,
      memberUserIds: [currentUserId, 'usr_david', 'usr_somchai', 'usr_narin'],
      members: [
        { userId: currentUserId, role: 'admin', joinedAt: minutesAgo(30000), lastReadMessageId: `${tenantId}-msg-ops-1` },
        { userId: 'usr_david', role: 'member', joinedAt: minutesAgo(30000), lastReadMessageId: `${tenantId}-msg-ops-1` },
        { userId: 'usr_somchai', role: 'member', joinedAt: minutesAgo(29000), lastReadMessageId: `${tenantId}-msg-ops-1` },
        { userId: 'usr_narin', role: 'member', joinedAt: minutesAgo(28000), lastReadMessageId: `${tenantId}-msg-ops-1` },
      ],
      currentUserRole: 'admin',
      createdAt: minutesAgo(30000),
    },
    {
      id: chFinance,
      name: 'finance-close',
      description: 'Monthly reconciliation, tax filings, and controller sign-off.',
      isPrivate: true,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 1,
      lastMessageAt: minutesAgo(22),
      lastMessagePreview: 'Please double-check INV-2026-0148 withholding tax certificate.',
      lastReadMessageId: null,
      memberCount: 3,
      memberUserIds: [currentUserId, 'usr_sarah', 'usr_elena'],
      members: [
        { userId: currentUserId, role: 'admin', joinedAt: minutesAgo(20000), lastReadMessageId: null },
        { userId: 'usr_sarah', role: 'owner', joinedAt: minutesAgo(20000), lastReadMessageId: msgFinanceId },
        { userId: 'usr_elena', role: 'member', joinedAt: minutesAgo(19000), lastReadMessageId: msgFinanceId },
      ],
      currentUserRole: 'admin',
      createdAt: minutesAgo(20000),
    },
    {
      id: chLegacy,
      name: 'legacy-q1-rollout',
      description: 'Completed Phase 1 ERP migration archive.',
      isPrivate: false,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: true,
      archivedAtUtc: minutesAgo(5000),
      unreadCount: 0,
      lastMessageAt: minutesAgo(5100),
      lastMessagePreview: 'Migration cutover signed off.',
      lastReadMessageId: `${tenantId}-msg-leg-1`,
      memberCount: 2,
      memberUserIds: [currentUserId, 'usr_elena'],
      members: [
        { userId: currentUserId, role: 'owner', joinedAt: minutesAgo(60000), lastReadMessageId: `${tenantId}-msg-leg-1` },
        { userId: 'usr_elena', role: 'member', joinedAt: minutesAgo(60000), lastReadMessageId: `${tenantId}-msg-leg-1` },
      ],
      currentUserRole: 'owner',
      createdAt: minutesAgo(60000),
    },
    {
      id: dmSarah,
      name: 'Sarah Jenkins',
      description: null,
      isPrivate: true,
      isDirectMessage: true,
      kind: 'dm',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 1,
      lastMessageAt: minutesAgo(8),
      lastMessagePreview: 'Can you approve the Singapore vendor batch before 5 PM?',
      lastReadMessageId: null,
      memberCount: 2,
      memberUserIds: [currentUserId, 'usr_sarah'],
      members: [
        { userId: currentUserId, role: 'member', joinedAt: minutesAgo(15000), lastReadMessageId: null },
        { userId: 'usr_sarah', role: 'member', joinedAt: minutesAgo(15000), lastReadMessageId: msgSarahDmId },
      ],
      currentUserRole: 'member',
      createdAt: minutesAgo(15000),
    },
    {
      id: dmDavid,
      name: 'David Chen',
      description: null,
      isPrivate: true,
      isDirectMessage: true,
      kind: 'dm',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: minutesAgo(260),
      lastMessagePreview: 'Cycle count variance is down to 0.2% this week.',
      lastReadMessageId: `${tenantId}-msg-david-1`,
      memberCount: 2,
      memberUserIds: [currentUserId, 'usr_david'],
      members: [
        { userId: currentUserId, role: 'member', joinedAt: minutesAgo(12000), lastReadMessageId: `${tenantId}-msg-david-1` },
        { userId: 'usr_david', role: 'member', joinedAt: minutesAgo(12000), lastReadMessageId: `${tenantId}-msg-david-1` },
      ],
      currentUserRole: 'member',
      createdAt: minutesAgo(12000),
    },
    {
      id: dmGroup,
      name: 'Sarah Jenkins, Narin S.',
      description: null,
      isPrivate: true,
      isDirectMessage: true,
      kind: 'group_dm',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: minutesAgo(410),
      lastMessagePreview: 'Agreed — let us sync right after the procurement review.',
      lastReadMessageId: `${tenantId}-msg-grp-1`,
      memberCount: 3,
      memberUserIds: [currentUserId, 'usr_sarah', 'usr_narin'],
      members: [
        { userId: currentUserId, role: 'member', joinedAt: minutesAgo(8000), lastReadMessageId: `${tenantId}-msg-grp-1` },
        { userId: 'usr_sarah', role: 'member', joinedAt: minutesAgo(8000), lastReadMessageId: `${tenantId}-msg-grp-1` },
        { userId: 'usr_narin', role: 'member', joinedAt: minutesAgo(8000), lastReadMessageId: `${tenantId}-msg-grp-1` },
      ],
      currentUserRole: 'member',
      createdAt: minutesAgo(8000),
    },
  ];

  const discoverable: ChatChannel[] = [
    {
      id: `${tenantId}-ch-engineering`,
      name: 'engineering',
      description: 'Platform releases, API contracts, and incident response.',
      isPrivate: false,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: minutesAgo(50),
      lastMessagePreview: 'SignalR realtime hub v2 rolled out to staging.',
      lastReadMessageId: null,
      memberCount: 14,
      memberUserIds: ['usr_elena', 'usr_david'],
      members: [
        { userId: 'usr_elena', role: 'owner', joinedAt: minutesAgo(50000), lastReadMessageId: null },
        { userId: 'usr_david', role: 'member', joinedAt: minutesAgo(45000), lastReadMessageId: null },
      ],
      currentUserRole: 'member',
      createdAt: minutesAgo(50000),
    },
    {
      id: `${tenantId}-ch-releases`,
      name: 'product-releases',
      description: 'Weekly changelog notes and customer rollout schedules.',
      isPrivate: false,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: minutesAgo(1440),
      lastMessagePreview: 'BuzMag ERP 2.8 release notes published.',
      lastReadMessageId: null,
      memberCount: 29,
      memberUserIds: ['usr_priya', 'usr_sarah'],
      members: [
        { userId: 'usr_priya', role: 'owner', joinedAt: minutesAgo(70000), lastReadMessageId: null },
        { userId: 'usr_sarah', role: 'member', joinedAt: minutesAgo(60000), lastReadMessageId: null },
      ],
      currentUserRole: 'member',
      createdAt: minutesAgo(70000),
    },
  ];

  const messagesByChannel: Record<string, ChatMessage[]> = {
    [chGeneral]: [
      {
        id: msgWelcomeId,
        channelId: chGeneral,
        parentMessageId: null,
        authorUserId: 'usr_priya',
        body: 'Welcome to #general! Please pin key decisions and keep thread replies grouped for cleaner signal.',
        attachments: [],
        reactions: [
          { emoji: '👍', count: 3, reactedByMe: true, userIds: [currentUserId, 'usr_sarah', 'usr_david'] },
          { emoji: '🎉', count: 2, reactedByMe: false, userIds: ['usr_narin', 'usr_priya'] },
        ],
        isPinned: true,
        pinnedAtUtc: minutesAgo(1500),
        pinnedByUserId: 'usr_priya',
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(1600),
        status: 'sent',
      },
      {
        id: msgDeployId,
        channelId: chGeneral,
        parentMessageId: null,
        authorUserId: 'usr_david',
        body: 'Bangkok DC & Jakarta DC inventory sync finished cleanly after the morning cutover.',
        attachments: [],
        reactions: [
          { emoji: '🚀', count: 2, reactedByMe: false, userIds: ['usr_sarah', 'usr_narin'] },
        ],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 2,
        lastReplyAt: minutesAgo(18),
        createdAtUtc: minutesAgo(45),
        status: 'sent',
      },
      {
        id: msgReply1Id,
        channelId: chGeneral,
        parentMessageId: msgDeployId,
        authorUserId: 'usr_sarah',
        body: 'Did the SKU reconciliation report also regenerate automatically?',
        attachments: [],
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(30),
        status: 'sent',
      },
      {
        id: msgReply2Id,
        channelId: chGeneral,
        parentMessageId: msgDeployId,
        authorUserId: 'usr_david',
        body: 'Yes — zero discrepancies across all 1,840 SKUs.',
        attachments: [],
        reactions: [
          { emoji: '✅', count: 1, reactedByMe: false, userIds: ['usr_sarah'] },
        ],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(18),
        status: 'sent',
      },
      {
        id: msgLatestGenId,
        channelId: chGeneral,
        parentMessageId: null,
        authorUserId: 'usr_sarah',
        body: 'Updated Q4 warehouse allocation spreadsheet is ready for review. Let me know if any regional split needs adjustment.',
        attachments: [
          {
            id: `${tenantId}-att-1`,
            fileAssetId: null,
            url: 'data:text/plain;charset=utf-8,Q4%20Warehouse%20Allocation%20Summary',
            contentType: 'text/plain',
            fileName: 'Q4-warehouse-allocation.csv',
            sizeBytes: 48200,
          },
        ],
        reactions: [
          { emoji: '👀', count: 2, reactedByMe: false, userIds: ['usr_priya', 'usr_david'] },
        ],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(4),
        status: 'sent',
      },
    ],
    [chOps]: [
      {
        id: `${tenantId}-msg-ops-1`,
        channelId: chOps,
        parentMessageId: null,
        authorUserId: 'usr_somchai',
        body: 'Bangkok DC dock 4 cleared ahead of schedule. Outbound trucks departing at 14:30.',
        attachments: [],
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(95),
        status: 'sent',
      },
    ],
    [chFinance]: [
      {
        id: msgFinanceId,
        channelId: chFinance,
        parentMessageId: null,
        authorUserId: 'usr_sarah',
        body: 'Please double-check INV-2026-0148 withholding tax certificate before closing the October period.',
        attachments: [],
        reactions: [],
        isPinned: true,
        pinnedAtUtc: minutesAgo(20),
        pinnedByUserId: 'usr_sarah',
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(22),
        status: 'sent',
      },
    ],
    [chLegacy]: [
      {
        id: `${tenantId}-msg-leg-1`,
        channelId: chLegacy,
        parentMessageId: null,
        authorUserId: 'usr_elena',
        body: 'Migration cutover signed off. Archiving this channel for read-only reference.',
        attachments: [],
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(5100),
        status: 'sent',
      },
    ],
    [dmSarah]: [
      {
        id: msgSarahDmId,
        channelId: dmSarah,
        parentMessageId: null,
        authorUserId: 'usr_sarah',
        body: 'Can you approve the Singapore vendor batch before 5 PM?',
        attachments: [],
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(8),
        status: 'sent',
      },
    ],
    [dmDavid]: [
      {
        id: `${tenantId}-msg-david-1`,
        channelId: dmDavid,
        parentMessageId: null,
        authorUserId: 'usr_david',
        body: 'Cycle count variance is down to 0.2% this week.',
        attachments: [],
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(260),
        status: 'sent',
      },
    ],
    [dmGroup]: [
      {
        id: `${tenantId}-msg-grp-1`,
        channelId: dmGroup,
        parentMessageId: null,
        authorUserId: 'usr_narin',
        body: 'Agreed — let us sync right after the procurement review.',
        attachments: [],
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: minutesAgo(410),
        status: 'sent',
      },
    ],
  };

  return { channels, discoverable, messagesByChannel };
}

function getStore(tenantId: string, currentUserId: string): TenantChatState {
  const key = tenantId || 'buzmag-hq';
  let state = tenantStates.get(key);
  if (!state) {
    state = seedTenantState(key, currentUserId);
    tenantStates.set(key, state);
  }
  return state;
}

export const mockChatStore = {
  listMyChannels(tenantId: string, currentUserId: string): ChatPagedList<ChatChannel> {
    const state = getStore(tenantId, currentUserId);
    const sorted = [...state.channels].sort((a, b) =>
      (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt),
    );
    return { items: sorted, page: 1, pageSize: 100, totalCount: sorted.length, hasMore: false };
  },

  discoverChannels(tenantId: string, currentUserId: string, search?: string): ChatPagedList<ChatChannel> {
    const state = getStore(tenantId, currentUserId);
    const q = search?.trim().toLowerCase() ?? '';
    const filtered = state.discoverable.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || (c.description?.toLowerCase().includes(q) ?? false),
    );
    return { items: filtered, page: 1, pageSize: 50, totalCount: filtered.length, hasMore: false };
  },

  getChannelById(tenantId: string, currentUserId: string, channelId: string): ChatChannel {
    const state = getStore(tenantId, currentUserId);
    const found =
      state.channels.find((c) => c.id === channelId) ??
      state.discoverable.find((c) => c.id === channelId);
    if (!found) throw new Error('Channel not found');
    return found;
  },

  createChannel(tenantId: string, currentUserId: string, body: CreateChannelCommand): ChatChannel {
    const state = getStore(tenantId, currentUserId);
    const id = `${tenantId}-ch-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const channel: ChatChannel = {
      id,
      name: body.name.trim().toLowerCase().replace(/\s+/g, '-'),
      description: body.description,
      isPrivate: body.isPrivate,
      isDirectMessage: false,
      kind: 'channel',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: now,
      lastMessagePreview: null,
      lastReadMessageId: null,
      memberCount: 1,
      memberUserIds: [currentUserId],
      members: [{ userId: currentUserId, role: 'owner', joinedAt: now, lastReadMessageId: null }],
      currentUserRole: 'owner',
      createdAt: now,
    };
    state.channels.unshift(channel);
    state.messagesByChannel[id] = [];
    return channel;
  },

  updateChannel(tenantId: string, currentUserId: string, channelId: string, body: UpdateChannelBody): ChatChannel {
    const ch = this.getChannelById(tenantId, currentUserId, channelId);
    ch.name = body.name.trim();
    ch.description = body.description;
    ch.isPrivate = body.isPrivate;
    return { ...ch };
  },

  archiveChannel(tenantId: string, currentUserId: string, channelId: string): void {
    const ch = this.getChannelById(tenantId, currentUserId, channelId);
    ch.isArchived = true;
    ch.archivedAtUtc = new Date().toISOString();
  },

  restoreChannel(tenantId: string, currentUserId: string, channelId: string): ChatChannel {
    const ch = this.getChannelById(tenantId, currentUserId, channelId);
    ch.isArchived = false;
    ch.archivedAtUtc = null;
    return { ...ch };
  },

  findOrCreateDm(tenantId: string, currentUserId: string, userIds: string[]): ChatChannel {
    const state = getStore(tenantId, currentUserId);
    const normalizedPeers = Array.from(new Set(userIds.filter((id) => id !== currentUserId)));
    const allParticipants = Array.from(new Set([currentUserId, ...normalizedPeers])).sort();

    const existing = state.channels.find((ch) => {
      if (!ch.isDirectMessage) return false;
      const chUsers = [...ch.memberUserIds].sort();
      return (
        chUsers.length === allParticipants.length &&
        chUsers.every((val, idx) => val === allParticipants[idx])
      );
    });
    if (existing) return existing;

    const now = new Date().toISOString();
    const id = `${tenantId}-dm-${crypto.randomUUID().slice(0, 8)}`;
    const channel: ChatChannel = {
      id,
      name: 'Direct Message',
      description: null,
      isPrivate: true,
      isDirectMessage: true,
      kind: allParticipants.length > 2 ? 'group_dm' : 'dm',
      isArchived: false,
      archivedAtUtc: null,
      unreadCount: 0,
      lastMessageAt: now,
      lastMessagePreview: null,
      lastReadMessageId: null,
      memberCount: allParticipants.length,
      memberUserIds: allParticipants,
      members: allParticipants.map((uid) => ({
        userId: uid,
        role: 'member',
        joinedAt: now,
        lastReadMessageId: null,
      })),
      currentUserRole: 'member',
      createdAt: now,
    };
    state.channels.unshift(channel);
    state.messagesByChannel[id] = [];
    return channel;
  },

  addChannelMembers(tenantId: string, currentUserId: string, channelId: string, body: AddMembersBody): ChatChannel {
    const state = getStore(tenantId, currentUserId);
    let ch = state.channels.find((c) => c.id === channelId);
    if (!ch) {
      const discIdx = state.discoverable.findIndex((c) => c.id === channelId);
      if (discIdx !== -1) {
        ch = state.discoverable.splice(discIdx, 1)[0];
        state.channels.unshift(ch);
        state.messagesByChannel[channelId] = state.messagesByChannel[channelId] ?? [];
      }
    }
    if (!ch) throw new Error('Channel not found');

    const now = new Date().toISOString();
    for (const uid of body.userIds) {
      if (!ch.memberUserIds.includes(uid)) {
        ch.memberUserIds.push(uid);
        ch.members.push({ userId: uid, role: 'member', joinedAt: now, lastReadMessageId: null });
      }
    }
    ch.memberCount = ch.memberUserIds.length;
    return { ...ch };
  },

  removeChannelMember(tenantId: string, currentUserId: string, channelId: string, userId: string): void {
    const state = getStore(tenantId, currentUserId);
    const ch = state.channels.find((c) => c.id === channelId);
    if (!ch) return;
    ch.memberUserIds = ch.memberUserIds.filter((id) => id !== userId);
    ch.members = ch.members.filter((m) => m.userId !== userId);
    ch.memberCount = ch.memberUserIds.length;
    if (userId === currentUserId) {
      state.channels = state.channels.filter((c) => c.id !== channelId);
    }
  },

  markChannelRead(tenantId: string, currentUserId: string, channelId: string, messageId: string): void {
    const state = getStore(tenantId, currentUserId);
    const ch = state.channels.find((c) => c.id === channelId);
    if (!ch) return;
    ch.unreadCount = 0;
    ch.lastReadMessageId = messageId;
    const myMember = ch.members.find((m) => m.userId === currentUserId);
    if (myMember) myMember.lastReadMessageId = messageId;

    const readEvt: WireChatChannelRead = { channelId, lastReadMessageId: messageId };
    const memberReadEvt: WireChatChannelMemberRead = {
      channelId,
      userId: currentUserId,
      lastReadMessageId: messageId,
    };
    realtimeHub.emitMock(REALTIME_EVENTS.chatChannelRead, readEvt);
    realtimeHub.emitMock(REALTIME_EVENTS.chatChannelMemberRead, memberReadEvt);
  },

  listChannelMessages(
    tenantId: string,
    currentUserId: string,
    channelId: string,
    before?: string,
    pageSize = 30,
  ): ChatCursorPage<ChatMessage> {
    const state = getStore(tenantId, currentUserId);
    const allTop = (state.messagesByChannel[channelId] ?? [])
      .filter((m) => !m.parentMessageId)
      .sort((a, b) => a.createdAtUtc.localeCompare(b.createdAtUtc));

    let endIdx = allTop.length;
    if (before) {
      const foundIdx = allTop.findIndex((m) => m.id === before);
      if (foundIdx !== -1) endIdx = foundIdx;
    }

    const startIdx = Math.max(0, endIdx - pageSize);
    const items = allTop.slice(startIdx, endIdx);
    const hasMore = startIdx > 0;
    return { items, nextCursor: hasMore ? items[0]?.id ?? null : null, hasMore };
  },

  listMessageReplies(
    tenantId: string,
    currentUserId: string,
    parentMessageId: string,
    before?: string,
    pageSize = 30,
  ): ChatCursorPage<ChatMessage> {
    const state = getStore(tenantId, currentUserId);
    const allReplies = Object.values(state.messagesByChannel)
      .flat()
      .filter((m) => m.parentMessageId === parentMessageId)
      .sort((a, b) => a.createdAtUtc.localeCompare(b.createdAtUtc));

    let endIdx = allReplies.length;
    if (before) {
      const idx = allReplies.findIndex((m) => m.id === before);
      if (idx !== -1) endIdx = idx;
    }

    const startIdx = Math.max(0, endIdx - pageSize);
    const items = allReplies.slice(startIdx, endIdx);
    const hasMore = startIdx > 0;
    return { items, nextCursor: hasMore ? items[0]?.id ?? null : null, hasMore };
  },

  sendMessage(
    tenantId: string,
    currentUserId: string,
    channelId: string,
    body: SendMessageBody,
  ): ChatMessage {
    const state = getStore(tenantId, currentUserId);
    const list = state.messagesByChannel[channelId] ?? (state.messagesByChannel[channelId] = []);
    const now = new Date().toISOString();
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      channelId,
      parentMessageId: body.parentMessageId,
      authorUserId: currentUserId,
      body: body.body ?? '',
      attachments: (body.attachments ?? []).map((att) => ({
        fileAssetId: att.fileAssetId,
        url: att.url,
        contentType: att.contentType,
        fileName: att.fileName,
        sizeBytes: Number(att.sizeBytes) || 0,
      })),
      reactions: [],
      isPinned: false,
      pinnedAtUtc: null,
      pinnedByUserId: null,
      isEdited: false,
      editedAtUtc: null,
      isDeleted: false,
      deletedAtUtc: null,
      replyCount: 0,
      lastReplyAt: null,
      createdAtUtc: now,
      status: 'sent',
    };

    list.push(message);

    const ch = state.channels.find((c) => c.id === channelId);
    if (ch && !body.parentMessageId) {
      ch.lastMessageAt = now;
      ch.lastMessagePreview = message.body || message.attachments[0]?.fileName || 'Attachment';
      ch.lastReadMessageId = message.id;
    }

    if (body.parentMessageId) {
      const parent = list.find((m) => m.id === body.parentMessageId);
      if (parent) {
        parent.replyCount += 1;
        parent.lastReplyAt = now;
      }
    }

    realtimeHub.emitMock(REALTIME_EVENTS.chatMessageCreated, toWireMessage(message));
    return message;
  },

  updateMessage(tenantId: string, currentUserId: string, messageId: string, body: string): ChatMessage {
    const state = getStore(tenantId, currentUserId);
    for (const list of Object.values(state.messagesByChannel)) {
      const found = list.find((m) => m.id === messageId);
      if (found) {
        found.body = body;
        found.isEdited = true;
        found.editedAtUtc = new Date().toISOString();
        return { ...found };
      }
    }
    throw new Error('Message not found');
  },

  deleteMessage(tenantId: string, currentUserId: string, messageId: string): void {
    const state = getStore(tenantId, currentUserId);
    for (const list of Object.values(state.messagesByChannel)) {
      const found = list.find((m) => m.id === messageId);
      if (found) {
        found.isDeleted = true;
        found.deletedAtUtc = new Date().toISOString();
        found.body = '';
        found.attachments = [];
        return;
      }
    }
  },

  listPinnedMessages(tenantId: string, currentUserId: string, channelId: string): ChatMessage[] {
    const state = getStore(tenantId, currentUserId);
    return (state.messagesByChannel[channelId] ?? [])
      .filter((m) => m.isPinned && !m.isDeleted)
      .sort((a, b) => (b.pinnedAtUtc ?? b.createdAtUtc).localeCompare(a.pinnedAtUtc ?? a.createdAtUtc));
  },

  pinMessage(tenantId: string, currentUserId: string, messageId: string): ChatMessage {
    const state = getStore(tenantId, currentUserId);
    for (const list of Object.values(state.messagesByChannel)) {
      const found = list.find((m) => m.id === messageId);
      if (found) {
        found.isPinned = true;
        found.pinnedAtUtc = new Date().toISOString();
        found.pinnedByUserId = currentUserId;
        return { ...found };
      }
    }
    throw new Error('Message not found');
  },

  unpinMessage(tenantId: string, currentUserId: string, messageId: string): ChatMessage {
    const state = getStore(tenantId, currentUserId);
    for (const list of Object.values(state.messagesByChannel)) {
      const found = list.find((m) => m.id === messageId);
      if (found) {
        found.isPinned = false;
        found.pinnedAtUtc = null;
        found.pinnedByUserId = null;
        return { ...found };
      }
    }
    throw new Error('Message not found');
  },

  addReaction(tenantId: string, currentUserId: string, messageId: string, emoji: string): ChatMessage {
    const state = getStore(tenantId, currentUserId);
    for (const list of Object.values(state.messagesByChannel)) {
      const found = list.find((m) => m.id === messageId);
      if (found) {
        const group = found.reactions.find((r) => r.emoji === emoji);
        if (group) {
          if (!group.userIds.includes(currentUserId)) {
            group.userIds = [...group.userIds, currentUserId];
            group.count = group.userIds.length;
            group.reactedByMe = true;
          }
        } else {
          found.reactions = [
            ...found.reactions,
            { emoji, count: 1, reactedByMe: true, userIds: [currentUserId] },
          ];
        }
        return { ...found };
      }
    }
    throw new Error('Message not found');
  },

  removeReaction(tenantId: string, currentUserId: string, messageId: string, emoji: string): ChatMessage {
    const state = getStore(tenantId, currentUserId);
    for (const list of Object.values(state.messagesByChannel)) {
      const found = list.find((m) => m.id === messageId);
      if (found) {
        found.reactions = found.reactions
          .map((r) => {
            if (r.emoji !== emoji) return r;
            const userIds = r.userIds.filter((id) => id !== currentUserId);
            return { ...r, userIds, count: userIds.length, reactedByMe: false };
          })
          .filter((r) => r.count > 0);
        return { ...found };
      }
    }
    throw new Error('Message not found');
  },

  searchMessages(
    tenantId: string,
    currentUserId: string,
    q: string,
    channelId?: string,
  ): ChatPagedList<ChatSearchHit> {
    const state = getStore(tenantId, currentUserId);
    const term = q.trim().toLowerCase();
    if (!term) return { items: [], page: 1, pageSize: 20, totalCount: 0, hasMore: false };

    const hits: ChatSearchHit[] = [];
    for (const ch of state.channels) {
      if (channelId && ch.id !== channelId) continue;
      for (const msg of state.messagesByChannel[ch.id] ?? []) {
        if (!msg.isDeleted && msg.body.toLowerCase().includes(term)) {
          hits.push({ message: msg, channelId: ch.id, channelName: ch.name });
        }
      }
    }
    hits.sort((a, b) => b.message.createdAtUtc.localeCompare(a.message.createdAtUtc));
    return { items: hits, page: 1, pageSize: 20, totalCount: hits.length, hasMore: false };
  },
};
