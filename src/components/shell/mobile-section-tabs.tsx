import * as React from "react"
import type { ModuleSection } from "@/adapters/types"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface MobileSectionTabsProps {
  section: ModuleSection
  activeMenuId?: string
  showWhenSingleItem?: boolean
  onSelectMenu: (menuId: string) => void
}

export function MobileSectionTabs({
  section,
  activeMenuId,
  showWhenSingleItem = false,
  onSelectMenu,
}: Readonly<MobileSectionTabsProps>) {
  const tabRefs = React.useRef<Map<string, HTMLElement>>(new Map())
  const currentMenuId = activeMenuId ?? section.items[0]?.id

  const shouldHide =
    section.items.length === 0 ||
    (!showWhenSingleItem && section.items.length <= 1)

  const activeTabKey = currentMenuId
    ? `${section.id}:${currentMenuId}`
    : undefined

  React.useEffect(() => {
    if (shouldHide || !activeTabKey) {
      return
    }
    const activeTabEl = tabRefs.current.get(activeTabKey)
    if (!activeTabEl) {
      return
    }
    const frameId = window.requestAnimationFrame(() => {
      activeTabEl.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      })
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [activeTabKey, shouldHide])

  if (shouldHide) {
    return null
  }

  return (
    <div
      data-slot="mobile-section-tabs"
      className="shrink-0 overflow-x-auto scroll-smooth border-b bg-background px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <Tabs
        value={currentMenuId}
        onValueChange={(value) => onSelectMenu(String(value))}
      >
        <TabsList className="w-max flex-nowrap">
          {section.items.map((item) => {
            const tabKey = `${section.id}:${item.id}`
            return (
              <TabsTrigger
                key={item.id}
                value={item.id}
                ref={(node) => {
                  if (node) {
                    tabRefs.current.set(tabKey, node)
                  } else {
                    tabRefs.current.delete(tabKey)
                  }
                }}
                className="shrink-0 whitespace-nowrap px-3"
              >
                {item.label}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>
    </div>
  )
}
