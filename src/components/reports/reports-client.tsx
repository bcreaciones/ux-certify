'use client';

import { useState, useMemo } from 'react';
import { Download, ShieldCheck, Bug, FolderOpen, BarChart2 } from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ReportCert {
  cert_id: string;
  cert_created_at: string;
  cert_status: string;
  project_id: string;
  project_name: string;
  flow_id: string;
  flow_name: string;
  total_fixes: number;
  pending_fixes: number;
  verified_fixes: number;
  confirmed_fixes: number;
  rejected_fixes: number;
}

export interface ReportFix {
  fix_id: string;
  fix_title: string;
  fix_description: string | null;
  fix_severity: string;
  fix_status: string;
  fix_created_at: string;
  project_name: string;
  flow_name: string;
  screen_name: string | null;
}

type Tab = 'projects' | 'certs' | 'fixes';
type Range = '30d' | '90d' | '12m' | 'all';

const RANGE_LABEL: Record<Range, string> = {
  '30d': 'Últimos 30 días',
  '90d': 'Últimos 90 días',
  '12m': 'Últimos 12 meses',
  'all': 'Todo el tiempo',
};

const CERT_STATUS_LABEL: Record<string, string> = {
  draft: 'En curso',
  in_review: 'En revisión',
  awaiting_recert: 'Esperando correcciones',
  certified: 'Certificado',
  shared: 'Compartido',
};

const FIX_STATUS_LABEL: Record<string, string> = {
  pending: 'Pendiente',
  new: 'Nuevo',
  verified: 'Corregido por Dev',
  confirmed: 'Confirmado por Diseño',
  rejected: 'Rechazado',
  open: 'Pendiente',
  resolved: 'Resuelto',
};

const SEVERITY_LABEL: Record<string, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

// ─── CSV helpers ─────────────────────────────────────────────────────────────

function escapeCsv(val: unknown): string {
  const s = val == null ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  return '﻿' + lines.join('\r\n'); // BOM for Excel UTF-8
}

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
}

