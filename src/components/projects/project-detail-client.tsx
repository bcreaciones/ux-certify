'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Plus, MoreHorizontal, Edit2, Archive, Trash2, RotateCcw, Layers, ShieldCheck } from 'lucide-react';
import { NewProjectModal } from './new-project-modal';
import { DeleteConfirmDialog } from './delete-confirm-dialog';
import { NewFlowModal } from '@/components/flows/new-flow-modal';
import { FlowCard } from '@/components/flows/flow-card';
import { useToastStore } from '@/stores/toast';
import type { Project } from '@/types/projects';
import type { Flow } from '@/types/flows';

interface FlowsTabProps {
  projectId: string;
  projectBasePath: string;
  flows: Flow[];
  onFlowCreated: (flow: Flow) => void;
  onFlowDeleted: (id: string) => void;
  onFlowRenamed: (flow: Flow) => void;
  recertFlowIds?: string[];
}

function FlowsTab({ projectId, projectBasePath, flows, onFlowCreated, onFlowDeleted, onFlowRenamed, recertFlowIds = [] }: FlowsTabProps) {
  const basePath = projectBasePath;
  const { addToast } = useToastStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<Flow | null>(null);
  const router = useRouter();

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/flows/${id}`, { method: 'DELETE' });
    if (!res.ok) { addToast('No se pudo eliminar el flujo', 'error'); return; }
    onFlowDeleted(id);
    addToast('Flujo eliminado', 'success');
  };

  const handleRename = async (name: string) => {
    if (!renameTarget) return;
    const res = await fetch(`/api/flows/${renameTarget.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    setRenameTarget(null);
    if (!res.ok) { addToast('No se pudo renombrar', 'error'); return; }
    onFlowRenamed(json.flow);
  };

  if (flows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-[12px] flex items-center justify-center" style={{ background: 'var(--bg-subtle)' }}>
          <Layers size={28} style={{ color: 'var(--text-tertiary)' }} />
        </div>
        <p className="text-[16px] font-medium" style={{ color: 'var(--text-primary)' }}>Sin flujos aún</p>
        <p className="text-[14px] text-center max-w-xs" style={{ color: 'var(--text-secondary)' }}>
          Los flujos agrupan las pantallas que vas a certificar.
        </p>
        <button
          className="flex items-center gap-2 px-4 py-2 rounded-[6px] text-[14px] font-medium"
          style={{ background: 'var(--accent)', color: 'var(--text-on-accent)' }}
          onClick={() => setModalOpen(true)}
        >
          <Plus size={16} /> Nuevo flujo
        </button>
        <NewFlowModal
          open={modalOpen}
          projectId={projectId}
          onClose={() => setModalOpen(false)}
          onCreated={(flowId) => {
            fetch(`/api/flows/${flowId}`).then(r => r.json()).then(j => {
              if (j.flow) onFlowCreated(j.flow);
              router.push(`${basePath}/flows/${flowId}`);
            });
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="mono-label" style={{ color: 'var(--text-secondary)' }}>
          {flows.length} {flows.length === 1 ? 'flujo' : 'flujos'}
        </p>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 text-[13px] font-medium"
          style={{ color: 'var(--accent-text)' }}
        >
          <Plus size={14} /> Nuevo flujo
        </button>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
        {flows.map((flow) => (
          <FlowCard
            key={flow.id}
            flow={flow}
            href={`${basePath}/flows/${flow.id}`}
            onDelete={handleDelete}
            onRename={(f) => setRenameTarget(f)}
            hasRecertRequest={recertFlowIds.includes(flow.id)}
          />
        ))}
      </div>

      <NewFlowModal
        open={modalOpen}
        projectId={projectId}
        onClose={() => setModalOpen(false)}
        onCreated={(flowId) => {
          fetch(`/api/flows/${flowId}`).then(r => r.json()).then(j => {
            if (j.flow) onFlowCreated(j.flow);
            router.push(`/flows/${flowId}`);
          });
        }}
      />

      {/* Rename inline modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.35)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setRenameTarget(null); }}
        >
          <div className="w-full max-w-xs rounded-[12px] p-5 shadow-xl" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
            <p className="text-[15px] font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Renombrar flujo</p>
            <input
              autoFocus
              defaultValue={renameTarget.name}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename((e.target as HTMLInputElement).value);
                if (e.key === 'Escape') setRenameTarget(null);
              }}
              className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none mb-3"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
            <div className="flex gap-2">
              <button onClick={() => setRenameTarget(null)} className="flex-1 py-2 rounded-[6px] text-[13px] font-medium" style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}>Cancelar</button>
              <button
                onClick={(e) => {
                  const input = (e.currentTarget.closest('.fixed') as HTMLElement)?.querySelector('input');
                  if (input) handleRename(input.value);
                }}
                className="flex-1 py-2 rounded-[6px] text-[13px] font-medium"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ProjectDetailClientProps {
  project: Project;
  isOwner: boolean;
  initialFlows: Flow[];
  projectBasePath?: string;
  recertFlowIds?: string[];
}

export function ProjectDetailClient({ project: initialProject, isOwner, initialFlows, projectBasePath, recertFlowIds = [] }: ProjectDetailClientProps) {
  const basePath = projectBasePath ?? `/certifications/projects/${initialProject.id}`;
  const router = useRouter();
  const { addToast } = useToastStore();

  const [project, setProject] = useState(initialProject);
  const [flows, setFlows] = useState<Flow[]>(initialFlows);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleArchive = async () => {
    const res = await fetch(`/api/projects/${project.id}/archive`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) { addToast('No se pudo archivar', 'error'); return; }
    setProject(json.project);
    addToast(json.project.status === 'archived' ? 'Proyecto archivado' : 'Proyecto restaurado', 'success');
  };

  const handleDelete = async () => {
    setDeleting(true);
    const res = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
    setDeleting(false);
    if (!res.ok) { addToast('No se pudo eliminar', 'error'); return; }
    addToast('Proyecto eliminado', 'success');
    router.push('/certifications');
  };

  const handleEdited = () => {
    fetch(`/api/projects/${project.id}`)
      .then((r) => r.json())
      .then((json) => { if (json.project) setProject(json.project); });
  };

  const isArchived = project.status === 'archived';

  return (
    <>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 mb-6">
        <a href="/certifications" className="text-[13px] transition-colors hover:text-[var(--accent-text)]" style={{ color: 'var(--text-secondary)' }}>
          Certificaciones
        </a>
        <ChevronRight size={13} style={{ color: 'var(--text-tertiary)' }} />
        <span className="text-[13px]" style={{ color: 'var(--text-primary)' }}>{project.name}</span>
      </div>

      {/* Project header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h1
              className="text-[24px] font-bold leading-tight truncate"
              style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
            >
              {project.name}
            </h1>
            {isArchived && (
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] flex-shrink-0"
                style={{ background: 'var(--neutral-bg)', color: 'var(--neutral)' }}
              >
                ARCHIVADO
              </span>
            )}
          </div>
          {project.description && (
            <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              {project.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Overflow menu */}
          {isOwner && (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="w-9 h-9 flex items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-subtle)]"
                style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              >
                <MoreHorizontal size={16} />
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 top-10 z-20 w-48 rounded-[8px] py-1 shadow-lg"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
                >
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]"
                    style={{ color: 'var(--text-primary)' }}
                    onClick={() => { setMenuOpen(false); setEditModalOpen(true); }}
                  >
                    <Edit2 size={13} /> Editar proyecto
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]"
                    style={{ color: 'var(--text-primary)' }}
                    onClick={() => { setMenuOpen(false); handleArchive(); }}
                  >
                    {isArchived ? <><RotateCcw size={13} /> Restaurar</> : <><Archive size={13} /> Archivar</>}
                  </button>
                  <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--error-bg)]"
                    style={{ color: 'var(--error)' }}
                    onClick={() => { setMenuOpen(false); setDeleteDialogOpen(true); }}
                  >
                    <Trash2 size={13} /> Eliminar proyecto
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Flows */}
      <FlowsTab
        projectId={project.id}
        projectBasePath={basePath}
        flows={flows}
        onFlowCreated={(f) => setFlows((prev) => [...prev, f])}
        onFlowDeleted={(id) => setFlows((prev) => prev.filter((f) => f.id !== id))}
        onFlowRenamed={(f) => setFlows((prev) => prev.map((x) => (x.id === f.id ? f : x)))}
        recertFlowIds={recertFlowIds}
      />

      {/* Modals */}
      <NewProjectModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onCreated={handleEdited}
        editProject={project}
      />
      {deleteDialogOpen && (
        <DeleteConfirmDialog
          projectName={project.name}
          onConfirm={handleDelete}
          onCancel={() => setDeleteDialogOpen(false)}
          loading={deleting}
        />
      )}
    </>
  );
}
