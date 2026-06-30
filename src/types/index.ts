export type Role = 'owner' | 'reviewer' | 'viewer';

export type UserStatus = 'active' | 'invited' | 'deactivated';

export type OrgPlan = 'starter' | 'pro' | 'enterprise';

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  organizationId: string;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  ownerId: string;
  plan: OrgPlan;
  createdAt: string;
}

export interface AuthUser {
  profile: Profile;
  organization: Organization;
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner',
  reviewer: 'Reviewer',
  viewer: 'Colaborador',
};
