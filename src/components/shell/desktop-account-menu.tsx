import { LanguagesIcon, LogOutIcon, UserRoundIcon } from "lucide-react"
import type { UserProfile } from "@/adapters/types"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { languages } from "@/lib/languages"

export function DesktopAccountMenu({
  user,
  onOpenProfile,
  onSignOut,
}: Readonly<{
  user: UserProfile
  onOpenProfile: () => void
  onSignOut: () => void
}>) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full"
            aria-label={t("shell.accountMenu", { name: user.name })}
          />
        }
      >
        <Avatar>
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} />}
          <AvatarFallback>{user.initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="right"
        align="end"
        sideOffset={10}
        className="w-72 max-w-[calc(100vw-1rem)] p-1.5"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-3 font-normal">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar size="lg" className="shrink-0">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                <AvatarFallback>{user.initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-foreground">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                {user.role && (
                  <span className="truncate text-xs text-muted-foreground">{user.role}</span>
                )}
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onOpenProfile} className="my-1 gap-3 px-2.5 py-2">
          <UserRoundIcon className="text-muted-foreground" />
          <span>{t("myProfile")}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <AccountLanguageSelector />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={onSignOut}
          className="mt-1 gap-3 px-2.5 py-2"
        >
          <LogOutIcon />
          <span>{t("signOut")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AccountLanguageSelector() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  return (
    <div className="px-2.5 py-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <LanguagesIcon className="size-4" />
        {t("language")}
      </div>
      <div
        role="group"
        aria-label={t("selectLanguage")}
        className="flex flex-wrap gap-1 rounded-lg bg-muted p-1 [&>*]:flex-1"
      >
        {languages.map(({ code, label }) => (
          <Button
            key={code}
            size="sm"
            variant={language === code ? "secondary" : "ghost"}
            className={language === code ? "bg-background shadow-sm" : "text-muted-foreground"}
            aria-pressed={language === code}
            onClick={() => void i18n.changeLanguage(code)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  )
}
