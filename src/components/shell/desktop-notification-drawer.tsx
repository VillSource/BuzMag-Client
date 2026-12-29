import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { NotificationItem } from "@/adapters/types"
import { NotificationListView } from "@/components/shell/notification-list-view"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useMobileBackGesture } from "@/hooks/use-mobile-back-gesture"

export interface DesktopNotificationDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
  notifications: NotificationItem[]
  onSelectNotification: (notification: NotificationItem) => void
  onMarkAllRead: () => void
}

export function DesktopNotificationDrawer({
  open,
  onOpenChange,
  isMobile = false,
  notifications,
  onSelectNotification,
  onMarkAllRead,
}: Readonly<DesktopNotificationDrawerProps>) {
  const { t } = useTranslation()
  const handleClose = React.useCallback(() => {
    onOpenChange(false)
  }, [onOpenChange])

  const { markNavigatingAway } = useMobileBackGesture({
    open,
    enabled: isMobile,
    onClose: handleClose,
  })

  const handleSelect = React.useCallback(
    (notification: NotificationItem) => {
      if (notification.link || notification.moduleId) {
        markNavigatingAway()
      }
      onSelectNotification(notification)
    },
    [markNavigatingAway, onSelectNotification]
  )

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
      <DrawerContent
        className={
          isMobile
            ? "bg-background data-[swipe-axis=x]:[--drawer-content-width:100vw] data-[swipe-axis=x]:sm:[--drawer-content-width:100vw] data-[swipe-direction=right]:rounded-none data-[swipe-direction=right]:border-l-0"
            : undefined
        }
      >
        <DrawerHeader className="sr-only">
          <DrawerTitle>{t("notifications")}</DrawerTitle>
          <DrawerDescription>{t("shell.updates")}</DrawerDescription>
        </DrawerHeader>
        <NotificationListView
          notifications={notifications}
          onSelectNotification={handleSelect}
          onMarkAllRead={onMarkAllRead}
          onBack={isMobile ? handleClose : undefined}
          onClose={isMobile ? undefined : handleClose}
        />
      </DrawerContent>
    </Drawer>
  )
}
