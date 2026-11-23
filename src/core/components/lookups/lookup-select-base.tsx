import * as React from 'react';
import { ChevronDownIcon, Loader2, XIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/core/components/ui/combobox';
import { Select, type SelectOption } from '@/core/components/ui/select';
import { cn } from '@/core/utils/cn';

export interface LookupSelectOption extends SelectOption {
  keywords?: string[];
}

export interface LookupSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly LookupSelectOption[];
  isLoading?: boolean;
  loadingLabel?: string;
  emptyLabel?: string;
  allowEmpty?: boolean;
  excludeIds?: ReadonlySet<string> | readonly string[];
  preserveUnknownValue?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  placeholder?: string;
  className?: string;
  contentClassName?: string;
  id?: string;
  name?: string;
  required?: boolean;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
}

/**
 * Reusable wrapper around shadcn/ui `Select` for backend-fetched lookup lists.
 * Supports loading copy, exclusion sets, empty option control, and unknown-ID fallback.
 */
export function LookupSelect({
  value,
  onValueChange,
  options,
  isLoading = false,
  loadingLabel = 'Loading options…',
  emptyLabel = 'Select…',
  allowEmpty = true,
  excludeIds,
  preserveUnknownValue = true,
  disabled = false,
  searchable,
  searchPlaceholder = 'Search…',
  emptyMessage = 'No matching option.',
  placeholder,
  className,
  contentClassName,
  id,
  name,
  required,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: LookupSelectProps) {
  const excludedSet = React.useMemo(() => {
    if (!excludeIds) return null;
    return excludeIds instanceof Set ? excludeIds : new Set(excludeIds);
  }, [excludeIds]);

  const resolvedOptions = React.useMemo(() => {
    const filtered = excludedSet
      ? options.filter((opt) => !excludedSet.has(opt.value) || opt.value === value)
      : [...options];

    const list: SelectOption[] = [];
    if (allowEmpty) {
      list.push({
        value: '',
        label: isLoading && filtered.length === 0 ? loadingLabel : emptyLabel,
      });
    }

    if (
      preserveUnknownValue &&
      value &&
      !filtered.some((opt) => opt.value === value)
    ) {
      list.push({
        value,
        label: isLoading ? `${value} (Loading…)` : `${value} (Unavailable)`,
      });
    }

    list.push(...filtered);
    return list;
  }, [
    allowEmpty,
    emptyLabel,
    excludedSet,
    isLoading,
    loadingLabel,
    options,
    preserveUnknownValue,
    value,
  ]);

  return (
    <Select
      id={id}
      name={name}
      required={required}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      value={value}
      disabled={disabled}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      placeholder={placeholder}
      className={className}
      contentClassName={contentClassName}
      options={resolvedOptions}
      onValueChange={onValueChange}
    />
  );
}

export interface AsyncLookupOption {
  value: string;
  label: string;
  subtitle?: string;
  avatarUrl?: string | null;
  initials?: string;
  badge?: string;
  badgeVariant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive' | 'info';
  disabled?: boolean;
}

export interface AsyncSearchLookupSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly AsyncLookupOption[];
  selectedOption?: AsyncLookupOption | null;
  searchText: string;
  onSearchTextChange: (text: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  isLoading?: boolean;
  disabled?: boolean;
  allowClear?: boolean;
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

const TRIGGER_CLASS =
  'flex h-9 w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-1 text-left text-sm text-foreground shadow-xs transition-colors outline-none ' +
  'hover:border-border focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 ' +
  'disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive';

/**
 * Reusable wrapper around shadcn/ui `Combobox` for server-side searchable directory
 * lookups (e.g., Employees, Identity Users). Does not filter client-side so backend
 * search results remain authoritative.
 */
export function AsyncSearchLookupSelect({
  value,
  onValueChange,
  options,
  selectedOption = null,
  searchText,
  onSearchTextChange,
  open,
  onOpenChange,
  isLoading = false,
  disabled = false,
  allowClear = true,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyMessage = 'No matching records.',
  className,
  triggerClassName,
  contentClassName,
  id,
  name,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: AsyncSearchLookupSelectProps) {
  const currentOption = React.useMemo(() => {
    if (!value) return null;
    return (
      options.find((opt) => opt.value === value) ??
      (selectedOption && selectedOption.value === value ? selectedOption : null) ?? {
        value,
        label: value,
      }
    );
  }, [options, selectedOption, value]);

  const items = React.useMemo(() => {
    if (!currentOption || options.some((opt) => opt.value === currentOption.value)) {
      return [...options];
    }
    return [currentOption, ...options];
  }, [currentOption, options]);

  return (
    <Combobox<AsyncLookupOption>
      items={items}
      value={currentOption}
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange?.(nextOpen);
        if (!nextOpen && searchText) {
          onSearchTextChange('');
        }
      }}
      inputValue={searchText}
      onInputValueChange={(nextInput, eventDetails) => {
        if (eventDetails.reason === 'item-press' || eventDetails.reason === 'clear-press') {
          onSearchTextChange('');
          return;
        }
        onSearchTextChange(nextInput);
      }}
      filter={null}
      disabled={disabled}
      name={name}
      itemToStringLabel={(item) => item.label}
      itemToStringValue={(item) => item.value}
      isItemEqualToValue={(a, b) => a.value === b.value}
      onValueChange={(nextItem) => {
        onValueChange(nextItem?.value ?? '');
      }}
    >
      <div className={cn('relative flex min-w-0 items-center', className)}>
        <ComboboxTrigger
          id={id}
          aria-label={ariaLabel}
          aria-invalid={ariaInvalid}
          disabled={disabled}
          className={cn(
            TRIGGER_CLASS,
            allowClear && value && !disabled ? 'pr-8' : '',
            '[&_[data-slot=combobox-trigger-icon]]:hidden',
            triggerClassName,
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {currentOption?.initials ? (
              <Avatar className="size-5 shrink-0">
                {currentOption.avatarUrl ? (
                  <AvatarImage src={currentOption.avatarUrl} alt={currentOption.label} />
                ) : null}
                <AvatarFallback className="text-[9px] font-semibold">
                  {currentOption.initials}
                </AvatarFallback>
              </Avatar>
            ) : null}
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-left',
                !currentOption && 'text-muted-foreground',
              )}
            >
              {currentOption ? currentOption.label : placeholder}
            </span>
          </span>
          <ChevronDownIcon className="pointer-events-none size-3.5 shrink-0 text-muted-foreground" />
        </ComboboxTrigger>

        {allowClear && value && !disabled ? (
          <button
            type="button"
            aria-label="Clear selection"
            onClick={(e) => {
              e.stopPropagation();
              onValueChange('');
            }}
            className="absolute right-7 inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <XIcon className="size-3" />
          </button>
        ) : null}
      </div>

      <ComboboxContent
        className={cn(
          'min-w-[max(var(--anchor-width),18rem)] max-w-[min(32rem,var(--available-width))]',
          contentClassName,
        )}
      >
        <ComboboxInput
          showTrigger={false}
          showClear={Boolean(searchText)}
          showSearchIcon
          placeholder={searchPlaceholder}
        />
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-3 py-5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            <span>Searching…</span>
          </div>
        ) : (
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        )}
        <ComboboxList>
          {(item: AsyncLookupOption) => (
            <ComboboxItem key={item.value} value={item} disabled={item.disabled}>
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {item.initials ? (
                  <Avatar className="size-6 shrink-0">
                    {item.avatarUrl ? (
                      <AvatarImage src={item.avatarUrl} alt={item.label} />
                    ) : null}
                    <AvatarFallback className="text-[10px] font-semibold">
                      {item.initials}
                    </AvatarFallback>
                  </Avatar>
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-foreground">
                      {item.label}
                    </span>
                    {item.badge ? (
                      <Badge
                        variant={item.badgeVariant ?? 'outline'}
                        className="shrink-0 px-1.5 py-0 text-[9px] normal-case tracking-normal"
                      >
                        {item.badge}
                      </Badge>
                    ) : null}
                  </div>
                  {item.subtitle ? (
                    <p className="truncate text-[11px] text-muted-foreground">{item.subtitle}</p>
                  ) : null}
                </div>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
