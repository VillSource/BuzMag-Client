import { useEffect, useMemo, useState } from 'react';
import {
  AsyncSearchLookupSelect,
  type AsyncLookupOption,
} from '@/core/components/lookups/lookup-select-base';
import type { ResolvedUser } from '@/core/identity/identity.types';
import {
  useIdentityUserSearch,
  useResolveUsers,
} from '@/core/identity/use-identity-directory';

function mapUserToAsyncOption(user: ResolvedUser): AsyncLookupOption {
  const subtitleParts = [
    user.userName ? `@${user.userName}` : null,
    user.email,
  ].filter(Boolean);

  return {
    value: user.id,
    label: user.displayName,
    subtitle: subtitleParts.join(' · ') || user.id,
    avatarUrl: user.imageUrl,
    initials: user.initials,
    badge: user.isActive ? 'Active' : 'Inactive',
    badgeVariant: user.isActive ? 'success' : 'outline',
  };
}

export interface UserAccountSelectProps {
  value: string;
  onValueChange: (userId: string, user?: ResolvedUser | null) => void;
  excludeUserIds?: ReadonlySet<string> | readonly string[];
  allowClear?: boolean;
  disabled?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
}

/**
 * Reusable searchable Identity user account selector (`GET /api/v1/identity/users/search`
 * with mock fallback via `@/core/identity/use-identity-directory`).
 */
export function UserAccountSelect({
  value,
  onValueChange,
  excludeUserIds,
  allowClear = true,
  disabled = false,
  placeholder = 'Select identity user account…',
  searchPlaceholder = 'Search by name, username, or email…',
  emptyMessage = 'No matching user accounts.',
  className,
  triggerClassName,
  contentClassName,
  id,
  name,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: UserAccountSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchText.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const searchQuery = useIdentityUserSearch(debouncedQuery, open);
  const resolveTarget = useMemo(() => (value ? [value] : []), [value]);
  const { usersById } = useResolveUsers(resolveTarget);

  const excludedSet = useMemo(() => {
    if (!excludeUserIds) return null;
    return excludeUserIds instanceof Set ? excludeUserIds : new Set(excludeUserIds);
  }, [excludeUserIds]);

  const users = searchQuery.data ?? [];
  const options = useMemo<AsyncLookupOption[]>(() => {
    return users
      .filter((user) => !excludedSet || !excludedSet.has(user.id) || user.id === value)
      .map(mapUserToAsyncOption);
  }, [excludedSet, users, value]);

  const selectedOption = useMemo<AsyncLookupOption | null>(() => {
    if (!value) return null;
    const fromSearch = users.find((u) => u.id === value);
    if (fromSearch) return mapUserToAsyncOption(fromSearch);
    const resolved = usersById[value];
    if (resolved) return mapUserToAsyncOption(resolved);
    return null;
  }, [users, usersById, value]);

  return (
    <AsyncSearchLookupSelect
      id={id}
      name={name}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      value={value}
      onValueChange={(nextUserId) => {
        const picked =
          users.find((u) => u.id === nextUserId) ??
          (nextUserId ? usersById[nextUserId] ?? null : null);
        onValueChange(nextUserId, picked);
      }}
      options={options}
      selectedOption={selectedOption}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      open={open}
      onOpenChange={setOpen}
      isLoading={searchQuery.isLoading}
      disabled={disabled}
      allowClear={allowClear}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      className={className}
      triggerClassName={triggerClassName}
      contentClassName={contentClassName}
    />
  );
}
