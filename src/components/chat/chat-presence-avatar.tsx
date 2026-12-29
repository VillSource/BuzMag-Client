import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export interface ChatPresenceAvatarProps {
  initials: string
  avatarUrl?: string | null
  online?: boolean
  size?: "default" | "sm" | "lg"
  children?: React.ReactNode
  className?: string
}

export function ChatPresenceAvatar({
  initials,
  avatarUrl,
  online = false,
  size = "default",
  children,
  className,
}: Readonly<ChatPresenceAvatarProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <Avatar size={size} className={cn("overflow-visible", className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={initials} />}
      <AvatarFallback>{children ?? initials}</AvatarFallback>
      {online && (
        <AvatarBadge
          aria-label={chatExtraT("chatExtra.text.online", { defaultValue: "Online" })}
          className="-right-0.5 -bottom-0.5 z-20 bg-emerald-500 bg-blend-normal ring-2 ring-background group-data-[size=default]/avatar:size-3 group-data-[size=lg]/avatar:size-3.5 group-data-[size=sm]/avatar:size-2.5 dark:bg-emerald-400"
        />
      )}
    </Avatar>
  )
}
