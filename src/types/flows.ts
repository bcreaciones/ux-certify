export interface Flow {
  id: string;
  project_id: string;
  organization_id: string;
  name: string;
  open_fixes: number;
  created_at: string;
  updated_at: string;
  // joined
  screen_count?: number;
}

export interface Screen {
  id: string;
  flow_id: string;
  name: string;
  image_url: string | null;
  image_path: string | null;
  order: number;
  open_fixes: number;
  uploaded_by: string | null;
  uploaded_at: string;
}

export type ScreenUploadState = 'uploading' | 'error' | 'done';

export interface OptimisticScreen {
  tempId: string;
  previewUrl: string;
  state: ScreenUploadState;
  name: string;
}
