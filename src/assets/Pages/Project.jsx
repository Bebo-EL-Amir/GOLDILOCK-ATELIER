import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FaCheck, FaLock } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import useFollowing from '../../hooks/useFollowing';
import {
  fetchCards,
  isProjectCard,
  updateUserCard,
} from '../../services/cardsApi';
import { normalizeEmail, sortByFollowing } from '../../services/socialApi';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/Card';
import SmartImage from '../components/SmartImage';
import UserChip from '../components/UserChip';

function normalizeProject(card, index = 0) {
  return {
    id: card.id ?? index,
    title: card.title ?? '',
    description: card.description ?? '',
    imageSrc: card.imageSrc ?? card.image ?? card.imageUrl ?? '',
    images: Array.isArray(card.images) ? card.images : [],
    ownerEmail: card.ownerEmail ?? '',
  };
}

// Only the signed-in owner of a project is allowed to change it.
const isProjectOwner = (project, user) =>
  !!user?.email && !!project?.ownerEmail &&
  user.email.toLowerCase() === project.ownerEmail.toLowerCase();

function findOwner(allUsers, email) {
  return allUsers.find(
    (u) => normalizeEmail(u.email) === normalizeEmail(email)
  );
}

function OverlayCard({ title, description, imageSrc, imageAlt, ownerName, ownerAvatar }) {
  return (
    <Card className="group relative aspect-square w-full overflow-hidden border-0 bg-black/50 py-0 shadow-sm">
      <CardContent className="h-full w-full">
        <SmartImage
          src={imageSrc}
          alt={imageAlt}
          className="h-full w-full object-cover opacity-85 transition-all duration-500 ease-out group-hover:scale-110 group-hover:opacity-100"
        />
      </CardContent>
      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 z-10">
        <CardHeader className="space-y-1 px-4 pb-3 text-white sm:px-6 sm:pb-4">
          <div className="flex items-center gap-2">
            {ownerName && (
              <div className="flex shrink-0 items-center rounded-full bg-black/45 p-0.5 pr-1 backdrop-blur-sm border border-white/15">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-500/80 text-[11px] font-bold text-white">
                  {ownerAvatar ? (
                    <img src={ownerAvatar} alt={ownerName} className="h-full w-full object-cover" />
                  ) : (
                    (ownerName || 'U').charAt(0).toUpperCase()
                  )}
                </div>
                <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium text-white/95 opacity-0 -translate-x-2 transition-all duration-300 ease-out group-hover:ml-1.5 group-hover:mr-1 group-hover:max-w-[120px] group-hover:translate-x-0 group-hover:opacity-100">
                  {ownerName}
                </span>
              </div>
            )}
            <CardTitle className="truncate text-lg [text-shadow:0_2px_10px_rgba(0,0,0,0.55)] sm:text-xl">
              {title}
            </CardTitle>
          </div>
          <p className="line-clamp-3 max-w-sm text-xs leading-5 text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.45)] sm:text-sm">
            {description}
          </p>
        </CardHeader>
      </div>
    </Card>
  );
}

