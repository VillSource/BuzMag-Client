import * as React from 'react';
import { Combobox as ComboboxPrimitive } from '@base-ui/react/combobox';
import { Select as SelectPrimitive } from '@base-ui/react/select';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from '@/core/components/ui/combobox';
import { useModalPortalContainer } from '@/core/components/ui/floating-layer';
import { cn } from '@/core/utils/cn';

const SEARCHABLE_OPTION_THRESHOLD = 5;

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  keywords?: string[];
}

export interface SelectOptionGroup {
  label: string;
  options: SelectOption[];
}

interface ComboboxOptionGroup {
  label: string;
  items: SelectOption[];
}

export interface SelectProps
  extends Omit<
    React.ComponentPropsWithoutRef<'button'>,
    'value' | 'defaultValue' | 'onChange'
  > {
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  onValueChange?: (value: string) => void;
  options?: ReadonlyArray<SelectOption | SelectOptionGroup>;
  children?: React.ReactNode;
  required?: boolean;
  name?: string;
  autoComplete?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  placeholder?: string;
  contentClassName?: string;
}

function isSelectOptionGroup(
  entry: SelectOption | SelectOptionGroup,
): entry is SelectOptionGroup {
  return 'options' in entry && Array.isArray(entry.options);
}

function extractNodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return '';
}

function normalizeScalarValue(
  raw: string | number | readonly string[] | undefined,
): string | undefined {
  if (raw === undefined) return undefined;
  if (Array.isArray(raw)) return raw[0] !== undefined ? String(raw[0]) : '';
  return String(raw);
}

function parseSelectChildren(
  children: React.ReactNode,
  optionsProp?: ReadonlyArray<SelectOption | SelectOptionGroup>,
): {
  flatOptions: SelectOption[];
  groupedItems: ComboboxOptionGroup[];
  hasGroups: boolean;
} {
  const flatOptions: SelectOption[] = [];
  const groupedItems: ComboboxOptionGroup[] = [];
  let hasGroups = false;

  const pushOption = (option: SelectOption, groupLabel?: string) => {
    flatOptions.push(option);
    const targetLabel = groupLabel ?? '';
    const lastGroup = groupedItems[groupedItems.length - 1];
    if (lastGroup && lastGroup.label === targetLabel) {
      lastGroup.items.push(option);
    } else {
      groupedItems.push({ label: targetLabel, items: [option] });
    }
  };

  if (optionsProp) {
    for (const entry of optionsProp) {
      if (isSelectOptionGroup(entry)) {
        hasGroups = true;
        for (const opt of entry.options) {
          pushOption(opt, entry.label);
        }
      } else {
        pushOption(entry);
      }
    }
  }

  const visitNodes = (nodes: React.ReactNode, currentGroup?: string) => {
    for (const child of React.Children.toArray(nodes)) {
      if (!React.isValidElement(child)) continue;

      if (child.type === React.Fragment) {
        const props = child.props as { children?: React.ReactNode };
        visitNodes(props.children, currentGroup);
        continue;
      }

      if (child.type === 'optgroup') {
        hasGroups = true;
        const props = child.props as React.OptgroupHTMLAttributes<HTMLOptGroupElement> & {
          children?: React.ReactNode;
        };
        visitNodes(props.children, props.label ?? '');
        continue;
      }

      if (child.type === 'option') {
        const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement> & {
          children?: React.ReactNode;
        };
        const text = extractNodeText(props.children).trim();
        const label = text || (props.label !== undefined ? String(props.label) : '');
        const value =
          props.value !== undefined && props.value !== null
            ? String(props.value)
            : label;
        pushOption(
          {
            value,
            label: label || value,
            disabled: Boolean(props.disabled),
          },
          currentGroup,
        );
      }
    }
  };

  visitNodes(children);

  return { flatOptions, groupedItems, hasGroups };
}

const TRIGGER_BASE_CLASS =
  'flex h-9 w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-1 text-left text-sm text-foreground shadow-xs transition-colors outline-none ' +
  'hover:border-border focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 ' +
  'disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive';

