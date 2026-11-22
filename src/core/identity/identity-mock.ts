import type { ResolvedUser } from '@/core/identity/identity.types';

export const MOCK_IDENTITY_USERS: ResolvedUser[] = [
  {
    id: 'usr_alex',
    displayName: 'Alex Morgan',
    userName: 'alex.morgan',
    firstName: 'Alex',
    lastName: 'Morgan',
    email: 'alex.morgan@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'AM',
    jobTitle: 'Operations Director',
  },
  {
    id: 'usr_sarah',
    displayName: 'Sarah Jenkins',
    userName: 'sarah.jenkins',
    firstName: 'Sarah',
    lastName: 'Jenkins',
    email: 'sarah.jenkins@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'SJ',
    jobTitle: 'Regional Finance Lead',
  },
  {
    id: 'usr_david',
    displayName: 'David Chen',
    userName: 'david.chen',
    firstName: 'David',
    lastName: 'Chen',
    email: 'david.chen@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'DC',
    jobTitle: 'Inventory Controller',
  },
  {
    id: 'usr_narin',
    displayName: 'Narin S.',
    userName: 'narin.s',
    firstName: 'Narin',
    lastName: 'S.',
    email: 'narin.s@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'NS',
    jobTitle: 'Procurement Specialist',
  },
  {
    id: 'usr_priya',
    displayName: 'Priya Patel',
    userName: 'priya.patel',
    firstName: 'Priya',
    lastName: 'Patel',
    email: 'priya.patel@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'PP',
    jobTitle: 'People Operations',
  },
  {
    id: 'usr_somchai',
    displayName: 'Somchai K.',
    userName: 'somchai.k',
    firstName: 'Somchai',
    lastName: 'K.',
    email: 'somchai.k@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'SK',
    jobTitle: 'Warehouse Lead',
  },
  {
    id: 'usr_elena',
    displayName: 'Elena Vance',
    userName: 'elena.vance',
    firstName: 'Elena',
    lastName: 'Vance',
    email: 'elena.vance@buzmag.io',
    imageUrl: null,
    isActive: true,
    initials: 'EV',
    jobTitle: 'ERP Architect',
  },
];

export function filterMockUsers(search?: string): ResolvedUser[] {
  const q = search?.trim().toLowerCase() ?? '';
  if (!q) return MOCK_IDENTITY_USERS;
  return MOCK_IDENTITY_USERS.filter(
    (u) =>
      u.displayName.toLowerCase().includes(q) ||
      (u.email?.toLowerCase().includes(q) ?? false) ||
      (u.userName?.toLowerCase().includes(q) ?? false) ||
      (u.jobTitle?.toLowerCase().includes(q) ?? false),
  );
}
