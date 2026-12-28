// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import * as channelMutations from "@/hooks/use-chat-channel-mutations"
import * as messageMutations from "@/hooks/use-chat-message-mutations"
import * as barrel from "@/hooks/use-chat-mutations"

describe("use-chat-mutations barrel", () => {
  it("re-exports every channel and message mutation symbol by exact identity", () => {
    expect(barrel.invalidateChannelsCache).toBe(channelMutations.invalidateChannelsCache)
    expect(barrel.showChatMutationError).toBe(channelMutations.showChatMutationError)
    expect(barrel.useAddChatMembersMutation).toBe(channelMutations.useAddChatMembersMutation)
    expect(barrel.useArchiveChatChannelMutation).toBe(
      channelMutations.useArchiveChatChannelMutation
    )
    expect(barrel.useCreateChatChannelMutation).toBe(channelMutations.useCreateChatChannelMutation)
    expect(barrel.useFindOrCreateDmChannelMutation).toBe(
      channelMutations.useFindOrCreateDmChannelMutation
    )
    expect(barrel.useMarkChatChannelReadMutation).toBe(
      channelMutations.useMarkChatChannelReadMutation
    )
    expect(barrel.useRemoveChatMemberMutation).toBe(channelMutations.useRemoveChatMemberMutation)
    expect(barrel.useRestoreChatChannelMutation).toBe(
      channelMutations.useRestoreChatChannelMutation
    )
    expect(barrel.useUpdateChatChannelMutation).toBe(channelMutations.useUpdateChatChannelMutation)

    expect(barrel.invalidateChannelMessagesCache).toBe(
      messageMutations.invalidateChannelMessagesCache
    )
    expect(barrel.useDeleteChatMessageMutation).toBe(messageMutations.useDeleteChatMessageMutation)
    expect(barrel.useEditChatMessageMutation).toBe(messageMutations.useEditChatMessageMutation)
    expect(barrel.useSendChatMessageMutation).toBe(messageMutations.useSendChatMessageMutation)
    expect(barrel.useTogglePinMessageMutation).toBe(messageMutations.useTogglePinMessageMutation)
    expect(barrel.useToggleReactionMutation).toBe(messageMutations.useToggleReactionMutation)
  })
})
