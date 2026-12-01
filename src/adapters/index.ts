import { MockChatAdapter, type IChatAdapter } from "@/adapters/chat-adapter"
import { MockShellAdapter, type IShellAdapter } from "@/adapters/shell-adapter"

/**
 * Swap these instances to HTTP/API adapter implementations when backend endpoints are ready.
 */
export const shellAdapter: IShellAdapter = new MockShellAdapter()
export const chatAdapter: IChatAdapter = new MockChatAdapter()
