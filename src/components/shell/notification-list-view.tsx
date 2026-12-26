import * as React from "react"
import { ArrowLeftIcon, BellIcon, CheckCheckIcon, XIcon } from "lucide-react"
import type { NotificationItem } from "@/adapters/types"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface NotificationListViewProps {
  notifications: NotificationItem[]
  onSelectNotification: (notification: NotificationItem) => void
  onMarkAllRead: () => void
  onClose?: () => void
  onBack?: () => void
}

interface NotificationRowProps {
  notification: NotificationItem
  onSelect: (notification: NotificationItem) => void
}

function NotificationRow({ notification, onSelect }: Readonly<NotificationRowProps>) {
  return (
    <Item
      variant={notification.read ? "outline" : "muted"}
      size="sm"
      render={
        <button
          type="button"
          onClick={() => onSelect(notification)}
          className="text-left hover:bg-accent/60"
        />
      }
    >
      <ItemMedia>
        <Avatar size="sm">
          <AvatarFallback>{notification.actorInitials ?? "SY"}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          <span>{notification.title}</span>
          {!notification.read && <Badge variant="default">New</Badge>}
        </ItemTitle>
        <ItemDescription>{notification.description}</ItemDescription>
      </ItemContent>
      <ItemActions className="self-start">
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          {notification.timestamp}
        </span>
      </ItemActions>
    </Item>
  )
}

interface NotificationHeaderProps {
  unreadCount: number
  onMarkAllRead: () => void
  onClose?: () => void
  onBack?: () => void
}

function NotificationHeader({
  unreadCount,
  onMarkAllRead,
  onClose,
  onBack,
}: Readonly<NotificationHeaderProps>) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        {onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Back to workspace"
          >
            <ArrowLeftIcon />
          </Button>
        )}
        <h2 className="text-base font-semibold">Notifications</h2>
        {unreadCount > 0 && <Badge variant="destructive">{unreadCount}</Badge>}
      </div>

      <div className="flex items-center gap-1">
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onMarkAllRead}>
            <CheckCheckIcon />
            <span>Mark all read</span>
          </Button>
        )}
        {onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close notifications"
          >
            <XIcon />
          </Button>
        )}
      </div>
    </div>
  )
}

export function NotificationListView({
  notifications,
  onSelectNotification,
  onMarkAllRead,
  onClose,
  onBack,
}: Readonly<NotificationListViewProps>) {
  const [filter, setFilter] = React.useState<"all" | "unread">("all")

  const unreadCount = React.useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  )

  const visibleItems = React.useMemo(
    () =>
      filter === "unread"
        ? notifications.filter((item) => !item.read)
        : notifications,
    [filter, notifications]
  )

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <NotificationHeader
        unreadCount={unreadCount}
        onMarkAllRead={onMarkAllRead}
        onClose={onClose}
        onBack={onBack}
      />

      <div className="shrink-0 px-4 pb-3">
        <Tabs
          value={filter}
          onValueChange={(value) =>
            setFilter(value === "unread" ? "unread" : "all")
          }
        >
          <TabsList>
            <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Separator />

      <ScrollArea className="min-h-0 flex-1">
        <div className="p-3">
          {visibleItems.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BellIcon />
                </EmptyMedia>
                <EmptyTitle>All caught up</EmptyTitle>
                <EmptyDescription>
                  {filter === "unread"
                    ? "You have no unread notifications."
                    : "No notifications to display."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ItemGroup className="gap-2">
              {visibleItems.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onSelect={onSelectNotification}
                />
              ))}
            </ItemGroup>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
