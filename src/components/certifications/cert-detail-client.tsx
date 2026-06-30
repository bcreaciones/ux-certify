'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft, Plus, ShieldCheck, SendHorizontal,
  Search, Lock, X, Loader2, Clock, RotateCcw,
} from 'lucide-react';
import { FixListItem } from './fix-list-item';
import { FixDetailModal } from './fix-detail-modal';
import { FixCreateModal } from './fix-create-modal';
import { useToastStore } from '@/stores/toast';
import type { Certification, CertScreen, Fix } from '@/types/certifications';

type FixFilter = 'all' | 'pending' | 'verified' | 'new' | 'rejected' | 'confirmed' | 'with_image' | 'no_image';

interface CertDetailClientProps {
  certification: Certification;
  initialScreens: CertScreen[];
  initialFixes: Fix[];
  flowName: string;
  projectId: string;
  projectName: string;
  flowBasePath?: string;
  isOwner?: boolean;
  /** Header height in px — 64 for main app, 56 for review portal */
  headerHeight?: number;
}

export function CertDetailClient({
  certification: initialCert,
  initialScreens,
  initialFixes,
  flowName,
  projectId,
  flowBasePath,
  isOwner = true,
  headerHeight = 64,
}: CertDetailClientProps) {
  const backPath = flowBasePath ?? `/certifications/projects/${projectId}/flows/${initialCert.flow_id}`;
  const router = useRouter();
  const { addToast } = useToastStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cert, setCert] = useState(initialCert);
  const [screens, setScreens] = useState<CertScreen[]>(initialScreens);
  const [fixes, setFixes] = useState<Fix[]>(initialFixes);
  const [selectedFixId, setSelectedFixId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [fixFilter, setFixFilter] = useState<FixFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sendingQA, setSendingQA] = useState(false);
  // Local pending fix status changes — flushed to DB only on send/certify
  const [pendingChanges, setPendingChanges] = useState<Map<string, string>>(new Map());

  const isCertified = cert.status === 'certified';

  const norm = (s: string) => s === 'open' ? 'pending' : s === 'resolved' ? 'verified' : s;

  const pendingCount = fixes.filter((f) => norm(f.status) === 'pending').length;
  const verifiedCount = fixes.filter((f) => norm(f.status) === 'verified').length;
  const newCount = fixes.filter((f) => norm(f.status) === 'new').length;
  const rejectedCount = fixes.filter((f) => norm(f.status) === 'rejected').length;
  const confirmedCount = fixes.filter((f) => norm(f.status) === 'confirmed').length;
  const totalCount = fixes.length;


  const selectedFix = fixes.find((f) => f.id === selectedFixId) ?? null;

  // Mark recert notifications as read when owner opens cert
  useEffect(() => {
    if (!isOwner) return;
    fetch(`/api/certifications/${initialCert.id}/clear-recert`, { method: 'POST' }).catch(() => {});
  }, [initialCert.id, isOwner]);

  // Pending/unresolved fixes first, then corrected, then confirmed last
  const statusOrder: Record<string, number> = { pending: 0, new: 0, rejected: 0, verified: 1, confirmed: 2 };
  const sortedFixes = [...fixes].sort((a, b) => {
    const diff = (statusOrder[norm(a.status)] ?? 0) - (statusOrder[norm(b.status)] ?? 0);
    if (diff !== 0) return diff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Filtered fix list
  const filteredFixes = sortedFixes.filter((f) => {
    const status = norm(f.status);
    const hasImg = !!(f as any).reference_image_url;

    let matchesFilter = true;
    if (fixFilter === 'pending') matchesFilter = status === 'pending';
    else if (fixFilter === 'verified') matchesFilter = status === 'verified';
    else if (fixFilter === 'new') matchesFilter = status === 'new';
    else if (fixFilter === 'rejected') matchesFilter = status === 'rejected';
    else if (fixFilter === 'confirmed') matchesFilter = status === 'confirmed';
    else if (fixFilter === 'with_image') matchesFilter = hasImg;
    else if (fixFilter === 'no_image') matchesFilter = !hasImg;

    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesFilter;

    const screen = screens.find((s) => s.id === f.cert_screen_id);
    const matchesSearch =
      f.title.toLowerCase().includes(q) ||
      (f.description ?? '').toLowerCase().includes(q) ||
      (screen?.name ?? '').toLowerCase().includes(q) ||
      (status === 'pending' && 'pendiente'.includes(q)) ||
      (status === 'verified' && 'corregido'.includes(q)) ||
      (status === 'new' && 'nuevo'.includes(q)) ||
      (status === 'rejected' && 'rechazado'.includes(q)) ||
      (status === 'confirmed' && 'confirmado'.includes(q));

    return matchesFilter && matchesSearch;
  });

  // ─── Cert status actions ─────────────────────────────────────────
  const patchCert = async (status: string) => {
    const res = await fetch(`/api/certifications/${cert.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) { addToast('No se pudo actualizar el estado', 'error'); return null; }
    setCert(json.certification);
    return json.certification;
  };

  const handleSendQAtoDev = async () => {
    await flushPendingChanges();
    const updated = await patchCert('in_review');
    if (updated) {
      // Notify collaborators in real time that a QA is waiting for them
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          certificationId: cert.id,
          flowId: cert.flow_id,
          projectId: (cert as any).project_id ?? projectId,
          target: 'devs',
        }),
      }).catch(() => {});
    }
    addToast('QA enviado a Desarrollo', 'success');
  };

  const handleSendQAtoDesign = async () => {
    setSendingQA(true);
    await flushPendingChanges();
    const updated = await patchCert('awaiting_recert');
    if (updated) {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          certificationId: cert.id,
          flowId: cert.flow_id,
          projectId: (cert as any).project_id,
          message: null,
        }),
      });
      addToast('QA enviado a Diseño para recertificar', 'success');
    }
    setSendingQA(false);
  };

  const handleCertify = async () => {
    await flushPendingChanges();
    await patchCert('certified');
    addToast('¡Flujo certificado y cerrado!', 'success');
  };

  const handleReopenCert = async () => {
    await patchCert('draft');
    addToast('Certificación reabierta', 'success');
  };

  // ─── Fix actions ─────────────────────────────────────────────────
  const handleCreateFix = async (data: {
    title: string; description: string; certScreenId: string | null;
    referenceImageUrl: string | null; refPinX: number | null; refPinY: number | null;
  }) => {
    const res = await fetch('/api/fixes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        certificationId: cert.id,
        certScreenId: data.certScreenId,
        x: null, y: null,
        title: data.title,
        description: data.description,
        severity: 'medium',
        referenceImageUrl: data.referenceImageUrl,
        refPinX: data.refPinX,
        refPinY: data.refPinY,
      }),
    });
    const json = await res.json();
    if (!res.ok) { addToast(json.error ?? 'No se pudo crear el fix', 'error'); return; }
    setFixes((prev) => [...prev, json.fix]);
    setCreateModalOpen(false);
    addToast('Fix creado', 'success');
  };

  // Flush all pending fix changes to DB before sending cert
  const flushPendingChanges = async () => {
    if (pendingChanges.size === 0) return;
    await Promise.all(
      Array.from(pendingChanges.entries()).map(([fixId, status]) =>
        fetch(`/api/fixes/${fixId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        })
      )
    );
    setPendingChanges(new Map());
  };

  // Local only — no API call until send button
  const handleConfirmFix = async (fix: Fix) => {
    const newStatus = isOwner ? 'confirmed' : 'verified';
    setFixes((prev) => prev.map((f) => f.id === fix.id ? { ...f, status: newStatus } : f));
    setPendingChanges((prev) => new Map(prev).set(fix.id, newStatus));
  };

  const handleRejectFix = async (fix: Fix) => {
    setFixes((prev) => prev.map((f) => f.id === fix.id ? { ...f, status: 'rejected' } : f));
    setPendingChanges((prev) => new Map(prev).set(fix.id, 'rejected'));
  };

  const handleDeleteFix = async (fix: Fix) => {
    const res = await fetch(`/api/fixes/${fix.id}`, { method: 'DELETE' });
    if (!res.ok) { addToast('No se pudo eliminar', 'error'); return; }
    setFixes((prev) => prev.filter((f) => f.id !== fix.id));
    if (selectedFixId === fix.id) setSelectedFixId(null);
  };

  const handleSaveEdit = async (fix: Fix, data: { title: string; description: string }) => {
    const res = await fetch(`/api/fixes/${fix.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: data.title, description: data.description }),
    });
    const json = await res.json();
    if (!res.ok) { addToast('No se pudo guardar', 'error'); return; }
    setFixes((prev) => prev.map((f) => f.id === fix.id ? json.fix : f));
    addToast('Fix actualizado', 'success');
  };

  // ─── Screen upload ────────────────────────────────────────────────
  const uploadFile = useCallback(async (file: File) => {
    const form = new FormData();
    form.append('image', file);
    const res = await fetch(`/api/certifications/${cert.id}/screens`, { method: 'POST', body: form });
    const json = await res.json();
    if (!res.ok) { addToast(json.error ?? 'Error al subir imagen', 'error'); return; }
    setScreens((prev) => [...prev, json.screen]);
  }, [cert.id, addToast]);

  const certDate = new Date(cert.created_at).toLocaleDateString('es', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  const FILTERS: { value: FixFilter; label: string; count?: number }[] = [
    { value: 'all', label: 'Todos', count: totalCount },
    { value: 'pending', label: 'Pendientes', count: pendingCount },
    { value: 'new', label: 'Nuevos', count: newCount },
    { value: 'verified', label: 'Corregidos', count: verifiedCount },
    { value: 'rejected', label: 'Rechazados', count: rejectedCount },
    { value: 'confirmed', label: 'Confirmados', count: confirmedCount },
    { value: 'with_image', label: 'Con imagen' },
    { value: 'no_image', label: 'Sin imagen' },
  ];

  return (
    <div className="flex flex-col" style={{ height: `calc(100vh - ${headerHeight}px)` }}>

      {/* ── Certified banner ──────────────────────────────────────── */}
      {isCertified && (
        <div
          className="flex items-center justify-between gap-3 px-5 py-2.5 flex-shrink-0"
          style={{ background: 'var(--success-bg)', borderBottom: '1px solid var(--success)' }}
        >
          <div className="flex items-center gap-2">
            <Lock size={13} style={{ color: 'var(--success)' }} />
            <p className="text-[12px] font-medium" style={{ color: 'var(--success)' }}>
              Certificación cerrada · No se pueden agregar fixes hasta reabrir
            </p>
          </div>
          {isOwner && (
            <button
              onClick={handleReopenCert}
              className="flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-[12px] font-medium flex-shrink-0"
              style={{ border: '1px solid var(--success)', color: 'var(--success)' }}
            >
              <RotateCcw size={11} /> Reabrir
            </button>
          )}
        </div>
      )}

      {/* ── Header ───────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <button
          onClick={() => router.push(backPath)}
          className="flex items-center gap-1 text-[12px] mb-3 transition-colors hover:text-[var(--accent-text)]"
          style={{ color: 'var(--text-tertiary)' }}
        >
          <ChevronLeft size={14} /> Volver
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[20px] sm:text-[24px] font-bold leading-tight" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              {flowName}
            </h1>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>{certDate}</span>
              <span style={{ color: 'var(--border)' }}>·</span>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px]"
                style={isCertified || cert.status === 'shared'
                  ? { background: 'var(--success-bg)', color: 'var(--success)' }
                  : { background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
              >
                {isCertified || cert.status === 'shared' ? 'CERRADA' : 'ABIERTA'}
              </span>
              {screens.length > 0 && (
                <>
                  <span style={{ color: 'var(--border)' }}>·</span>
                  <span className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
                    {screens.length} {screens.length === 1 ? 'pantalla' : 'pantallas'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">

            {/* ── Owner / Designer side ── */}
            {isOwner && !isCertified && (
              <>
                {/* draft: QA ready to send to dev */}
                {cert.status === 'draft' && (
                  <button
                    onClick={handleSendQAtoDev}
                    disabled={totalCount === 0 || confirmedCount === totalCount}
                    title={totalCount === 0 ? 'Agrega al menos un fix antes de enviar' : confirmedCount === totalCount ? 'No hay correcciones pendientes para Desarrollo' : undefined}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: 'var(--accent)', color: '#fff' }}
                  >
                    <SendHorizontal size={13} /> Enviar QA a Desarrollo
                  </button>
                )}

                {/* in_review: waiting for dev */}
                {cert.status === 'in_review' && (
                  <>
                    <span
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium"
                      style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}
                    >
                      <Clock size={13} /> QA en Desarrollo · Esperando correcciones
                    </span>
                    <button
                      onClick={handleReopenCert}
                      className="text-[12px] underline"
                      style={{ color: 'var(--text-tertiary)' }}
                      title="Si no era la intención enviarlo a Desarrollo, vuelve a borrador"
                    >
                      Deshacer envío
                    </button>
                  </>
                )}

                {/* awaiting_recert: review & decide */}
                {cert.status === 'awaiting_recert' && (
                  <>
                    <button
                      onClick={handleSendQAtoDev}
                      disabled={totalCount > 0 && confirmedCount === totalCount}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ background: 'var(--accent)', color: '#fff' }}
                    >
                      <SendHorizontal size={13} /> Enviar QA a Desarrollo
                    </button>
                    <button
                      onClick={handleCertify}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium"
                      style={{ border: '1px solid var(--success)', color: 'var(--success)' }}
                    >
                      <ShieldCheck size={13} /> Aprobar y Cerrar QA
                    </button>
                  </>
                )}
              </>
            )}

            {/* ── Dev / Collaborator side ── */}
            {!isOwner && !isCertified && (
              <>
                {/* draft: designer still working */}
                {cert.status === 'draft' && (
                  <span className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                    En revisión por Diseño
                  </span>
                )}

                {/* in_review: dev's turn — mark fixes + send back */}
                {cert.status === 'in_review' && (
                  <button
                    onClick={handleSendQAtoDesign}
                    disabled={sendingQA}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium"
                    style={{ background: 'var(--accent)', color: '#fff', opacity: sendingQA ? 0.7 : 1 }}
                  >
                    {sendingQA ? <><Loader2 size={13} className="animate-spin" /> Enviando…</> : <><SendHorizontal size={13} /> Enviar QA a Diseño</>}
                  </button>
                )}

                {/* awaiting_recert: waiting for designer */}
                {cert.status === 'awaiting_recert' && (
                  <span
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium"
                    style={{ border: '1px solid var(--border)', color: 'var(--text-tertiary)' }}
                  >
                    <Clock size={13} /> Esperando revisión de Diseño
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Toolbar ───────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 sm:py-3 flex-wrap"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        {isOwner && !isCertified && (cert.status === 'draft' || cert.status === 'awaiting_recert') && (
          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-semibold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            <Plus size={14} /> Agregar fix
          </button>
        )}

        <div
          className="flex items-center gap-2 flex-1 min-w-[160px] max-w-xs px-3 py-1.5 rounded-[8px]"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
        >
          <Search size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar fix…"
            className="flex-1 text-[13px] outline-none bg-transparent"
            style={{ color: 'var(--text-primary)' }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')}>
              <X size={12} style={{ color: 'var(--text-tertiary)' }} />
            </button>
          )}
        </div>

        {pendingChanges.size > 0 && (
          <span
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-[12px] font-medium flex-shrink-0"
            style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}
          >
            {pendingChanges.size} {pendingChanges.size === 1 ? 'cambio pendiente' : 'cambios pendientes'} · se guardará al enviar
          </span>
        )}

        <div className="flex gap-1 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFixFilter(f.value)}
              className="px-2.5 py-1 rounded-[6px] text-[12px] font-medium transition-colors"
              style={fixFilter === f.value
                ? { background: 'var(--accent-subtle)', color: 'var(--accent-text)' }
                : { color: 'var(--text-tertiary)' }}
            >
              {f.label}
              {f.count !== undefined && f.count > 0 && (
                <span className="ml-1 opacity-60">{f.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Fix list ─────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto py-2">
        {filteredFixes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <p className="text-[16px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {searchQuery
                ? 'Sin resultados para esa búsqueda'
                : fixFilter !== 'all'
                  ? 'Sin fixes en esta categoría'
                  : 'Sin fixes aún'}
            </p>
            {isOwner && !isCertified && (cert.status === 'draft' || cert.status === 'awaiting_recert') && fixFilter === 'all' && !searchQuery && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[13px] font-medium"
                style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
              >
                <Plus size={14} /> Crear el primer fix
              </button>
            )}
          </div>
        ) : (
          filteredFixes.map((fix) => (
            <FixListItem
              key={fix.id}
              fix={fix}
              screens={screens}
              active={selectedFixId === fix.id}
              onClick={() => setSelectedFixId(fix.id === selectedFixId ? null : fix.id)}
              onConfirm={handleConfirmFix}
              onReject={handleRejectFix}
              onEdit={(f) => setSelectedFixId(f.id)}
              onDelete={handleDeleteFix}
              isOwner={isOwner}
              isCertified={isCertified}
              certStatus={cert.status}
            />
          ))
        )}
      </div>

      {/* ── Fix detail modal ─────────────────────────────────────────── */}
      {selectedFix && (
        <FixDetailModal
          fix={selectedFix}
          screens={screens}
          isOwner={isOwner}
          isCertified={isCertified}
          certStatus={cert.status}
          onClose={() => setSelectedFixId(null)}
          onConfirm={handleConfirmFix}
          onReject={handleRejectFix}
          onDelete={handleDeleteFix}
          onSaveEdit={handleSaveEdit}
        />
      )}

      {/* ── Create fix modal ─────────────────────────────────────────── */}
      {createModalOpen && (
        <FixCreateModal
          screens={screens}
          onSave={handleCreateFix}
          onCancel={() => setCreateModalOpen(false)}
        />
      )}

      {/* ── File input for screens ───────────────────────────────────── */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) Array.from(e.target.files).forEach(uploadFile);
          e.target.value = '';
        }}
      />

    </div>
  );
}
