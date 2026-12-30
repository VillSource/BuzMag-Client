import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { CompassIcon, MessageSquarePlusIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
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

export function ChatConversationListHeader(props: Readonly<ChatConversationListHeaderProps>) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()

  return (
    <div className="flex shrink-0 flex-col gap-2.5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold">{t("chat.messages")}</h2>
          {props.totalUnread > 0 && <Badge variant="secondary">{props.totalUnread}</Badge>}
        </div>

        <div className="flex items-center gap-0.5">
          <HeaderActionIconButton
            label={t("chat.searchMessages")}
            isMobile={isMobile}
            onClick={props.onOpenSearch}
          >
            <SearchIcon />
          </HeaderActionIconButton>
          <HeaderActionIconButton
            label={t("chat.browseChannels")}
            isMobile={isMobile}
            onClick={props.onOpenDiscover}
          >
            <CompassIcon />
          </HeaderActionIconButton>
          <HeaderActionIconButton
            label={t("chat.newDirect")}
            isMobile={isMobile}
            onClick={props.onOpenNewDm}
          >
            <MessageSquarePlusIcon />
          </HeaderActionIconButton>
          <HeaderActionIconButton
            label={t("chat.createChannel")}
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
          placeholder={t("chat.filterPlaceholder")}
          aria-label={t("chat.filterConversations")}
        />
        {props.search.length > 0 && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={t("chat.clearFilter")}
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
          <TabsTrigger value="all">{t("chat.all")}</TabsTrigger>
          <TabsTrigger value="unread">{t("chat.unread")}</TabsTrigger>
          <TabsTrigger value="channels">{t("chat.channels")}</TabsTrigger>
          <TabsTrigger value="direct">{t("chat.direct")}</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  )
}
