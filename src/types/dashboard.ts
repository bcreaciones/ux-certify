export type CertStatus = 'draft' | 'in_review' | 'awaiting_recert' | 'certified' | 'shared';

export type ActivityType =
  | 'fix_added'
  | 'fix_verified'
  | 'fix_confirmed'
  | 'cert_created'
  | 'cert_certified'
  | 'cert_sent_dev'
  | 'cert_sent_design'
  | 'user_invited';

export interface KpiData {
  label: string;
  value: string | number;
  sub: string;
  trend?: 'up' | 'down' | 'flat';
  trendGood?: boolean;
}

export interface RecentCert {
  id: string;
  title: string;
  project: string;
  screens: number;
  fixes: number;
  status: CertStatus;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  actorName: string;
  actorInitials: string;
  action: string;
  type: ActivityType;
  timestamp: string;
}

export interface AttentionItem {
  id: string;
  title: string;
  meta: string;
  severity: 'warning' | 'error';
  href: string;
}
