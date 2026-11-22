import { Check, Loader2, Search, Users, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import type { ResolvedUser } from '@/core/identity/identity.types';
import { cn } from '@/core/utils/cn';
import { ChatEmptyState } from '@/modules/chat/components/chat-empty-state';

export interface UserPickerOption {
  user: ResolvedUser;
  isOnline: boolean;
}

interface UserPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  searchText: string;
  onSearchTextChange: (val: string) => void;
  options: UserPickerOption[];
  selectedUsers: ResolvedUser[];
  onToggleUser: (user: ResolvedUser) => void;
  isLoading: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
}

export function UserPickerDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  searchText,
  onSearchTextChange,
  options,
  selectedUsers,
  onToggleUser,
  isLoading,
  isSubmitting,
  onSubmit,
}: UserPickerDialogProps) {
  const { t } = useTranslation();
  const selectedIds = new Set(selectedUsers.map((u) => u.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {selectedUsers.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {selectedUsers.map((user) => (
                <Badge key={user.id} variant="default" className="gap-1 pr-1 normal-case">
                  <span>{user.displayName}</span>
                  <button
                    type="button"
                    onClick={() => onToggleUser(user)}
                    aria-label={t('common.close')}
                    className="rounded-full p-0.5 hover:bg-primary/20"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={searchText}
              onChange={(e) => onSearchTextChange(e.target.value)}
              placeholder={t('chat.searchPeoplePlaceholder')}
              className="pl-9"
              autoFocus
            />
          </div>

          <ScrollArea className="max-h-64">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : options.length === 0 ? (
              <ChatEmptyState icon={Users} title={t('chat.noSearchHits')} />
            ) : (
              <div className="space-y-1 pr-2">
                {options.map(({ user, isOnline }) => {
                  const isSelected = selectedIds.has(user.id);
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => onToggleUser(user)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                        isSelected
                          ? 'bg-primary/10 text-primary'
                          : 'hover:bg-muted/70 text-foreground',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="relative shrink-0">
                          <Avatar className="size-7">
                            {user.imageUrl ? (
                              <AvatarImage src={user.imageUrl} alt={user.displayName} />
                            ) : null}
                            <AvatarFallback className="text-[10px]">
                              {user.initials}
                            </AvatarFallback>
                          </Avatar>
                          <span
                            className={cn(
                              'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card',
                              isOnline ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                            )}
                          />
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{user.displayName}</p>
                          {user.email ? (
                            <p className="truncate text-[11px] text-muted-foreground">
                              {user.email}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {isSelected ? <Check className="size-4 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            disabled={selectedUsers.length === 0 || isSubmitting}
            onClick={onSubmit}
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
            <span>{submitLabel}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