const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      className,
      contentClassName,
      children,
      options: optionsProp,
      value,
      defaultValue,
      onChange,
      onValueChange,
      disabled = false,
      required,
      name,
      id,
      autoComplete,
      searchable,
      searchPlaceholder = 'Search…',
      emptyMessage = 'No matching option.',
      placeholder,
      ...buttonProps
    },
    ref,
  ) => {
    const { flatOptions, groupedItems, hasGroups } = React.useMemo(
      () => parseSelectChildren(children, optionsProp),
      [children, optionsProp],
    );

    const controlledValue = normalizeScalarValue(value);
    const initialDefault = normalizeScalarValue(defaultValue);
    const [internalValue, setInternalValue] = React.useState<string>(
      () => initialDefault ?? flatOptions[0]?.value ?? '',
    );

    const currentValue = controlledValue !== undefined ? controlledValue : internalValue;

    const selectedOption = React.useMemo(
      () => flatOptions.find((opt) => opt.value === currentValue) ?? null,
      [flatOptions, currentValue],
    );

    const displayLabel = React.useMemo(() => {
      if (selectedOption) return selectedOption.label;
      if (currentValue) return currentValue;
      return placeholder ?? flatOptions[0]?.label ?? 'Select…';
    }, [selectedOption, currentValue, placeholder, flatOptions]);

    const isPlaceholderTone = selectedOption
      ? selectedOption.value === '' && /^select\b/i.test(selectedOption.label)
      : currentValue === '';

    const emitValueChange = React.useCallback(
      (nextValue: string) => {
        if (controlledValue === undefined) {
          setInternalValue(nextValue);
        }
        if (nextValue === currentValue) return;
        onValueChange?.(nextValue);
        if (onChange) {
          const target = {
            value: nextValue,
            name: name ?? '',
            id: id ?? '',
          } as HTMLSelectElement;
          onChange({
            target,
            currentTarget: target,
          } as React.ChangeEvent<HTMLSelectElement>);
        }
      },
      [controlledValue, currentValue, id, name, onChange, onValueChange],
    );

    const isSearchable = searchable ?? flatOptions.length > SEARCHABLE_OPTION_THRESHOLD;
    const { contains } = ComboboxPrimitive.useFilter({ multiple: true });

    const filterOption = React.useCallback(
      (option: SelectOption, query: string) => {
        if (contains(option, query, (opt) => opt.label)) return true;
        if (option.keywords && option.keywords.length > 0) {
          return option.keywords.some((kw) =>
            contains({ ...option, label: kw }, query, (opt) => opt.label),
          );
        }
        return false;
      },
      [contains],
    );

    const { probeRef, container: dialogContainer } = useModalPortalContainer(!isSearchable);

    if (isSearchable) {
      return (
        <Combobox<SelectOption>
          items={hasGroups ? groupedItems : flatOptions}
          value={selectedOption}
          disabled={disabled}
          required={required}
          name={name}
          autoComplete={autoComplete}
          autoHighlight
          itemToStringLabel={(item) => item.label}
          itemToStringValue={(item) => item.value}
          isItemEqualToValue={(a, b) => a.value === b.value}
          filter={filterOption}
          onValueChange={(nextItem) => {
            if (nextItem) {
              emitValueChange(nextItem.value);
            } else if (flatOptions.some((opt) => opt.value === '')) {
              emitValueChange('');
            }
          }}
        >
          <ComboboxTrigger
            ref={ref}
            id={id}
            disabled={disabled}
            className={cn(TRIGGER_BASE_CLASS, className)}
            {...buttonProps}
          >
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-left',
                isPlaceholderTone && 'text-muted-foreground',
              )}
            >
              {displayLabel}
            </span>
          </ComboboxTrigger>

          <ComboboxContent
            className={cn(
              'min-w-[max(var(--anchor-width),14rem)] max-w-[min(28rem,var(--available-width))]',
              contentClassName,
            )}
          >
            <ComboboxInput
              showTrigger={false}
              showClear
              showSearchIcon
              placeholder={searchPlaceholder}
            />
            <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
            {hasGroups ? (
              <ComboboxList>
                {(group: ComboboxOptionGroup) => (
                  <ComboboxGroup key={group.label || '__ungrouped__'} items={group.items}>
                    {group.label ? <ComboboxLabel>{group.label}</ComboboxLabel> : null}
                    <ComboboxCollection>
                      {(item: SelectOption) => (
                        <ComboboxItem
                          key={`${group.label}::${item.value}`}
                          value={item}
                          disabled={item.disabled}
                        >
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        </ComboboxItem>
                      )}
                    </ComboboxCollection>
                  </ComboboxGroup>
                )}
              </ComboboxList>
            ) : (
              <ComboboxList>
                {(item: SelectOption) => (
                  <ComboboxItem key={item.value} value={item} disabled={item.disabled}>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            )}
          </ComboboxContent>
        </Combobox>
      );
    }

    return (
      <>
        <span ref={probeRef} hidden aria-hidden="true" />
        <SelectPrimitive.Root
          value={currentValue}
          disabled={disabled}
          required={required}
          name={name}
          autoComplete={autoComplete}
          modal={false}
          onValueChange={(nextValue) => {
            if (typeof nextValue === 'string') {
              emitValueChange(nextValue);
            }
          }}
        >
          <SelectPrimitive.Trigger
            ref={ref}
            id={id}
            disabled={disabled}
            className={cn(TRIGGER_BASE_CLASS, className)}
            {...buttonProps}
          >
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-left',
                isPlaceholderTone && 'text-muted-foreground',
              )}
            >
              {displayLabel}
            </span>
            <SelectPrimitive.Icon className="pointer-events-none shrink-0 text-muted-foreground">
              <ChevronDownIcon className="size-3.5" />
            </SelectPrimitive.Icon>
          </SelectPrimitive.Trigger>

          <SelectPrimitive.Portal container={dialogContainer}>
            <SelectPrimitive.Positioner
              side="bottom"
              align="start"
              sideOffset={6}
              alignItemWithTrigger={false}
              className="pointer-events-auto isolate z-[60]"
            >
              <SelectPrimitive.Popup
                data-slot="select-content"
                className={cn(
                  'relative max-h-80 w-max min-w-[var(--anchor-width)] max-w-[min(28rem,var(--available-width))] origin-(--transform-origin) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-float animate-scale-in',
                  contentClassName,
                )}
              >
                <SelectPrimitive.List className="max-h-80 overflow-y-auto p-1">
                  {flatOptions.length === 0 ? (
                    <div className="px-3 py-3 text-center text-xs text-muted-foreground">
                      {emptyMessage}
                    </div>
                  ) : hasGroups ? (
                    groupedItems.map((group) => (
                      <SelectPrimitive.Group key={group.label || '__ungrouped__'}>
                        {group.label ? (
                          <SelectPrimitive.GroupLabel className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {group.label}
                          </SelectPrimitive.GroupLabel>
                        ) : null}
                        {group.items.map((item) => (
                          <SelectPrimitive.Item
                            key={`${group.label}::${item.value}`}
                            value={item.value}
                            disabled={item.disabled}
                            className={cn(
                              'relative flex w-full cursor-default select-none items-center gap-2 rounded-md py-1.5 pl-2.5 pr-8 text-sm outline-none transition-colors',
                              'data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground',
                              'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                            )}
                          >
                            <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
                              {item.label}
                            </SelectPrimitive.ItemText>
                            <SelectPrimitive.ItemIndicator className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
                              <CheckIcon className="size-3.5 text-primary" />
                            </SelectPrimitive.ItemIndicator>
                          </SelectPrimitive.Item>
                        ))}
                      </SelectPrimitive.Group>
                    ))
                  ) : (
                    flatOptions.map((item) => (
                      <SelectPrimitive.Item
                        key={item.value}
                        value={item.value}
                        disabled={item.disabled}
                        className={cn(
                          'relative flex w-full cursor-default select-none items-center gap-2 rounded-md py-1.5 pl-2.5 pr-8 text-sm outline-none transition-colors',
                          'data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground',
                          'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                        )}
                      >
                        <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
                          {item.label}
                        </SelectPrimitive.ItemText>
                        <SelectPrimitive.ItemIndicator className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
                          <CheckIcon className="size-3.5 text-primary" />
                        </SelectPrimitive.ItemIndicator>
                      </SelectPrimitive.Item>
                    ))
                  )}
                </SelectPrimitive.List>
              </SelectPrimitive.Popup>
            </SelectPrimitive.Positioner>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
      </>
    );
  },
);
Select.displayName = 'Select';

export { Select };
