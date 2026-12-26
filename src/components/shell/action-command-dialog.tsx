import * as React from "react"
import { ArrowLeftIcon, XIcon } from "lucide-react"
import type { ModuleConfig, SearchActionItem } from "@/adapters/types"
import { ActionCommandResults } from "@/components/shell/action-command-results"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
} from "@/components/ui/command"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useMobileBackGesture } from "@/hooks/use-mobile-back-gesture"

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

interface MobileCommandDrawerProps {
  open: boolean
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

function MobileCommandDrawer({
  open,
  searchQuery,
  onSearchQueryChange,
  onOpenChange,
  children,
}: Readonly<MobileCommandDrawerProps>) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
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
              onClick={() => onOpenChange(false)}
              aria-label="Close search"
            >
              <ArrowLeftIcon />
            </Button>

            <div className="min-w-0 flex-1 [&>[data-slot=command-input-wrapper]]:p-0">
              <CommandInput
                autoFocus
                value={searchQuery}
                onValueChange={onSearchQueryChange}
                placeholder="Search menus, actions, records..."
              />
            </div>

            {searchQuery.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onSearchQueryChange("")}
                aria-label="Clear search"
              >
                <XIcon />
              </Button>
            )}
          </div>

          <CommandList className="min-h-0 max-h-none flex-1 px-2 py-2">
            {children}
          </CommandList>
        </Command>
      </DrawerContent>
    </Drawer>
  )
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
}: Readonly<ActionCommandDialogProps>) {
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

  const results = (
    <ActionCommandResults
      isMobile={isMobile}
      modules={modules}
      quickActions={quickActions}
      onSelectAction={(action) => {
        if (action.targetPath || action.actionType === "open-notifications") {
          markNavigatingAway()
        }
        handleOpenChange(false)
        onSelectAction(action)
      }}
      onSelectModule={(mod) => {
        markNavigatingAway()
        handleOpenChange(false)
        onSelectModule(mod)
      }}
      onSelectMenu={(mod, menuId) => {
        markNavigatingAway()
        handleOpenChange(false)
        onSelectMenu(mod, menuId)
      }}
    />
  )

  if (isMobile) {
    return (
      <MobileCommandDrawer
        open={open}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onOpenChange={handleOpenChange}
      >
        {results}
      </MobileCommandDrawer>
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
        <CommandList>{results}</CommandList>
      </Command>
    </CommandDialog>
  )
}
