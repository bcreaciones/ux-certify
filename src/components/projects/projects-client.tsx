'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, LayoutGrid, List, Search, FolderOpen } from 'lucide-react';
import { ProjectCard, ProjectCardSkeleton } from './project-card';
import { ProjectRow, ProjectListHeader } from './project-row';
import { NewProjectModal } from './new-project-modal';
import { DeleteConfirmDialog } from './delete-confirm-dialog';
import { useToastStore } from '@/stores/toast';
import type { Project, ProjectFilter, ProjectSort, ProjectView } from '@/types/projects';

const FILTER_LABELS: Record<'all' | 'archived', string> = {
  all: 'Todos',
  archived: 'Archivados',
};

const SORT_OPTIONS: { value: ProjectSort; label: string }[] = [
  { value: 'updated', label: 'Recién actualizados' },
  { value: 'name', label: 'Nombre A–Z' },
  { value: 'fixes', label: 'Más fixes' },
  { value: 'certified', label: 'Última certificación' },
];

function sortProjects(projects: Project[], sort: ProjectSort): Project[] {
  return [...projects].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'es');
    if (sort === 'fixes') return b.open_fixes - a.open_fixes;
    if (sort === 'certified') {
      if (!a.last_certified_at && !b.last_certified_at) return 0;
      if (!a.last_certified_at) return 1;
      if (!b.last_certified_at) return -1;
      return new Date(b.last_certified_at).getTime() - new Date(a.last_certified_at).getTime();
    }
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });
}

interface ProjectsClientProps {
  initialProjects: Project[];
}

export function ProjectsClient({ initialProjects }: ProjectsClientProps) {
  const router = useRouter();
  const { addToast } = useToastStore();

  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [filter, setFilter] = useState<'all' | 'archived'>('all');
  const [sort, setSort] = useState<ProjectSort>('updated');
  const [view, setView] = useState<ProjectView>('grid');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = projects;

    if (filter === 'archived') {
      result = result.filter((p) => p.status === 'archived');
    } else {
      // 'all' shows everything (active + archived)
      result = result;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
      );
    }
    return sortProjects(result, sort);
  }, [projects, filter, sort, search]);

  const handleArchive = async (id: string) => {
    const res = await fetch(`/api/projects/${id}/archive`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) {
      addToast('No se pudo archivar el proyecto', 'error');
      return;
    }
    setProjects((prev) => prev.map((p) => (p.id === id ? json.project : p)));
    addToast(json.project.status === 'archived' ? 'Proyecto archivado' : 'Proyecto restaurado', 'success');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    const res = await fetch(`/api/projects/${deleteTarget.id}`, { method: 'DELETE' });
    setDeletingId(null);
    if (!res.ok) {
      addToast('No se pudo eliminar el proyecto', 'error');
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    addToast('Proyecto eliminado', 'success');
    setDeleteTarget(null);
  };

  const handleCreated = () => {
    router.refresh();
    // Optimistic: reload list from server
    fetch('/api/projects')
      .then((r) => r.json())
      .then((json) => { if (json.projects) setProjects(json.projects); });
  };

  return (
    <>
      {/* Page header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <p className="mono-label mb-0.5" style={{ color: 'var(--accent-text)' }}>Proyectos</p>
          <h1 className="text-[24px] font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            Proyectos
          </h1>
        </div>
        <button
          onClick={() => { setEditProject(null); setModalOpen(true); }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-[6px] text-[14px] font-medium whitespace-nowrap"
          style={{ background: 'var(--accent)', color: 'var(--text-on-accent)' }}
        >
          <Plus size={16} />
          Nuevo proyecto
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        {/* Filter chips */}
        <div className="flex items-center gap-1">
          {(Object.keys(FILTER_LABELS) as ('all' | 'archived')[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors"
              style={
                filter === f
                  ? { background: 'var(--accent-subtle)', color: 'var(--accent-text)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          {/* Search */}
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] flex-1 sm:w-48"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
          >
            <Search size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar proyectos…"
              className="text-[13px] outline-none bg-transparent w-full"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as ProjectSort)}
            className="px-2.5 py-1.5 rounded-[6px] text-[13px] outline-none hidden sm:block"
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* View toggle */}
          <div
            className="flex items-center rounded-[6px] p-0.5 hidden sm:flex"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
          >
            {([['grid', LayoutGrid], ['list', List]] as const).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className="w-7 h-7 flex items-center justify-center rounded-[4px] transition-colors"
                style={
                  view === v
                    ? { background: 'var(--bg-surface)', color: 'var(--text-primary)' }
                    : { color: 'var(--text-tertiary)' }
                }
              >
                <Icon size={14} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div
            className="w-16 h-16 rounded-[12px] flex items-center justify-center"
            style={{ background: 'var(--bg-subtle)' }}
          >
            <FolderOpen size={28} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          {search ? (
            <>
              <p className="text-[16px] font-medium" style={{ color: 'var(--text-primary)' }}>Sin resultados</p>
              <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
                Ningún proyecto coincide con "{search}"
              </p>
            </>
          ) : (
            <>
              <p className="text-[16px] font-medium" style={{ color: 'var(--text-primary)' }}>
                Crea tu primer proyecto
              </p>
              <p className="text-[14px] text-center max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                Los proyectos organizan tus flujos y certificaciones. Empieza con uno.
              </p>
              <button
                onClick={() => { setEditProject(null); setModalOpen(true); }}
                className="flex items-center gap-2 px-4 py-2 rounded-[6px] text-[14px] font-medium"
                style={{ background: 'var(--accent)', color: 'var(--text-on-accent)' }}
              >
                <Plus size={16} /> Nuevo proyecto
              </button>
            </>
          )}
        </div>
      )}

      {/* Grid view */}
      {filtered.length > 0 && view === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onArchive={handleArchive}
              onDelete={(id) => setDeleteTarget(projects.find((p) => p.id === id)!)}
              onEdit={(p) => { setEditProject(p); setModalOpen(true); }}
            />
          ))}
        </div>
      )}

      {/* List view */}
      {filtered.length > 0 && view === 'list' && (
        <div
          className="rounded-[8px]"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
        >
          <div className="p-3">
            <ProjectListHeader />
            {filtered.map((project) => (
              <ProjectRow
                key={project.id}
                project={project}
                onArchive={handleArchive}
                onDelete={(id) => setDeleteTarget(projects.find((p) => p.id === id)!)}
                onEdit={(p) => { setEditProject(p); setModalOpen(true); }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <NewProjectModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditProject(null); }}
        onCreated={handleCreated}
        editProject={editProject}
      />

      {deleteTarget && (
        <DeleteConfirmDialog
          projectName={deleteTarget.name}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deletingId === deleteTarget.id}
        />
      )}
    </>
  );
}

export function ProjectsClientSkeleton() {
  return (
    <>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex flex-col gap-2">
          <div className="h-3 w-16 skeleton rounded" />
          <div className="h-8 w-32 skeleton rounded" />
        </div>
        <div className="h-9 w-36 skeleton rounded-[6px]" />
      </div>
      <div className="h-10 w-full skeleton rounded-[6px] mb-6" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => <ProjectCardSkeleton key={i} />)}
      </div>
    </>
  );
}
