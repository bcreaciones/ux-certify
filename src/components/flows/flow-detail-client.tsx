'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, ShieldCheck, Plus, Bell, MoreVertical, Trash2 } from 'lucide-react';
import { NewCertModal } from '@/components/certifications/new-cert-modal';
import { useToastStore } from '@/stores/toast';
import type { Flow } from '@/types/flows';
import type { Certification } from '@/types/certifications';

interface FlowDetailClientProps {
  flow: Flow;
  initialCertifications?: Certification[];
  projectName: string;
  projectBasePath?: string;
  flowBasePath?: string;
  recertCertIds?: string[];
}

function CertRowMenu({ certId, onDelete }: { certId: string; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  return (
    <div ref={ref} className="relative flex-shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-7 h-7 flex items-center justify-center rounded-[5px] transition-colors hover:bg-[var(--bg-inset)]"
        style={{ color: 'var(--text-tertiary)' }}
      >
        <MoreVertical size={14} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-8 z-20 w-44 rounded-[8px] py-1 shadow-lg"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
        >
          <button
            onClick={() => { setOpen(false); onDelete(); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--error-bg)]"
            style={{ color: 'var(--error)' }}
          >
            <Trash2 size={13} /> Eliminar versión
          </button>
        </div>
      )}
    </div>
  );
}

