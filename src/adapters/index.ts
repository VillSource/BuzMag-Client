import { MockChatAdapter, type IChatAdapter } from "@/adapters/chat-adapter"
import {
  StaticFileOwnerTypeAdapter,
  type IFileOwnerTypeAdapter,
} from "@/adapters/file-owner-type-adapter"
import { MockShellAdapter, type IShellAdapter } from "@/adapters/shell-adapter"
import {
  StaticTenantLogoAdapter,
  type ITenantLogoAdapter,
} from "@/adapters/tenant-logo-adapter"

/**
 * Swap these instances to HTTP/API adapter implementations when backend endpoints are ready.
 */
export const shellAdapter: IShellAdapter = new MockShellAdapter()
export const chatAdapter: IChatAdapter = new MockChatAdapter()
export const fileOwnerTypeAdapter: IFileOwnerTypeAdapter =
  new StaticFileOwnerTypeAdapter()
export const tenantLogoAdapter: ITenantLogoAdapter =
  new StaticTenantLogoAdapter()
