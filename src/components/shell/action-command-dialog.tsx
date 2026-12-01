import * as React from "react"
import { ArrowLeftIcon, XIcon } from "lucide-react"
import type { ModuleConfig, SearchActionItem } from "@/adapters/types"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useMobileBackGesture } from "@/hooks/use-mobile-back-gesture"
import { AppIcon } from "@/lib/icon-registry"

export interface ActionCommandDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
  modules: ModuleConfig[]
  quickActions: SearchActionItem[]
  onSelectModule: (module: ModuleConfig) => void
  onSelectMenu: (module: ModuleConfig, menuId: string) => void
  onSelectAction: (action: SearchActionItem) => void
}

export function ActionCommandDialog({
  open,
  onOpenChange,
  isMobile = false,
  modules,
  quickActions,
  onSelectModule,
  onSelectMenu,
  onSelectAction,
}: ActionCommandDialogProps) {
  const [searchQuery, setSearchQuery] = React.useState("")

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setSearchQuery("")
      }
      onOpenChange(nextOpen)
    },
    [onOpenChange]
  )

  const handleBackGestureClose = React.useCallback(() => {
    handleOpenChange(false)
  }, [handleOpenChange])

  const { markNavigatingAway } = useMobileBackGesture({
    open,
    enabled: isMobile,
    onClose: handleBackGestureClose,
  })

  const commandResults = (
    <>
      <CommandEmpty>No matching modules, views, or actions.</CommandEmpty>

      <CommandGroup heading="Quick Actions">
        {quickActions.map((action) => (
          <CommandItem
            key={action.id}
            value={`${action.label} ${action.group}`}
            className={isMobile ? "py-2.5" : undefined}
            onSelect={() => {
              if (
                action.targetPath ||
                action.actionType === "open-notifications"
              ) {
                markNavigatingAway()
              }
              handleOpenChange(false)
              onSelectAction(action)
            }}
          >
            <AppIcon name={action.icon} />
            <span>{action.label}</span>
            {action.shortcut && (
              <CommandShortcut>{action.shortcut.join("")}</CommandShortcut>
            )}
          </CommandItem>
        ))}
      </CommandGroup>

      <CommandSeparator />

      <CommandGroup heading="Modules">
        {modules.map((mod) => (
          <CommandItem
            key={mod.id}
            value={`${mod.name} module ${mod.category}`}
            className={isMobile ? "py-2.5" : undefined}
            onSelect={() => {
              markNavigatingAway()
              handleOpenChange(false)
              onSelectModule(mod)
            }}
          >
            <AppIcon name={mod.icon} />
            <span>{mod.name}</span>
            <CommandShortcut>{mod.category}</CommandShortcut>
          </CommandItem>
        ))}
      </CommandGroup>

      <CommandSeparator />

      <CommandGroup heading="Menus & Views">
        {modules.flatMap((mod) =>
          mod.fullWorkspace
            ? []
            : mod.sections.flatMap((section) =>
                section.items.map((item) => (
                  <CommandItem
                    key={`${mod.id}-${item.id}`}
                    value={`${mod.name} ${section.label} ${item.label}`}
                    className={isMobile ? "py-2.5" : undefined}
                    onSelect={() => {
                      markNavigatingAway()
                      handleOpenChange(false)
                      onSelectMenu(mod, item.id)
                    }}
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

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={handleOpenChange}
        swipeDirection="right"
      >
        <DrawerContent className="bg-background data-[swipe-axis=x]:[--drawer-content-width:100vw] data-[swipe-axis=x]:sm:[--drawer-content-width:100vw] data-[swipe-direction=right]:rounded-none data-[swipe-direction=right]:border-l-0">
          <DrawerHeader className="sr-only">
            <DrawerTitle>Search menus, actions, records</DrawerTitle>
            <DrawerDescription>
              Jump to any authorized module, view, or shell action.
            </DrawerDescription>
          </DrawerHeader>

          <Command className="flex h-full min-h-0 flex-1 flex-col rounded-none! bg-background p-0">
            <div className="flex h-14 shrink-0 items-center gap-1.5 border-b bg-background px-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleOpenChange(false)}
                aria-label="Close search"
              >
                <ArrowLeftIcon />
              </Button>

              <div className="min-w-0 flex-1 [&>[data-slot=command-input-wrapper]]:p-0">
                <CommandInput
                  autoFocus
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder="Search menus, actions, records..."
                />
              </div>

              {searchQuery.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <XIcon />
                </Button>
              )}
            </div>

            <CommandList className="min-h-0 max-h-none flex-1 px-2 py-2">
              {commandResults}
            </CommandList>
          </Command>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Search menus, actions, records"
      description="Jump to any authorized module, view, or shell action."
    >
      <Command>
        <CommandInput
          value={searchQuery}
          onValueChange={setSearchQuery}
          placeholder="Search menus, actions, records..."
        />
        <CommandList>{commandResults}</CommandList>
      </Command>
    </CommandDialog>
  )
}
