import { useAbility } from '@casl/react';
import type { AppAbility } from '@/core/utils/permissions';

/** Typed access to the CASL ability provided by <AbilityProvider>. */
export function useAppAbility(): AppAbility {
  return useAbility<AppAbility>();
}
