import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FaArrowLeft,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
  FaUserPlus,
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import useFollowing from '../../hooks/useFollowing';
import { fetchCards, isProjectCard } from '../../services/cardsApi';
import { normalizeEmail, toggleFollow } from '../../services/socialApi';
import SmartImage from '../components/SmartImage';
import UserChip from '../components/UserChip';
import SocialStats from '../components/SocialStats';
import CommentsSection from '../components/CommentsSection';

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

export default function ProjectDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, allUsers } = useAuth();
  const following = useFollowing(user?.email);

  const stateProject = location.state?.project;
  const stateAllProjects = location.state?.allProjects;

  const [project, setProject] = useState(stateProject || null);
  const [allProjects, setAllProjects] = useState(stateAllProjects || []);
  const [loading, setLoading] = useState(!stateProject);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(stateProject?.imageSrc || '');

  const viewer = normalizeEmail(user?.email);

  useEffect(() => {
    if (project) {
      setActiveImage(project.imageSrc || project.images?.[0] || '');
    }
  }, [project]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    if (stateProject && String(stateProject.id) === String(id)) {
      setProject(stateProject);
      if (stateAllProjects?.length) {
        setAllProjects(stateAllProjects);
      }
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchCards();
        if (cancelled) return;
        const normalized = Array.isArray(data)
          ? data.filter(isProjectCard).map((item, idx) => normalizeProject(item, idx))
          : [];
        setAllProjects(normalized);
        const found = normalized.find((item) => String(item.id) === String(id));
        setProject(found || null);
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Failed to load project details');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, stateProject, stateAllProjects]);

  const otherProjects = allProjects.filter(
    (item) => String(item.id) !== String(id)
  );

  const isFollowingOwner =
    !!project?.ownerEmail &&
    following.some(
      (email) => normalizeEmail(email) === normalizeEmail(project.ownerEmail)
    );
  const ownerRecord = allUsers.find(
    (u) => normalizeEmail(u.email) === normalizeEmail(project?.ownerEmail)
  );
  const ownerName =
    ownerRecord?.name || project?.ownerEmail?.split('@')[0] || 'Unknown';

  const handleFollow = () => {
    try {
      const nowFollowing = toggleFollow(user?.email, project.ownerEmail);
      toast.success(
        nowFollowing ? `Following ${ownerName}` : `Unfollowed ${ownerName}`
      );
    } catch (err) {
      toast.error(err?.message || 'Failed to update follow');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <div className="h-[460px] w-full animate-pulse rounded-3xl bg-white/5" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-4 p-12 text-center text-slate-300">
        <p className="text-lg font-medium">
          {error || 'Project not found.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/project')}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/20"
        >
          <FaArrowLeft className="text-xs" />
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate('/project')}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/20"
        >
          <FaArrowLeft className="text-xs" />
          Back to Projects
        </button>
      </div>

      {/* Pinterest-style Pin Card */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl backdrop-blur-md">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: Main Image + Project Gallery */}
          <div className="flex flex-col items-center justify-center gap-3 bg-black/40 p-3 sm:p-5">
            {(() => {
              const projectImages =
                Array.isArray(project.images) && project.images.length > 0
                  ? project.images
                  : [project.imageSrc].filter(Boolean);
              const currentIdx = Math.max(
                0,
                projectImages.indexOf(activeImage || project.imageSrc)
              );
              const hasMultiple = projectImages.length > 1;
              const goPrev = () => {
                const prevIdx =
                  (currentIdx - 1 + projectImages.length) % projectImages.length;
                setActiveImage(projectImages[prevIdx]);
              };
              const goNext = () => {
                const nextIdx = (currentIdx + 1) % projectImages.length;
                setActiveImage(projectImages[nextIdx]);
              };

              return (
                <>
                  <div className="relative flex w-full items-center justify-center">
                    <SmartImage
                      src={activeImage || project.imageSrc}
                      alt={project.title || 'Project image'}
                      className="max-h-[70vh] w-full rounded-2xl object-contain"
                    />
                    {hasMultiple && (
                      <>
                        <button
                          type="button"
                          onClick={goPrev}
                          aria-label="Previous image"
                          className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2.5 text-white shadow-lg backdrop-blur-sm transition hover:bg-black/85"
                        >
                          <FaChevronLeft className="text-sm" />
                        </button>
                        <button
                          type="button"
                          onClick={goNext}
                          aria-label="Next image"
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2.5 text-white shadow-lg backdrop-blur-sm transition hover:bg-black/85"
                        >
                          <FaChevronRight className="text-sm" />
                        </button>
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                          {currentIdx + 1} / {projectImages.length}
                        </span>
                      </>
                    )}
                  </div>
                  {hasMultiple && (
                    <div className="flex w-full gap-2 overflow-x-auto pb-1">
                      {projectImages.map((img, idx) => {
                        const isSelected = idx === currentIdx;
                        return (
                          <button
                            key={`${idx}-${img.slice(0, 20)}`}
                            type="button"
                            onClick={() => setActiveImage(img)}
                            className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                              isSelected
                                ? 'border-amber-400 ring-2 ring-amber-400/40'
                                : 'border-white/10 opacity-70 hover:opacity-100'
                            }`}
                          >
                            <SmartImage
                              src={img}
                              alt={`${project.title || 'Project'} ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Right: Title & Description */}
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div className="space-y-4">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {project.title || 'Untitled Project'}
              </h1>

              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300 sm:text-base">
                {project.description || 'No description provided.'}
              </p>

              <SocialStats itemId={project.id} />
            </div>

            {project.ownerEmail && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span>Created by</span>
                  <UserChip
                    email={project.ownerEmail}
                    name={ownerName}
                  />
                </div>
                {user && viewer !== normalizeEmail(project.ownerEmail) && (
                  <button
                    type="button"
                    onClick={handleFollow}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      isFollowingOwner
                        ? 'border-amber-400/30 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                        : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {isFollowingOwner ? (
                      <>
                        <FaCheck /> Following
                      </>
                    ) : (
                      <>
                        <FaUserPlus /> Follow
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comments — newest first, deletable only by the project owner */}
      <CommentsSection projectId={project.id} ownerEmail={project.ownerEmail} />

      {/* Remaining Images (Pinterest "More like this" style) */}
      {otherProjects.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-4 text-lg font-semibold text-slate-200">
            More Projects
          </h2>
          <div className="columns-1 gap-4 space-y-4 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5">
            {otherProjects.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  navigate(`/project/${item.id}`, {
                    state: { project: item, allProjects },
                  })
                }
                className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl bg-black/50 text-left focus:outline-none"
              >
                <SmartImage
                  src={item.imageSrc}
                  alt={item.title || 'Project image'}
                  className="w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <p className="truncate text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="line-clamp-2 text-xs text-white/80">
                      {item.description}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