export function FlowDetailClient({ flow: initialFlow, initialCertifications = [], projectName, projectBasePath, flowBasePath, recertCertIds = [] }: FlowDetailClientProps) {
  const certListBasePath = flowBasePath ?? `/certifications/projects/${initialFlow.project_id}/flows/${initialFlow.id}`;
  const projPath = projectBasePath ?? `/certifications/projects/${initialFlow.project_id}`;
  const { addToast } = useToastStore();
  const router = useRouter();

  const [flow, setFlow] = useState(initialFlow);
  const sortCerts = (list: Certification[]) => {
    const weight = (s: string) => (s === 'certified' || s === 'shared') ? 1 : 0;
    return [...list].sort((a, b) => {
      const wDiff = weight(a.status) - weight(b.status);
      if (wDiff !== 0) return wDiff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  };

  const [certifications, setCertifications] = useState<Certification[]>(sortCerts(initialCertifications));
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameName, setRenameName] = useState(flow.name);
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renameOpen) renameInputRef.current?.select();
  }, [renameOpen]);

  const handleRenameFlow = async () => {
    setRenameOpen(false);
    if (!renameName.trim() || renameName === flow.name) return;
    const res = await fetch(`/api/flows/${flow.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: renameName.trim() }),
    });
    const json = await res.json();
    if (!res.ok) { addToast('No se pudo renombrar', 'error'); return; }
    setFlow(json.flow);
  };

  const handleDeleteCert = async (certId: string) => {
    if (!confirm('¿Eliminar esta versión de certificación? Esta acción no se puede deshacer.')) return;
    const res = await fetch(`/api/certifications/${certId}`, { method: 'DELETE' });
    if (!res.ok) { addToast('No se pudo eliminar la versión', 'error'); return; }
    setCertifications((prev) => prev.filter((c) => c.id !== certId));
    addToast('Versión eliminada', 'success');
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 mb-5 flex-wrap">
        <a href="/certifications" className="text-[13px] hover:text-[var(--accent-text)] transition-colors" style={{ color: 'var(--text-secondary)' }}>
          Certificaciones
        </a>
        <ChevronRight size={13} style={{ color: 'var(--text-tertiary)' }} />
        <a href={projPath} className="text-[13px] hover:text-[var(--accent-text)] transition-colors" style={{ color: 'var(--text-secondary)' }}>
          {projectName}
        </a>
        <ChevronRight size={13} style={{ color: 'var(--text-tertiary)' }} />
        <span className="text-[13px]" style={{ color: 'var(--text-primary)' }}>{flow.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <button
            className="text-[24px] font-bold leading-tight text-left hover:underline decoration-dashed"
            style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
            onClick={() => { setRenameName(flow.name); setRenameOpen(true); }}
            title="Clic para renombrar"
          >
            {flow.name}
          </button>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
            {certifications.length} {certifications.length === 1 ? 'versión' : 'versiones'} de certificación
            {flow.open_fixes > 0 && (
              <span style={{ color: 'var(--warning)' }}> · {flow.open_fixes} fixes abiertos</span>
            )}
          </p>
        </div>
        <button
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-[14px] font-medium flex-shrink-0"
          style={{ background: 'var(--accent)', color: '#fff' }}
          onClick={() => setCertModalOpen(true)}
        >
          <ShieldCheck size={15} />
          Nueva certificación
        </button>
      </div>

      {/* Certifications */}
      {certifications.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-4 rounded-[12px] py-20 text-center"
          style={{ border: '2px dashed var(--border)' }}
        >
          <div
            className="w-16 h-16 rounded-[12px] flex items-center justify-center"
            style={{ background: 'var(--accent-subtle)' }}
          >
            <ShieldCheck size={28} style={{ color: 'var(--accent-text)' }} />
          </div>
          <div>
            <p className="text-[17px] font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Sin certificaciones aún
            </p>
            <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              Inicia una certificación para revisar y anotar las pantallas de este flujo.
            </p>
          </div>
          <button
            onClick={() => setCertModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-[6px] text-[14px] font-medium"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            <Plus size={15} /> Iniciar primera certificación
          </button>
        </div>
      ) : (
        <div
          className="rounded-[10px]"
          style={{ border: '1px solid var(--border)', overflow: 'visible' }}
        >
          {/* Table header */}
          <div
            className="grid grid-cols-[1fr_auto_auto_auto] gap-3 sm:gap-4 px-4 sm:px-5 py-2.5"
            style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)', borderRadius: '10px 10px 0 0' }}
          >
            {['Versiones de Certificaciones', 'Estado', '', ''].map((h, i) => (
              <span key={i} className="mono-label" style={{ color: 'var(--text-tertiary)' }}>{h}</span>
            ))}
          </div>

          {/* Rows */}
          {certifications.map((cert, i) => {
            const hasRecert = recertCertIds.includes(cert.id);
            return (
              <div
                key={cert.id}
                className="grid grid-cols-[1fr_auto_auto_auto] gap-3 sm:gap-4 items-center px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                style={{ borderBottom: i < certifications.length - 1 ? '1px solid var(--border)' : 'none' }}
                onClick={() => router.push(`${certListBasePath}/certifications/${cert.id}`)}
              >
                {/* Date */}
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <div className="w-8 h-8 rounded-[6px] flex items-center justify-center flex-shrink-0" style={{ background: 'var(--accent-subtle)' }}>
                    <ShieldCheck size={15} style={{ color: 'var(--accent-text)' }} />
                  </div>
                  <p className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {new Date(cert.created_at).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  {(hasRecert || cert.status === 'awaiting_recert') && (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] flex-shrink-0"
                      style={{ background: 'var(--warning-bg, #fff7ed)', color: 'var(--warning, #f59e0b)' }}
                    >
                      <Bell size={10} /> Lista para Recertificar
                    </span>
                  )}
                </div>

                {/* Status: Abierta / Cerrada */}
                {cert.status === 'certified' || cert.status === 'shared' ? (
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px]"
                    style={{ background: 'var(--success-bg)', color: 'var(--success)' }}
                  >
                    CERRADA
                  </span>
                ) : (
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px]"
                    style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
                  >
                    ABIERTA
                  </span>
                )}

                {/* Arrow */}
                <ChevronRight size={15} style={{ color: 'var(--text-tertiary)' }} />

                {/* Delete menu */}
                <CertRowMenu certId={cert.id} onDelete={() => handleDeleteCert(cert.id)} />
              </div>
            );
          })}
        </div>
      )}

      {/* Rename flow modal */}
      {renameOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.35)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setRenameOpen(false); }}
        >
          <div
            className="w-full max-w-xs rounded-[12px] p-5 shadow-xl"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
          >
            <p className="text-[15px] font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Renombrar flujo</p>
            <input
              ref={renameInputRef}
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleRenameFlow(); if (e.key === 'Escape') setRenameOpen(false); }}
              className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none mb-3"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
            <div className="flex gap-2">
              <button
                onClick={() => setRenameOpen(false)}
                className="flex-1 py-2 rounded-[6px] text-[13px] font-medium hover:bg-[var(--bg-subtle)]"
                style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleRenameFlow}
                className="flex-1 py-2 rounded-[6px] text-[13px] font-medium"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New cert modal */}
      <NewCertModal
        open={certModalOpen}
        flowId={flow.id}
        flowName={flow.name}
        onClose={() => setCertModalOpen(false)}
        onCreated={(certId) => router.push(`${certListBasePath}/certifications/${certId}`)}
      />
    </div>
  );
}