function ProjectTile({
  project,
  original,
  isEditing,
  isBusy,
  canEdit,
  isFollowed,
  ownerLabel,
  ownerAvatar,
  draft,
  onDraftChange,
  onStartEdit,
  onOpen,
  onSaveLocal,
  onCancel,
}) {
  const isModified = ['title', 'description', 'imageSrc'].some(
    (field) => project[field] !== original?.[field]
  );

  const openDetails = (event) => {
    event?.stopPropagation();
    onOpen?.();
  };

  return (
    <div
      className={`relative ${isEditing ? '' : 'cursor-pointer'}`}
      role={isEditing ? undefined : 'button'}
      tabIndex={isEditing ? undefined : 0}
      onClick={isEditing ? undefined : openDetails}
      onKeyDown={
        isEditing
          ? undefined
          : (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openDetails();
              }
            }
      }
      aria-label={isEditing ? undefined : `Open ${project.title}`}
    >
      <OverlayCard
        title={project.title}
        description={project.description}
        imageSrc={project.imageSrc}
        imageAlt={project.title || 'project image'}
        ownerName={ownerLabel}
        ownerAvatar={ownerAvatar}
      />

      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
        <UserChip
          email={project.ownerEmail}
          name={ownerLabel}
          avatar={ownerAvatar}
          label={canEdit ? 'You' : undefined}
        />
        {isFollowed && (
          <span className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-medium text-amber-200 backdrop-blur-sm">
            <FaCheck className="text-[9px]" /> Following
          </span>
        )}
        {isModified && !isEditing && (
          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-900">
            Edited locally
          </span>
        )}
      </div>

      {isEditing ? (
        <div className="absolute inset-0 z-30 flex flex-col gap-1.5 rounded-xl bg-slate-950/95 p-3 text-slate-100 backdrop-blur-sm">
          <label className="text-[11px] text-slate-400" htmlFor={`project-title-${project.id}`}>
            Title
          </label>
          <input
            id={`project-title-${project.id}`}
            value={draft.title}
            onChange={(e) => onDraftChange('title', e.target.value)}
            className="w-full rounded-md border border-white/15 bg-white/10 p-1 text-sm outline-none focus:border-white/40"
          />

          <label className="text-[11px] text-slate-400" htmlFor={`project-desc-${project.id}`}>
            Description
          </label>
          <textarea
            id={`project-desc-${project.id}`}
            rows={2}
            value={draft.description}
            onChange={(e) => onDraftChange('description', e.target.value)}
            className="w-full resize-none rounded-md border border-white/15 bg-white/10 p-3 text-sm outline-none focus:border-white/40"
          />

          <label className="text-[11px] text-slate-400" htmlFor={`project-image-${project.id}`}>
            Image URL
          </label>
          <input
            id={`project-image-${project.id}`}
            value={draft.imageSrc}
            onChange={(e) => onDraftChange('imageSrc', e.target.value)}
            className="w-full rounded-md border border-white/15 bg-white/10 p-1 text-sm outline-none focus:border-white/40"
          />

          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onSaveLocal}
              disabled={isBusy}
              className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {isBusy ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-white/15 px-3 py-1.5 text-xs transition hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : canEdit ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onStartEdit();
          }}
          className="absolute right-2 top-2 z-20 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-black/80"
        >
          Edit
        </button>
      ) : (
        <button
          type="button"
          disabled
          title="Only the card owner can edit this card"
          className="absolute right-2 top-2 z-20 flex cursor-not-allowed items-center gap-1 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-slate-300 opacity-70"
        >
          <FaLock className="text-[10px]" /> Locked
        </button>
      )}
    </div>
  );
}

