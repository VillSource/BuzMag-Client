import { useMemo, type ReactNode } from 'react';
import { AbilityProvider as CaslAbilityProvider } from '@casl/react';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { buildAbility } from '@/core/utils/permissions';

export function AbilityProvider({ children }: { children: ReactNode }) {
  const user = useShellConfigStore((state) => state.user);
  const ability = useMemo(() => buildAbility(user?.permissions ?? []), [user]);

  return <CaslAbilityProvider value={ability}>{children}</CaslAbilityProvider>;
}
