import { addChannelMembers } from '@/core/api/generated/clients/chat/addChannelMembers';
import { addReaction } from '@/core/api/generated/clients/chat/addReaction';
import { archiveChannel } from '@/core/api/generated/clients/chat/archiveChannel';
import { createChannel } from '@/core/api/generated/clients/chat/createChannel';
import { deleteMessage } from '@/core/api/generated/clients/chat/deleteMessage';
import { discoverChannels } from '@/core/api/generated/clients/chat/discoverChannels';
import { findOrCreateDm } from '@/core/api/generated/clients/chat/findOrCreateDm';
import { getChannelById } from '@/core/api/generated/clients/chat/getChannelById';
import { listChannelMessages } from '@/core/api/generated/clients/chat/listChannelMessages';
import { listMessageReplies } from '@/core/api/generated/clients/chat/listMessageReplies';
import { listMyChannels } from '@/core/api/generated/clients/chat/listMyChannels';
import { listPinnedMessages } from '@/core/api/generated/clients/chat/listPinnedMessages';
import { markChannelRead } from '@/core/api/generated/clients/chat/markChannelRead';
import { pinMessage } from '@/core/api/generated/clients/chat/pinMessage';
import { removeChannelMember } from '@/core/api/generated/clients/chat/removeChannelMember';
import { removeReaction } from '@/core/api/generated/clients/chat/removeReaction';
import { restoreChannel } from '@/core/api/generated/clients/chat/restoreChannel';
import { searchMessages } from '@/core/api/generated/clients/chat/searchMessages';
import { sendMessage } from '@/core/api/generated/clients/chat/sendMessage';
import { unpinMessage } from '@/core/api/generated/clients/chat/unpinMessage';
import { updateChannel } from '@/core/api/generated/clients/chat/updateChannel';
import { updateMessage } from '@/core/api/generated/clients/chat/updateMessage';
import type { AddMembersBody } from '@/core/api/generated/types/AddMembersBody';
import type { CreateChannelCommand } from '@/core/api/generated/types/CreateChannelCommand';
import type { FindOrCreateDmCommand } from '@/core/api/generated/types/FindOrCreateDmCommand';
import type { SendMessageBody } from '@/core/api/generated/types/SendMessageBody';
import type { UpdateChannelBody } from '@/core/api/generated/types/UpdateChannelBody';
import { useMockDomainApis } from '@/core/utils/env';
import {
  normalizeChannel,
  normalizeChannelList,
  normalizeMessage,
  normalizeMessagePage,
  normalizePinnedMessages,
  normalizeSearchResults,
} from '@/modules/chat/adapters/chat-adapter';
import { mockChatStore } from '@/modules/chat/api/chat-mock-store';
import type {
  ChatChannel,
  ChatCursorPage,
  ChatMessage,
  ChatPagedList,
  ChatSearchHit,
} from '@/modules/chat/types/chat.types';

export interface ChatRequestContext {
  tenantId: string;
  currentUserId: string;
  signal?: AbortSignal;
}

