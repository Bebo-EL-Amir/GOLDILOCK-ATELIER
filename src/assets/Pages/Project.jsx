import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import useFollowing from '../../hooks/useFollowing';
import { fetchCards, isProjectCard } from '../../services/cardsApi';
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

function findOwner(allUsers, email) {
  return allUsers.find(
    (u) => normalizeEmail(u.email) === normalizeEmail(email)
  );
}

export default function Project() {
  const navigate = useNavigate();
  const { user, allUsers } = useAuth();
  const following = useFollowing(user?.email);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCards();
      const normalized = Array.isArray(data)
        ? data.filter(isProjectCard).map((item, idx) => normalizeProject(item, idx))
        : [];
      setProjects(normalized);
    } catch (err) {
      setError(err?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Projects from followed users are pinned to the top of the gallery.
  const visibleProjects = useMemo(
    () => sortByFollowing(projects, following),
    [projects, following]
  );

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
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {visibleProjects.map((project) => {
          const owner = findOwner(allUsers, project.ownerEmail);
          const openProject = () =>
            navigate(`/project/${project.id}`, {
              state: { project, allProjects: visibleProjects },
            });

          return (
            <div
              key={project.id}
              role="button"
              tabIndex={0}
              onClick={openProject}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openProject();
                }
              }}
              className="cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Card className="group relative aspect-square w-full overflow-hidden border-0 bg-black/50 py-0 shadow-sm">
                <CardContent className="h-full w-full">
                  <SmartImage
                    src={project.imageSrc}
                    alt={project.title || 'project image'}
                    className="h-full w-full object-cover opacity-85 transition-all duration-500 ease-out group-hover:scale-110 group-hover:opacity-100"
                  />
                </CardContent>
                <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
                  <UserChip
                    email={project.ownerEmail}
                    name={owner?.name}
                  />
                  {following.some(
                    (email) =>
                      normalizeEmail(email) === normalizeEmail(project.ownerEmail)
                  ) && (
                    <span className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-medium text-amber-200 backdrop-blur-sm">
                      <FaCheck className="text-[9px]" /> Following
                    </span>
                  )}
                </div>
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 z-10">
                  <CardHeader className="space-y-1 px-4 pb-3 text-white sm:px-6 sm:pb-4">
                    <div className="flex items-center gap-2">
                      {(owner?.name || project.ownerEmail) && (
                        <div className="flex shrink-0 items-center rounded-full bg-black/45 p-0.5 pr-1 backdrop-blur-sm border border-white/15">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-500/80 text-[11px] font-bold text-white">
                            {owner?.avatar ? (
                              <img
                                src={owner.avatar}
                                alt={owner?.name || project.ownerEmail}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              (owner?.name || project.ownerEmail).charAt(0).toUpperCase()
                            )}
                          </div>
                          <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium text-white/95 opacity-0 -translate-x-2 transition-all duration-300 ease-out group-hover:ml-1.5 group-hover:mr-1 group-hover:max-w-[120px] group-hover:translate-x-0 group-hover:opacity-100">
                            {owner?.name || project.ownerEmail.split('@')[0]}
                          </span>
                        </div>
                      )}
                      <CardTitle className="truncate text-lg [text-shadow:0_2px_10px_rgba(0,0,0,0.55)] sm:text-xl">
                        {project.title}
                      </CardTitle>
                    </div>
                    <p className="line-clamp-3 max-w-sm text-xs leading-5 text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.45)] sm:text-sm">
                      {project.description}
                    </p>
                  </CardHeader>
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
