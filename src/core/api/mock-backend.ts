import type {
  AppLanguage,
  DemoRole,
  NotificationItem,
  SystemModulesResponse,
  TenantConfig,
  UserProfile,
} from '@/core/api/contracts';
import {
  buildMockNotifications,
  buildMockProfile,
  buildSystemModules,
  resolveTenantConfig,
} from '@/core/api/fixtures';

/**
 * Bundled, data-driven mock of the platform bootstrap API.
 * It deliberately mirrors the production response shapes 1:1 so switching
 * VITE_USE_MOCK_API=false requires no component changes.
 */

export interface ProfileRequest {
  tenantId: string;
  language: AppLanguage;
  role: DemoRole;
  impersonatedUserId: string | null;
}

const latency = (min = 220, max = 460): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, min + Math.random() * (max - min));
  });

export async function mockFetchUserProfile(request: ProfileRequest): Promise<UserProfile> {
  await latency();
  return buildMockProfile({
    language: request.language,
    role: request.role,
    impersonatedUserId: request.impersonatedUserId,
    tenantId: request.tenantId,
  });
}

export async function mockFetchTenantConfig(tenantId: string): Promise<TenantConfig> {
  await latency(160, 320);
  return resolveTenantConfig(tenantId);
}

export async function mockFetchSystemModules(language: AppLanguage): Promise<SystemModulesResponse> {
  await latency(200, 420);
  return buildSystemModules(language);
}

export async function mockFetchNotifications(
  tenantId: string,
  language: AppLanguage,
): Promise<NotificationItem[]> {
  await latency(120, 260);
  return buildMockNotifications(tenantId, language);
}
