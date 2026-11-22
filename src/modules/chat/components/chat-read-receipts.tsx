import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/core/components/ui/tooltip';
import type { ResolvedUser } from '@/core/identity/identity.types';

interface ChatReadReceiptsProps {
  seenBy: ResolvedUser[];
}

export function ChatReadReceipts({ seenBy }: ChatReadReceiptsProps) {
  const { t } = useTranslation();

  if (seenBy.length === 0) return null;

  const visible = seenBy.slice(0, 4);
  const overflow = seenBy.length - visible.length;
  const names = seenBy.map((u) => u.displayName).join(', ');

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="mt-1 flex items-center justify-end gap-1">
          <div className="flex -space-x-1">
            {visible.map((user) => (
              <Avatar
                key={user.id}
                className="size-4 border border-background"
              >
                {user.imageUrl ? (
                  <AvatarImage src={user.imageUrl} alt={user.displayName} />
                ) : null}
                <AvatarFallback className="text-[8px]">{user.initials}</AvatarFallback>
              </Avatar>
            ))}
          </div>
          {overflow > 0 ? (
            <span className="text-[10px] font-medium text-muted-foreground">
              +{overflow}
            </span>
          ) : null}
        </div>
      </TooltipTrigger>
      <TooltipContent side="left">
        {t('chat.seenBy', { names })}
      </TooltipContent>
    </Tooltip>
  );
}
