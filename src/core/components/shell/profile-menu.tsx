import type { ReactNode } from 'react';
import {
  Command,
  Layers,
  LogOut,
  Monitor,
  Moon,
  SlidersHorizontal,
  Sun,
  UserCog,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColorMode, DemoRole, DensityMode } from '@/core/api/contracts';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/core/components/ui/dropdown-menu';
import { useShellAuth } from '@/app/providers/auth-provider';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { initials } from '@/core/utils/format';
import { cn } from '@/core/utils/cn';

interface ProfileMenuProps {
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
}

const ROLE_KEYS: Record<DemoRole, string> = {
  admin: 'shell.roleAdmin',
  controller: 'shell.roleController',
  viewer: 'shell.roleViewer',
};

export function ProfileMenu({ children, side = 'top', align = 'end' }: ProfileMenuProps) {
  const { t } = useTranslation();
  const auth = useShellAuth();
  const user = useShellConfigStore((state) => state.user);
  const tenant = useShellConfigStore((state) => state.tenant);
  const demoRole = useShellConfigStore((state) => state.demoRole);
  const mode = useShellConfigStore((state) => state.mode);
  const density = useShellConfigStore((state) => state.density);
  const language = useShellConfigStore((state) => state.language);
  const setTenant = useShellConfigStore((state) => state.setTenant);
  const setDemoRole = useShellConfigStore((state) => state.setDemoRole);
  const setImpersonation = useShellConfigStore((state) => state.setImpersonation);
  const setMode = useShellConfigStore((state) => state.setMode);
  const setDensity = useShellConfigStore((state) => state.setDensity);
  const setLanguage = useShellConfigStore((state) => state.setLanguage);
  const setShortcutsOpen = useUiStore((state) => state.setShortcutsOpen);

  const impersonating = Boolean(user?.impersonation);
  const tenants = tenant?.availableTenants ?? [];

  const handleTenant = (tenantId: string, name: string) => {
    setTenant(tenantId);
    toast.success('Workspace switched', { description: name + ' · tenant context applied via headers' });
  };

  const handleRole = (role: DemoRole) => {
    setDemoRole(role);
    toast.info('Access role updated', { description: t(ROLE_KEYS[role]) });
  };

  const handleImpersonation = () => {
    if (impersonating) {
      setImpersonation(null);
      toast.success('Impersonation ended', { description: 'Restored your administrator session.' });
      return;
    }
    setImpersonation('usr_sarah');
    toast.warning('Impersonation started', {
      description: 'Acting as Sarah Jenkins · read-only permissions.',
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={align} className="w-72">
        <div className="flex items-start gap-3 px-2 py-2.5">
          <Avatar className="size-10 border border-border">
            {user?.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
            <AvatarFallback>{initials(user?.name ?? 'BuzMag User')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{user?.name ?? 'Guest'}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email ?? 'Not signed in'}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              {impersonating ? (
                <Badge variant="warning" className="normal-case tracking-normal">
                  read-only
                </Badge>
              ) : (
                <Badge variant="outline" className="normal-case tracking-normal">
                  {t(ROLE_KEYS[demoRole])}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('shell.workspace')}</DropdownMenuLabel>
        <DropdownMenuGroup>
          {tenants.map((entry) => (
            <DropdownMenuCheckboxItem
              key={entry.id}
              checked={tenant?.tenant.id === entry.id}
              onSelect={() => handleTenant(entry.id, entry.name)}
            >
              <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="truncate">{entry.name}</span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{entry.plan}</span>
              </span>
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <UserCog />
            <span className="flex-1">{t('shell.role')}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={demoRole} onValueChange={(value) => handleRole(value as DemoRole)}>
              {(Object.keys(ROLE_KEYS) as DemoRole[]).map((role) => (
                <DropdownMenuRadioItem key={role} value={role}>
                  {t(ROLE_KEYS[role])}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuItem onSelect={handleImpersonation}>
          <UserCog className={cn(impersonating && 'text-warning')} />
          {impersonating ? t('shell.stopImpersonation') : t('shell.impersonate')}
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun />
            <span className="flex-1">{t('shell.theme')}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={mode}
              onValueChange={(value) => setMode(value as ColorMode)}
            >
              <DropdownMenuRadioItem value="light">
                <Sun className="mr-1.5 size-3.5" /> {t('shell.themeLight')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <Moon className="mr-1.5 size-3.5" /> {t('shell.themeDark')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <Monitor className="mr-1.5 size-3.5" /> {t('shell.themeSystem')}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <SlidersHorizontal />
            <span className="flex-1">{t('shell.density')}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={density}
              onValueChange={(value) => setDensity(value as DensityMode)}
            >
              <DropdownMenuRadioItem value="comfortable">
                {t('shell.densityComfortable')} · 16px
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="normal">{t('shell.densityNormal')} · 14px</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="compact">{t('shell.densityCompact')} · 12px</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Layers />
            <span className="flex-1">{t('shell.language')}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={language} onValueChange={(value) => setLanguage(value as 'en' | 'th')}>
              <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="th">ไทย</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setShortcutsOpen(true)}>
          <Command />
          {t('shell.shortcuts')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            void auth.signoutRedirect();
          }}
        >
          <LogOut />
          {t('shell.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserAvatar({ className }: { className?: string }) {
  const user = useShellConfigStore((state) => state.user);
  const impersonating = Boolean(user?.impersonation);
  return (
    <Avatar className={cn('size-8 border border-border', impersonating && 'ring-2 ring-warning/70', className)}>
      {user?.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user?.name ?? 'User'} /> : null}
      <AvatarFallback>{initials(user?.name ?? 'BuzMag User')}</AvatarFallback>
    </Avatar>
  );
}
