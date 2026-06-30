export interface Notification {
  id: string;
  organization_id: string;
  type: 'recert_request';
  from_user_id: string | null;
  to_user_id: string | null;
  certification_id: string | null;
  flow_id: string | null;
  project_id: string | null;
  message: string | null;
  read: boolean;
  created_at: string;
  // joined
  from_user_name?: string;
  flow_name?: string;
  project_name?: string;
}
