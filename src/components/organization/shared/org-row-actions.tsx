import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { translateAdminOrgLabel } from "@/components/admin-console/shared/admin-org-labels"
import * as React from "react"
import { MoreHorizontalIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useIsMobile } from "@/hooks/use-mobile"

export interface OrgActionItem {
  id: string
  label: string
  icon?: React.ReactNode
  variant?: "default" | "destructive"
  separatorBefore?: boolean
  disabled?: boolean
  onSelect: () => void
}

export interface OrgRowActionsProps {
  title: string
  subtitle?: string
  items: OrgActionItem[]
}

function MobileActionDrawer({
  open,
  title,
  subtitle,
  items,
  onOpenChange,
}: Readonly<{
  open: boolean
  title: string
  subtitle?: string
  items: OrgActionItem[]
  onOpenChange: (open: boolean) => void
}>) {
  const { t } = useTranslation()
  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
      <DrawerContent>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle className="truncate">{title}</DrawerTitle>
          {subtitle && <DrawerDescription className="truncate">{subtitle}</DrawerDescription>}
        </DrawerHeader>
        <div className="flex flex-col gap-1 p-3">
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {item.separatorBefore && <div className="my-1 h-px bg-border" />}
              <Button
                type="button"
                variant="ghost"
                disabled={item.disabled}
                className={
                  item.variant === "destructive"
                    ? "h-10 justify-start gap-2.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    : "h-10 justify-start gap-2.5"
                }
                onClick={() => {
                  onOpenChange(false)
                  item.onSelect()
                }}
              >
                {item.icon}
                {translateAdminOrgLabel(t, item.label)}
              </Button>
            </React.Fragment>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export function OrgRowActions({ title, subtitle, items }: Readonly<OrgRowActionsProps>) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  if (items.length === 0) {
    return null
  }

  if (isMobile) {
    return (
      <>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("orgUi.shared.rowActionsAria", { title })}
          onClick={(e) => {
            e.stopPropagation()
            setDrawerOpen(true)
          }}
        >
          <MoreHorizontalIcon />
        </Button>
        <MobileActionDrawer
          open={drawerOpen}
          title={title}
          subtitle={subtitle}
          items={items}
          onOpenChange={setDrawerOpen}
        />
      </>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("orgUi.shared.rowActionsAria", { title })}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {items.map((item) => (
          <React.Fragment key={item.id}>
            {item.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem
              variant={item.variant}
              disabled={item.disabled}
              onClick={item.onSelect}
            >
              {item.icon}
              {translateAdminOrgLabel(t, item.label)}
            </DropdownMenuItem>
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
