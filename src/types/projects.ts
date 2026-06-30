export type ProjectStatus = 'active' | 'archived';

export interface Project {
  id: string;
  organization_id: string;
  owner_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  flow_count: number;
  cert_count: number;
  open_fixes: number;
  last_certified_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ProjectFilter = 'all' | 'active' | 'archived';
export type ProjectSort = 'updated' | 'name' | 'fixes' | 'certified';
export type ProjectView = 'grid' | 'list';