export const chatService = {
  async listMyChannels(ctx: ChatRequestContext): Promise<ChatPagedList<ChatChannel>> {
    if (useMockDomainApis()) {
      return mockChatStore.listMyChannels(ctx.tenantId, ctx.currentUserId);
    }
    const res = await listMyChannels({
      query: { page: 1, pageSize: 100 },
      signal: ctx.signal,
    });
    return normalizeChannelList(res.data, ctx.currentUserId);
  },

  async discoverChannels(
    ctx: ChatRequestContext,
    search?: string,
  ): Promise<ChatPagedList<ChatChannel>> {
    if (useMockDomainApis()) {
      return mockChatStore.discoverChannels(ctx.tenantId, ctx.currentUserId, search);
    }
    const res = await discoverChannels({
      query: { search: search || undefined, page: 1, pageSize: 40 },
      signal: ctx.signal,
    });
    return normalizeChannelList(res.data, ctx.currentUserId);
  },

  async getChannelById(ctx: ChatRequestContext, channelId: string): Promise<ChatChannel> {
    if (useMockDomainApis()) {
      return mockChatStore.getChannelById(ctx.tenantId, ctx.currentUserId, channelId);
    }
    const res = await getChannelById({ path: { id: channelId }, signal: ctx.signal });
    return normalizeChannel(res.data, ctx.currentUserId);
  },

  async createChannel(ctx: ChatRequestContext, body: CreateChannelCommand): Promise<ChatChannel> {
    if (useMockDomainApis()) {
      return mockChatStore.createChannel(ctx.tenantId, ctx.currentUserId, body);
    }
    const res = await createChannel({ body, signal: ctx.signal });
    return normalizeChannel(res.data, ctx.currentUserId);
  },

  async updateChannel(
    ctx: ChatRequestContext,
    channelId: string,
    body: UpdateChannelBody,
  ): Promise<ChatChannel> {
    if (useMockDomainApis()) {
      return mockChatStore.updateChannel(ctx.tenantId, ctx.currentUserId, channelId, body);
    }
    const res = await updateChannel({ path: { id: channelId }, body, signal: ctx.signal });
    return normalizeChannel(res.data, ctx.currentUserId);
  },

  async archiveChannel(ctx: ChatRequestContext, channelId: string): Promise<void> {
    if (useMockDomainApis()) {
      mockChatStore.archiveChannel(ctx.tenantId, ctx.currentUserId, channelId);
      return;
    }
    await archiveChannel({ path: { id: channelId }, signal: ctx.signal });
  },

  async restoreChannel(ctx: ChatRequestContext, channelId: string): Promise<ChatChannel> {
    if (useMockDomainApis()) {
      return mockChatStore.restoreChannel(ctx.tenantId, ctx.currentUserId, channelId);
    }
    const res = await restoreChannel({ path: { id: channelId }, signal: ctx.signal });
    return normalizeChannel(res.data, ctx.currentUserId);
  },

  async findOrCreateDm(ctx: ChatRequestContext, body: FindOrCreateDmCommand): Promise<ChatChannel> {
    if (useMockDomainApis()) {
      return mockChatStore.findOrCreateDm(ctx.tenantId, ctx.currentUserId, body.userIds);
    }
    const res = await findOrCreateDm({ body, signal: ctx.signal });
    return normalizeChannel(res.data, ctx.currentUserId);
  },

  async addChannelMembers(
    ctx: ChatRequestContext,
    channelId: string,
    body: AddMembersBody,
  ): Promise<ChatChannel> {
    if (useMockDomainApis()) {
      return mockChatStore.addChannelMembers(ctx.tenantId, ctx.currentUserId, channelId, body);
    }
    const res = await addChannelMembers({ path: { id: channelId }, body, signal: ctx.signal });
    return normalizeChannel(res.data, ctx.currentUserId);
  },

  async removeChannelMember(
    ctx: ChatRequestContext,
    channelId: string,
    userId: string,
  ): Promise<void> {
    if (useMockDomainApis()) {
      mockChatStore.removeChannelMember(ctx.tenantId, ctx.currentUserId, channelId, userId);
      return;
    }
    await removeChannelMember({ path: { id: channelId, userId }, signal: ctx.signal });
  },

  async markChannelRead(
    ctx: ChatRequestContext,
    channelId: string,
    messageId: string,
  ): Promise<void> {
    if (useMockDomainApis()) {
      mockChatStore.markChannelRead(ctx.tenantId, ctx.currentUserId, channelId, messageId);
      return;
    }
    await markChannelRead({
      path: { id: channelId },
      body: { messageId },
      signal: ctx.signal,
    });
  },

  async listChannelMessages(
    ctx: ChatRequestContext,
    channelId: string,
    before?: string,
    pageSize = 30,
  ): Promise<ChatCursorPage<ChatMessage>> {
    if (useMockDomainApis()) {
      return mockChatStore.listChannelMessages(
        ctx.tenantId,
        ctx.currentUserId,
        channelId,
        before,
        pageSize,
      );
    }
    const res = await listChannelMessages({
      path: { id: channelId },
      query: { before, pageSize },
      signal: ctx.signal,
    });
    return normalizeMessagePage(res.data, ctx.currentUserId);
  },

  async listMessageReplies(
    ctx: ChatRequestContext,
    parentMessageId: string,
    before?: string,
    pageSize = 30,
  ): Promise<ChatCursorPage<ChatMessage>> {
    if (useMockDomainApis()) {
      return mockChatStore.listMessageReplies(
        ctx.tenantId,
        ctx.currentUserId,
        parentMessageId,
        before,
        pageSize,
      );
    }
    const res = await listMessageReplies({
      path: { id: parentMessageId },
      query: { before, pageSize },
      signal: ctx.signal,
    });
    return normalizeMessagePage(res.data, ctx.currentUserId);
  },

  async sendMessage(
    ctx: ChatRequestContext,
    channelId: string,
    body: SendMessageBody,
  ): Promise<ChatMessage> {
    if (useMockDomainApis()) {
      return mockChatStore.sendMessage(ctx.tenantId, ctx.currentUserId, channelId, body);
    }
    const res = await sendMessage({
      path: { id: channelId },
      body,
      signal: ctx.signal,
    });
    return normalizeMessage(res.data, ctx.currentUserId);
  },

  async updateMessage(
    ctx: ChatRequestContext,
    messageId: string,
    body: string,
  ): Promise<ChatMessage> {
    if (useMockDomainApis()) {
      return mockChatStore.updateMessage(ctx.tenantId, ctx.currentUserId, messageId, body);
    }
    const res = await updateMessage({
      path: { id: messageId },
      body: { body },
      signal: ctx.signal,
    });
    return normalizeMessage(res.data, ctx.currentUserId);
  },

  async deleteMessage(ctx: ChatRequestContext, messageId: string): Promise<void> {
    if (useMockDomainApis()) {
      mockChatStore.deleteMessage(ctx.tenantId, ctx.currentUserId, messageId);
      return;
    }
    await deleteMessage({ path: { id: messageId }, signal: ctx.signal });
  },

  async listPinnedMessages(ctx: ChatRequestContext, channelId: string): Promise<ChatMessage[]> {
    if (useMockDomainApis()) {
      return mockChatStore.listPinnedMessages(ctx.tenantId, ctx.currentUserId, channelId);
    }
    const res = await listPinnedMessages({ path: { id: channelId }, signal: ctx.signal });
    return normalizePinnedMessages(res.data, ctx.currentUserId);
  },

  async pinMessage(ctx: ChatRequestContext, messageId: string): Promise<ChatMessage> {
    if (useMockDomainApis()) {
      return mockChatStore.pinMessage(ctx.tenantId, ctx.currentUserId, messageId);
    }
    const res = await pinMessage({ path: { id: messageId }, signal: ctx.signal });
    return normalizeMessage(res.data, ctx.currentUserId);
  },

  async unpinMessage(ctx: ChatRequestContext, messageId: string): Promise<ChatMessage> {
    if (useMockDomainApis()) {
      return mockChatStore.unpinMessage(ctx.tenantId, ctx.currentUserId, messageId);
    }
    const res = await unpinMessage({ path: { id: messageId }, signal: ctx.signal });
    return normalizeMessage(res.data, ctx.currentUserId);
  },

  async addReaction(
    ctx: ChatRequestContext,
    messageId: string,
    emoji: string,
  ): Promise<ChatMessage> {
    if (useMockDomainApis()) {
      return mockChatStore.addReaction(ctx.tenantId, ctx.currentUserId, messageId, emoji);
    }
    const res = await addReaction({
      path: { id: messageId },
      body: { emoji },
      signal: ctx.signal,
    });
    return normalizeMessage(res.data, ctx.currentUserId);
  },

  async removeReaction(
    ctx: ChatRequestContext,
    messageId: string,
    emoji: string,
  ): Promise<ChatMessage> {
    if (useMockDomainApis()) {
      return mockChatStore.removeReaction(ctx.tenantId, ctx.currentUserId, messageId, emoji);
    }
    const res = await removeReaction({
      path: { id: messageId, emoji },
      signal: ctx.signal,
    });
    return normalizeMessage(res.data, ctx.currentUserId);
  },

  async searchMessages(
    ctx: ChatRequestContext,
    q: string,
    channelId?: string,
  ): Promise<ChatPagedList<ChatSearchHit>> {
    if (useMockDomainApis()) {
      return mockChatStore.searchMessages(ctx.tenantId, ctx.currentUserId, q, channelId);
    }
    const res = await searchMessages({
      query: { q, channelId, page: 1, pageSize: 25 },
      signal: ctx.signal,
    });
    return normalizeSearchResults(res.data, ctx.currentUserId);
  },
};
