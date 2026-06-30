import {
  LayoutDashboard,
  BadgeCheck,
  Users,
  BarChart3,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  ownerOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',       href: '/dashboard',        icon: LayoutDashboard },
  { label: 'Certificaciones', href: '/certifications',   icon: BadgeCheck },
  { label: 'Reportes',        href: '/reports',          icon: BarChart3 },
  { label: 'Equipo',          href: '/team',             icon: Users, ownerOnly: true },
  { label: 'Configuración',   href: '/settings',         icon: Settings },
];
