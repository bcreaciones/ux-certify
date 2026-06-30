export type CertStatus = 'draft' | 'in_review' | 'awaiting_recert' | 'certified' | 'shared';
export type FixSeverity = 'low' | 'medium' | 'high';
export type FixStatus = 'pending' | 'verified' | 'new' | 'rejected' | 'confirmed';

export interface Certification {
  id: string;
  flow_id: string;
  project_id: string;
  organization_id: string;
  version: string;
  status: CertStatus;
  reviewer_id: string | null;
  created_by: string | null;
  certified_at: string | null;
  created_at: string;
  updated_at: string;
  // joined
  flow_name?: string;
}

export interface CertScreen {
  id: string;
  certification_id: string;
  name: string;
  image_url: string | null;
  image_path: string | null;
  order: number;
  uploaded_by: string | null;
  uploaded_at: string;
}

export interface Fix {
  id: string;
  certification_id: string;
  cert_screen_id: string | null;
  pin_number: number;
  x: number | null;
  y: number | null;
  title: string;
  description: string | null;
  severity: FixSeverity;
  status: FixStatus;
  author_id: string | null;
  created_at: string;
  verified_by: string | null;
  verified_at: string | null;
  // joined
  author_name?: string;
}

export const CERT_STATUS_LABEL: Record<CertStatus, string> = {
  draft: 'En curso',
  in_review: 'En revisión',
  awaiting_recert: 'Esperando correcciones',
  certified: 'Certificado',
  shared: 'Compartido',
};

export const CERT_STATUS_COLOR: Record<CertStatus, { bg: string; text: string }> = {
  draft: { bg: 'var(--neutral-bg)', text: 'var(--neutral)' },
  in_review: { bg: 'var(--warning-bg)', text: 'var(--warning)' },
  awaiting_recert: { bg: 'var(--info-bg)', text: 'var(--info-text)' },
  certified: { bg: 'var(--success-bg)', text: 'var(--success)' },
  shared: { bg: 'var(--info-bg)', text: 'var(--info-text)' },
};

export const SEVERITY_COLOR: Record<FixSeverity, string> = {
  low: 'var(--success)',
  medium: 'var(--warning)',
  high: 'var(--error)',
};

export const SEVERITY_LABEL: Record<FixSeverity, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

export const FIX_STATUS_LABEL: Record<FixStatus, string> = {
  pending: 'Pendiente',
  verified: 'Corregido por Dev',
  new: 'Nuevo',
  rejected: 'Rechazado por Diseño',
  confirmed: 'Confirmado por Diseño',
};

export const FIX_STATUS_COLOR: Record<FixStatus, { bg: string; text: string }> = {
  pending: { bg: 'var(--warning-bg)', text: 'var(--warning)' },
  verified: { bg: 'var(--accent-subtle)', text: 'var(--accent-text)' },
  new: { bg: 'var(--accent-subtle)', text: 'var(--accent-text)' },
  rejected: { bg: 'var(--error-bg)', text: 'var(--error)' },
  confirmed: { bg: 'var(--success-bg)', text: 'var(--success)' },
};

export const FIX_PIN_COLOR: Record<FixStatus, string> = {
  pending: 'var(--warning)',
  verified: 'var(--success)',
  new: 'var(--accent)',
  rejected: 'var(--error)',
  confirmed: 'var(--success)',
};
