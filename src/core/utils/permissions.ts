import { createMongoAbility, type MongoAbility } from '@casl/ability';
import type {
  MenuItemDefinition,
  ModuleDefinition,
  PermissionRule,
  RequiredPermission,
  SystemModulesResponse,
  UserProfile,
} from '@/core/api/contracts';
import { MOBILE_DOCK_PRIMARY_COUNT } from '@/core/utils/nav-model';

export type AppAbility = MongoAbility<[string, string]>;

export interface AccessSubject {
  requiredPermission?: RequiredPermission;
  featureFlag?: string;
}

/** Maps the backend permission payload onto CASL rules. */
export function buildAbility(rules: PermissionRule[]): AppAbility {
  return createMongoAbility<[string, string]>(
    rules.map((rule) => ({
      action: rule.action,
      subject: rule.subject,
      ...(rule.conditions ? { conditions: rule.conditions } : {}),
      ...(rule.inverted ? { inverted: rule.inverted } : {}),
    })),
  );
}

export function isAllowed(ability: AppAbility, rule?: RequiredPermission): boolean {
  if (!rule) return true;
  return ability.can(rule.action, rule.subject);
}

export function hasFeature(profile: UserProfile | null, flag?: string): boolean {
  if (!flag) return true;
  return Boolean(profile?.featureFlags.includes(flag));
}

export function isSubjectVisible(
  ability: AppAbility,
  profile: UserProfile | null,
  subject: AccessSubject,
): boolean {
  return isAllowed(ability, subject.requiredPermission) && hasFeature(profile, subject.featureFlag);
}

export function filterVisibleModules(
  modules: ModuleDefinition[],
  ability: AppAbility,
  profile: UserProfile | null,
): ModuleDefinition[] {
  return modules.filter((module) => isSubjectVisible(ability, profile, module));
}

export function filterVisibleItems(
  module: ModuleDefinition,
  ability: AppAbility,
  profile: UserProfile | null,
): ModuleDefinition {
  return {
    ...module,
    sections: module.sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => isSubjectVisible(ability, profile, item)),
      }))
      .filter((section) => section.items.length > 0),
  };
}

export function isItemVisible(
  item: MenuItemDefinition,
  ability: AppAbility,
  profile: UserProfile | null,
): boolean {
  return isSubjectVisible(ability, profile, item);
}

/** True when `moduleId` sits outside the fixed primary mobile dock slots. */
export function isMobileDockOverflowModule(
  modules: SystemModulesResponse | null,
  moduleId: string,
  ability: AppAbility,
  profile: UserProfile | null,
): boolean {
  if (!modules) return false;
  const fixedPrimary = filterVisibleModules(modules.primary, ability, profile).slice(
    0,
    MOBILE_DOCK_PRIMARY_COUNT,
  );
  return !fixedPrimary.some((entry) => entry.id === moduleId);
}