export default function Project() {
  const navigate = useNavigate();
  const { user, allUsers } = useAuth();
  const following = useFollowing(user?.email);
  const [projects, setProjects] = useState([]);
  const [apiProjects, setApiProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [reloadingAll, setReloadingAll] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ title: '', description: '', imageSrc: '' });

  const canEditProject = (project) => isProjectOwner(project, user);

  const ownerLabelFor = (project) => {
    const email = project?.ownerEmail;
    if (!email) return 'Unknown';
    return findOwner(allUsers, email)?.name || email.split('@')[0];
  };

  const ownerAvatarFor = (project) =>
    findOwner(allUsers, project?.ownerEmail)?.avatar || '';

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCards();
      const normalized = Array.isArray(data)
        ? data.filter(isProjectCard).map((item, idx) => normalizeProject(item, idx))
        : [];
      setProjects(normalized);
      setApiProjects(normalized.map((project) => ({ ...project })));
    } catch (err) {
      setError(err?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Reload whenever a user adds/edits/deletes a card from another page.
  useEffect(() => {
    const handleUpdate = () => loadProjects();
    window.addEventListener('artspace_cards_updated', handleUpdate);
    return () => window.removeEventListener('artspace_cards_updated', handleUpdate);
  }, [loadProjects]);

  // Projects from followed users are pinned to the top of the gallery.
  const visibleProjects = useMemo(
    () => sortByFollowing(projects, following),
    [projects, following]
  );

  // Close the editor if the signed-in user changes to someone who does not
  // own the project being edited.
  useEffect(() => {
    if (editingId === null) return;
    const activeProject = projects.find((project) => project.id === editingId);
    if (!isProjectOwner(activeProject, user)) setEditingId(null);
  }, [user, projects, editingId]);

  const startEdit = (project) => {
    if (!canEditProject(project)) {
      toast.error('Only the card owner can edit this card');
      return;
    }
    setEditingId(project.id);
    setDraft({
      title: project.title,
      description: project.description,
      imageSrc: project.imageSrc,
    });
  };

  const saveLocal = async () => {
    const target = projects.find((project) => project.id === editingId);
    if (!canEditProject(target)) {
      toast.error('Only the card owner can modify this card');
      setEditingId(null);
      return;
    }
    setBusyId(editingId);
    try {
      const updated = normalizeProject(
        await updateUserCard(editingId, draft, user.email)
      );
      setProjects((prev) =>
        prev.map((project) => (project.id === editingId ? updated : project))
      );
      setApiProjects((prev) =>
        prev.map((project) => (project.id === editingId ? { ...updated } : project))
      );
      setEditingId(null);
      toast.success('Changes saved');
    } catch (err) {
      toast.error(err?.message || 'Failed to save changes');
    } finally {
      setBusyId(null);
    }
  };

  const reloadAll = async () => {
    setReloadingAll(true);
    try {
      await loadProjects();
      setEditingId(null);
      setError(null);
      toast.success('All cards reloaded from the API');
    } catch (err) {
      toast.error(err?.message || 'Failed to load cards');
    } finally {
      setReloadingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="p-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-square w-full animate-pulse rounded-xl bg-white/5"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 p-10 text-red-400">
        <p>An error occurred while loading the projects: {error}</p>
        <button
          type="button"
          onClick={loadProjects}
          className="rounded-md border border-red-400/40 px-3 py-1.5 text-sm transition hover:bg-red-400/10"
        >
          Retry
        </button>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-16 text-slate-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-14 w-14 opacity-30"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <p className="text-lg font-medium text-slate-300">No projects yet</p>
      </div>
    );
  }

  return (
    <div className="p-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-sm text-slate-400">
          You can only edit your own projects.
        </p>
        <button
          type="button"
          onClick={reloadAll}
          disabled={reloadingAll}
          className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-sm transition hover:bg-white/20 disabled:opacity-50"
        >
          {reloadingAll ? 'Loading...' : 'Reload from API'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {visibleProjects.map((project) => {
          const openProject = () =>
            navigate(`/project/${project.id}`, {
              state: { project, allProjects: visibleProjects },
            });

          return (
            <ProjectTile
              key={project.id}
              project={project}
              original={apiProjects.find((item) => item.id === project.id)}
              isEditing={editingId === project.id}
              isBusy={busyId === project.id || reloadingAll}
              canEdit={canEditProject(project)}
              isFollowed={following.some(
                (email) =>
                  normalizeEmail(email) === normalizeEmail(project.ownerEmail)
              )}
              ownerLabel={ownerLabelFor(project)}
              ownerAvatar={ownerAvatarFor(project)}
              draft={draft}
              onDraftChange={(field, value) =>
                setDraft((prev) => ({ ...prev, [field]: value }))
              }
              onStartEdit={() => startEdit(project)}
              onOpen={openProject}
              onSaveLocal={saveLocal}
              onCancel={() => setEditingId(null)}
            />
          );
        })}
      </div>
    </div>
  );
}
