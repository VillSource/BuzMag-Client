import type { UserDto } from '@/core/api/generated/types/UserDto';
import { initials as computeInitials } from '@/core/utils/format';

export interface ResolvedUser {
  id: string;
  displayName: string;
  userName: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  imageUrl: string | null;
  isActive: boolean;
  initials: string;
  jobTitle?: string | null;
}

export function mapUserDtoToResolvedUser(dto: UserDto): ResolvedUser | null {
  const id = dto.id?.trim();
  if (!id) return null;

  const firstName = dto.firstName?.trim() || null;
  const lastName = dto.lastName?.trim() || null;
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  const userName = dto.userName?.trim() || null;
  const email = dto.email?.trim() || null;
  const displayName = fullName || userName || email || `User ${id.slice(0, 6)}`;

  return {
    id,
    displayName,
    userName,
    firstName,
    lastName,
    email,
    imageUrl: dto.imageUrl?.trim() || null,
    isActive: dto.isActive ?? true,
    initials: computeInitials(displayName) || id.slice(0, 2).toUpperCase(),
  };
}

export function buildFallbackUser(userId: string): ResolvedUser {
  const shortId = userId ? userId.slice(0, 6) : 'user';
  const label = `User ${shortId}`;
  return {
    id: userId,
    displayName: label,
    userName: null,
    firstName: null,
    lastName: null,
    email: null,
    imageUrl: null,
    isActive: true,
    initials: shortId.slice(0, 2).toUpperCase(),
  };
}
