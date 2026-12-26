import type * as React from "react"
import {
  CompassIcon,
  MessageSquarePlusIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useIsMobile } from "@/hooks/use-mobile"

export type ChatFilterTab = "all" | "unread" | "channels" | "direct"

function HeaderActionIconButton({
  label,
  isMobile,
  onClick,
  children,
}: Readonly<{
  label: string
  isMobile: boolean
  onClick: () => void
  children: React.ReactNode
}>) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size={isMobile ? "icon-sm" : "icon-xs"}
            onClick={onClick}
            aria-label={label}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function parseFilterTab(value: string): ChatFilterTab {
  if (value === "unread" || value === "channels" || value === "direct") {
    return value
  }
  return "all"
}

export interface ChatConversationListHeaderProps {
  totalUnread: number
  search: string
  filter: ChatFilterTab
  onSearchChange: (value: string) => void
  onFilterChange: (next: ChatFilterTab) => void
  onOpenSearch: () => void
  onOpenDiscover: () => void
  onOpenNewDm: () => void
  onOpenCreateChannel: () => void
}

export function ChatConversationListHeader(
  props: Readonly<ChatConversationListHeaderProps>
) {
  const isMobile = useIsMobile()

  return (
    <div className="flex shrink-0 flex-col gap-2.5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold">Messages</h2>
          {props.totalUnread > 0 && (
            <Badge variant="secondary">{props.totalUnread}</Badge>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <HeaderActionIconButton
            label="Search messages"
            isMobile={isMobile}
            onClick={props.onOpenSearch}
          >
            <SearchIcon />
          </HeaderActionIconButton>
          <HeaderActionIconButton
            label="Browse public channels"
            isMobile={isMobile}
            onClick={props.onOpenDiscover}
          >
            <CompassIcon />
          </HeaderActionIconButton>
          <HeaderActionIconButton
            label="New direct message"
            isMobile={isMobile}
            onClick={props.onOpenNewDm}
          >
            <MessageSquarePlusIcon />
          </HeaderActionIconButton>
          <HeaderActionIconButton
            label="Create channel"
            isMobile={isMobile}
            onClick={props.onOpenCreateChannel}
          >
            <PlusIcon />
          </HeaderActionIconButton>
        </div>
      </div>

      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          value={props.search}
          onChange={(event) => props.onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && props.search) {
              event.preventDefault()
              props.onSearchChange("")
            }
          }}
          placeholder="Filter conversations..."
          aria-label="Filter conversations"
        />
        {props.search.length > 0 && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Clear filter"
              onClick={() => props.onSearchChange("")}
            >
              <XIcon className="size-3.5" />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      <Tabs
        value={props.filter}
        onValueChange={(value) => props.onFilterChange(parseFilterTab(value))}
      >
        <TabsList className="w-full">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="channels">Channels</TabsTrigger>
          <TabsTrigger value="direct">DMs</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  )
}
