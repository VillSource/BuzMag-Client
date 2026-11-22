import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { ChatWorkspaceContainer } from '@/modules/chat/containers/chat-workspace-container';

export default function ChatWorkspacePage(props: WorkspacePageProps) {
  return <ChatWorkspaceContainer search={props.search} />;
}