function cutoffDate(range: Range): Date | null {
  const now = new Date();
  if (range === '30d') return new Date(now.getTime() - 30 * 86400000);
  if (range === '90d') return new Date(now.getTime() - 90 * 86400000);
  if (range === '12m') return new Date(now.getTime() - 365 * 86400000);
  return null;
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function KpiCard({ icon: Icon, label, value, sub }: {
  icon: React.ElementType; label: string; value: number | string; sub?: string;
}) {
  return (
    <div
      className="rounded-[10px] px-5 py-4 flex flex-col gap-1"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center gap-2">
        <Icon size={14} style={{ color: 'var(--accent-text)' }} />
        <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      </div>
      <p className="text-[26px] font-bold leading-none" style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
        {value}
      </p>
      {sub && <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>{sub}</p>}
    </div>
  );
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th
      className="px-4 py-2.5 text-left"
      style={{ color: 'var(--text-tertiary)', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap', textAlign: right ? 'right' : 'left' }}
    >
      {children}
    </th>
  );
}

function Td({ children, right, muted }: { children: React.ReactNode; right?: boolean; muted?: boolean }) {
  return (
    <td
      className="px-4 py-3"
      style={{ color: muted ? 'var(--text-secondary)' : 'var(--text-primary)', fontSize: 13, textAlign: right ? 'right' : 'left' }}
    >
      {children}
    </td>
  );
}

function StatusBadge({ label, status }: { label: string; status: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    certified:        { bg: 'var(--success-bg)',    text: 'var(--success)' },
    shared:           { bg: 'var(--success-bg)',    text: 'var(--success)' },
    in_review:        { bg: 'var(--warning-bg)',    text: 'var(--warning)' },
    awaiting_recert:  { bg: 'var(--info-bg)',       text: 'var(--info-text)' },
    draft:            { bg: 'var(--neutral-bg)',    text: 'var(--neutral)' },
    confirmed:        { bg: 'var(--success-bg)',    text: 'var(--success)' },
    verified:         { bg: 'var(--accent-subtle)', text: 'var(--accent-text)' },
    pending:          { bg: 'var(--warning-bg)',    text: 'var(--warning)' },
    open:             { bg: 'var(--warning-bg)',    text: 'var(--warning)' },
    rejected:         { bg: 'var(--error-bg)',      text: 'var(--error)' },
    high:             { bg: 'var(--error-bg)',      text: 'var(--error)' },
    medium:           { bg: 'var(--warning-bg)',    text: 'var(--warning)' },
    low:              { bg: 'var(--success-bg)',    text: 'var(--success)' },
  };
  const { bg, text } = colors[status] ?? { bg: 'var(--neutral-bg)', text: 'var(--neutral)' };
  return (
    <span
      className="inline-flex px-2 py-0.5 rounded-[4px] text-[11px] font-semibold whitespace-nowrap"
      style={{ background: bg, color: text }}
    >
      {label}
    </span>
  );
}

// ─── Projects tab ────────────────────────────────────────────────────────────

function ProjectsReport({ certs }: { certs: ReportCert[] }) {
  const projectMap = useMemo(() => {
    const m = new Map<string, {
      project_name: string;
      total_certs: number;
      open_certs: number;
      certified_certs: number;
      total_fixes: number;
      pending_fixes: number;
      last_cert: string;
    }>();
    for (const c of certs) {
      const existing = m.get(c.project_id);
      const isOpen = !['certified', 'shared'].includes(c.cert_status);
      if (!existing) {
        m.set(c.project_id, {
          project_name: c.project_name,
          total_certs: 1,
          open_certs: isOpen ? 1 : 0,
          certified_certs: ['certified', 'shared'].includes(c.cert_status) ? 1 : 0,
          total_fixes: c.total_fixes,
          pending_fixes: c.pending_fixes + c.rejected_fixes,
          last_cert: c.cert_created_at,
        });
      } else {
        existing.total_certs++;
        if (isOpen) existing.open_certs++;
        if (['certified', 'shared'].includes(c.cert_status)) existing.certified_certs++;
        existing.total_fixes += c.total_fixes;
        existing.pending_fixes += c.pending_fixes + c.rejected_fixes;
        if (c.cert_created_at > existing.last_cert) existing.last_cert = c.cert_created_at;
      }
    }
    return Array.from(m.values()).sort((a, b) => b.last_cert.localeCompare(a.last_cert));
  }, [certs]);

  const exportCsv = () => {
    const headers = ['Proyecto', 'Total certs', 'Abiertas', 'Cerradas', 'Total fixes', 'Fixes pendientes', 'Última cert'];
    const rows = projectMap.map((p) => [
      p.project_name, p.total_certs, p.open_certs, p.certified_certs,
      p.total_fixes, p.pending_fixes, fmtDate(p.last_cert),
    ]);
    downloadCsv(buildCsv(headers, rows), `reporte_proyectos_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  if (projectMap.length === 0) return <EmptyState />;

  return (
    <>
      <ExportBar onExport={exportCsv} count={projectMap.length} noun="proyectos" />
      <TableWrap>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <Th>Proyecto</Th>
            <Th right>Certificaciones</Th>
            <Th right>Abiertas</Th>
            <Th right>Cerradas</Th>
            <Th right>Fixes totales</Th>
            <Th right>Pendientes</Th>
            <Th>Última cert</Th>
          </tr>
        </thead>
        <tbody>
          {projectMap.map((p, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
              <Td><span className="font-medium">{p.project_name}</span></Td>
              <Td right>{p.total_certs}</Td>
              <Td right muted={p.open_certs === 0}>{p.open_certs}</Td>
              <Td right muted={p.certified_certs === 0}>{p.certified_certs}</Td>
              <Td right>{p.total_fixes}</Td>
              <Td right>
                {p.pending_fixes > 0
                  ? <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{p.pending_fixes}</span>
                  : <span style={{ color: 'var(--success)' }}>0</span>}
              </Td>
              <Td muted>{fmtDate(p.last_cert)}</Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </>
  );
}

// ─── Certifications tab ──────────────────────────────────────────────────────

function CertsReport({ certs }: { certs: ReportCert[] }) {
  const exportCsv = () => {
    const headers = ['Proyecto', 'Flujo', 'Estado', 'Fecha', 'Total fixes', 'Pendientes', 'Corregidos', 'Confirmados'];
    const rows = certs.map((c) => [
      c.project_name, c.flow_name, CERT_STATUS_LABEL[c.cert_status] ?? c.cert_status,
      fmtDate(c.cert_created_at), c.total_fixes, c.pending_fixes + c.rejected_fixes,
      c.verified_fixes, c.confirmed_fixes,
    ]);
    downloadCsv(buildCsv(headers, rows), `reporte_certificaciones_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  if (certs.length === 0) return <EmptyState />;

  return (
    <>
      <ExportBar onExport={exportCsv} count={certs.length} noun="certificaciones" />
      <TableWrap>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <Th>Proyecto</Th>
            <Th>Flujo</Th>
            <Th>Estado</Th>
            <Th>Fecha</Th>
            <Th right>Fixes</Th>
            <Th right>Pendientes</Th>
            <Th right>Corregidos</Th>
            <Th right>Confirmados</Th>
          </tr>
        </thead>
        <tbody>
          {certs.map((c) => (
            <tr key={c.cert_id} style={{ borderBottom: '1px solid var(--border)' }}>
              <Td><span className="font-medium">{c.project_name}</span></Td>
              <Td muted>{c.flow_name}</Td>
              <Td><StatusBadge label={CERT_STATUS_LABEL[c.cert_status] ?? c.cert_status} status={c.cert_status} /></Td>
              <Td muted>{fmtDate(c.cert_created_at)}</Td>
              <Td right>{c.total_fixes}</Td>
              <Td right>
                {c.pending_fixes + c.rejected_fixes > 0
                  ? <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{c.pending_fixes + c.rejected_fixes}</span>
                  : <span style={{ color: 'var(--text-tertiary)' }}>0</span>}
              </Td>
              <Td right muted>{c.verified_fixes}</Td>
              <Td right>
                {c.confirmed_fixes > 0
                  ? <span style={{ color: 'var(--success)', fontWeight: 600 }}>{c.confirmed_fixes}</span>
                  : <span style={{ color: 'var(--text-tertiary)' }}>0</span>}
              </Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </>
  );
}

// ─── Fixes tab ───────────────────────────────────────────────────────────────

function FixesReport({ fixes }: { fixes: ReportFix[] }) {
  const exportCsv = () => {
    const headers = ['Proyecto', 'Flujo', 'Pantalla', 'Título', 'Descripción', 'Severidad', 'Estado', 'Fecha'];
    const rows = fixes.map((f) => [
      f.project_name, f.flow_name, f.screen_name ?? '',
      f.fix_title, f.fix_description ?? '',
      SEVERITY_LABEL[f.fix_severity] ?? f.fix_severity,
      FIX_STATUS_LABEL[f.fix_status] ?? f.fix_status,
      fmtDate(f.fix_created_at),
    ]);
    downloadCsv(buildCsv(headers, rows), `reporte_fixes_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  if (fixes.length === 0) return <EmptyState />;

  return (
    <>
      <ExportBar onExport={exportCsv} count={fixes.length} noun="fixes" />
      <TableWrap>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <Th>Proyecto</Th>
            <Th>Flujo</Th>
            <Th>Pantalla</Th>
            <Th>Título</Th>
            <Th>Severidad</Th>
            <Th>Estado</Th>
            <Th>Fecha</Th>
          </tr>
        </thead>
        <tbody>
          {fixes.map((f) => (
            <tr key={f.fix_id} style={{ borderBottom: '1px solid var(--border)' }}>
              <Td><span className="font-medium">{f.project_name}</span></Td>
              <Td muted>{f.flow_name}</Td>
              <Td muted>{f.screen_name ?? '—'}</Td>
              <Td>
                <span className="line-clamp-1" title={f.fix_title}>{f.fix_title}</span>
              </Td>
              <Td><StatusBadge label={SEVERITY_LABEL[f.fix_severity] ?? f.fix_severity} status={f.fix_severity} /></Td>
              <Td><StatusBadge label={FIX_STATUS_LABEL[f.fix_status] ?? f.fix_status} status={f.fix_status} /></Td>
              <Td muted>{fmtDate(f.fix_created_at)}</Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </>
  );
}

// ─── Shared layout pieces ────────────────────────────────────────────────────

function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[10px]" style={{ border: '1px solid var(--border)' }}>
      <table className="w-full" style={{ background: 'var(--bg-surface)', borderCollapse: 'collapse' }}>
        {children}
      </table>
    </div>
  );
}

function ExportBar({ onExport, count, noun }: { onExport: () => void; count: number; noun: string }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <span className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
        {count} {noun}
      </span>
      <button
        onClick={onExport}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors hover:opacity-80"
        style={{ background: 'var(--accent)', color: '#fff' }}
      >
        <Download size={13} /> Exportar CSV
      </button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <BarChart2 size={32} style={{ color: 'var(--text-tertiary)' }} />
      <p className="text-[15px] font-medium" style={{ color: 'var(--text-secondary)' }}>
        Sin datos en este período
      </p>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

interface ReportsClientProps {
  initialCerts: ReportCert[];
  initialFixes: ReportFix[];
}

export function ReportsClient({ initialCerts, initialFixes }: ReportsClientProps) {
  const [tab, setTab] = useState<Tab>('projects');
  const [range, setRange] = useState<Range>('all');

  const filteredCerts = useMemo(() => {
    const cutoff = cutoffDate(range);
    if (!cutoff) return initialCerts;
    return initialCerts.filter((c) => new Date(c.cert_created_at) >= cutoff);
  }, [initialCerts, range]);

  const filteredFixes = useMemo(() => {
    const cutoff = cutoffDate(range);
    if (!cutoff) return initialFixes;
    return initialFixes.filter((f) => new Date(f.fix_created_at) >= cutoff);
  }, [initialFixes, range]);

  // Global KPIs (from filtered certs + fixes)
  const totalProjects = useMemo(() => new Set(filteredCerts.map((c) => c.project_id)).size, [filteredCerts]);
  const totalCerts = filteredCerts.length;
  const certifiedCount = filteredCerts.filter((c) => ['certified', 'shared'].includes(c.cert_status)).length;
  const pendingFixes = filteredFixes.filter((f) => ['pending', 'open', 'new', 'rejected'].includes(f.fix_status)).length;

  const TABS = [
    { id: 'projects' as Tab, label: 'Por proyecto', icon: FolderOpen },
    { id: 'certs'    as Tab, label: 'Por certificación', icon: ShieldCheck },
    { id: 'fixes'    as Tab, label: 'Por fix', icon: Bug },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <p className="mono-label mb-0.5" style={{ color: 'var(--accent-text)' }}>Reportes</p>
          <h1 className="text-[24px] sm:text-[28px] font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            Reportes exportables
          </h1>
        </div>

        {/* Date range selector */}
        <div
          className="flex items-center rounded-[8px] p-0.5 flex-shrink-0"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
        >
          {(Object.keys(RANGE_LABEL) as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="px-3 py-1.5 rounded-[6px] text-[12px] font-medium transition-colors"
              style={range === r
                ? { background: 'var(--bg-surface)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-sm)' }
                : { color: 'var(--text-secondary)' }}
            >
              {r === 'all' ? 'Todo' : RANGE_LABEL[r].replace('Últimos ', '').replace(' meses', 'm')}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <KpiCard icon={FolderOpen}  label="Proyectos"      value={totalProjects} />
        <KpiCard icon={ShieldCheck} label="Certificaciones" value={totalCerts}
          sub={`${certifiedCount} cerradas`} />
        <KpiCard icon={Bug}         label="Fixes totales"   value={filteredFixes.length}
          sub={`${pendingFixes} pendientes`} />
        <KpiCard icon={BarChart2}   label="Tasa de cierre"
          value={totalCerts === 0 ? '—' : Math.round((certifiedCount / totalCerts) * 100) + '%'}
          sub="certs cerradas" />
      </div>

      {/* Tabs */}
      <div
        className="flex items-center gap-1 mb-5 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium transition-colors -mb-px border-b-2"
            style={tab === id
              ? { color: 'var(--accent-text)', borderColor: 'var(--accent)' }
              : { color: 'var(--text-secondary)', borderColor: 'transparent' }}
          >
            <Icon size={13} />
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{label.split(' ')[1]}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'projects' && <ProjectsReport certs={filteredCerts} />}
      {tab === 'certs'    && <CertsReport    certs={filteredCerts} />}
      {tab === 'fixes'    && <FixesReport    fixes={filteredFixes} />}
    </div>
  );
}
