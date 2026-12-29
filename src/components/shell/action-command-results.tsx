import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type { ModuleConfig, SearchActionItem } from "@/adapters/types"
import {
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { AppIcon } from "@/lib/icon-registry"

export interface ActionCommandResultsProps {
  isMobile: boolean
  modules: ModuleConfig[]
  quickActions: SearchActionItem[]
  onSelectModule: (module: ModuleConfig) => void
  onSelectMenu: (module: ModuleConfig, menuId: string) => void
  onSelectAction: (action: SearchActionItem) => void
}

export function ActionCommandResults({
  isMobile,
  modules,
  quickActions,
  onSelectModule,
  onSelectMenu,
  onSelectAction,
}: Readonly<ActionCommandResultsProps>) {
  const { t } = useTranslation()
  const itemClassName = isMobile ? "py-2.5" : undefined

  return (
    <>
      <CommandEmpty>{t("shell.noResults")}</CommandEmpty>

      <CommandGroup heading={t("shell.quickActions")}>
        {quickActions.map((action) => (
          <CommandItem
            key={action.id}
            value={`${action.label} ${action.group}`}
            className={itemClassName}
            onSelect={() => onSelectAction(action)}
          >
            <AppIcon name={action.icon} />
            <span>{action.label}</span>
            {action.shortcut && <CommandShortcut>{action.shortcut.join("")}</CommandShortcut>}
          </CommandItem>
        ))}
      </CommandGroup>

      <CommandSeparator />

      <CommandGroup heading={t("shell.modules")}>
        {modules.map((mod) => (
          <CommandItem
            key={mod.id}
            value={`${mod.name} module ${mod.category}`}
            className={itemClassName}
            onSelect={() => onSelectModule(mod)}
          >
            <AppIcon name={mod.icon} />
            <span>{mod.name}</span>
            <CommandShortcut>{mod.category}</CommandShortcut>
          </CommandItem>
        ))}
      </CommandGroup>

      <CommandSeparator />

      <CommandGroup heading={t("shell.menus")}>
        {modules.flatMap((mod) =>
          mod.fullWorkspace
            ? []
            : mod.sections.flatMap((section) =>
                section.items.map((item) => (
                  <CommandItem
                    key={`${mod.id}-${item.id}`}
                    value={`${mod.name} ${section.label} ${item.label}`}
                    className={itemClassName}
                    onSelect={() => onSelectMenu(mod, item.id)}
                  >
                    <AppIcon name={item.icon ?? mod.icon} />
                    <span>
                      {mod.name} / {item.label}
                    </span>
                    <CommandShortcut>{section.label}</CommandShortcut>
                  </CommandItem>
                ))
              )
        )}
      </CommandGroup>
    </>
  )
}
