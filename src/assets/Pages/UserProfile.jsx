import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FaArrowLeft,
  FaCheck,
  FaImages,
  FaTimes,
  FaUpload,
  FaUserPlus,
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import useFollowing from '../../hooks/useFollowing';
import { fetchCards, isGalleryCard, isProjectCard } from '../../services/cardsApi';
import { normalizeEmail, toggleFollow } from '../../services/socialApi';
import SmartImage from '../components/SmartImage';
import UserChip from '../components/UserChip';

function decodeParam(value) {
  try {
    return decodeURIComponent(value || '');
  } catch {
    return value || '';
  }
}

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

function ProfileAvatar({ name, src }) {
  const [state, setState] = useState({ src, failed: false });

  if (state.src !== src) {
    setState({ src, failed: false });
  }
  const failed = state.failed;

  return (
    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-amber-400/15 ring-2 ring-amber-400/30">
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setState({ src, failed: true })}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-amber-300">
          {(name || '?').charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}

export default function UserProfile() {
  const { email: emailParam } = useParams();
  const email = decodeParam(emailParam);
  const { user, allUsers, updateUserAvatar, updateUserCover } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const following = useFollowing(user?.email);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetchCards()
        .then((data) => {
          if (!active) return;
          setCards(
            data.filter(
              (item) => normalizeEmail(item.ownerEmail) === normalizeEmail(email)
            )
          );
        })
        .catch(() => {
          if (active) setCards([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    load();
    window.addEventListener('artspace_cards_updated', load);
    return () => {
      active = false;
      window.removeEventListener('artspace_cards_updated', load);
    };
  }, [email]);

  const registered = allUsers.find(
    (u) => normalizeEmail(u.email) === normalizeEmail(email)
  );
  const name = registered?.name || email.split('@')[0] || 'Unknown user';
  const avatar =
    registered?.avatar ||
    (email
      ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(email)}`
      : '');
  const role = registered?.role || 'Creative Artist';
  const cover = registered?.cover || '';

  const projects = cards.filter(isProjectCard).map(normalizeProject);
  const galleryItems = cards.filter(isGalleryCard);
  const isMe = normalizeEmail(user?.email) === normalizeEmail(email);
  const isFollowing = following.some(
    (item) => normalizeEmail(item) === normalizeEmail(email)
  );

  const readImageFile = (file, maxBytes, onDone) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please choose a JPG, PNG, WEBP or GIF image');
      return;
    }
    // Keep the data URL small enough to fit comfortably in localStorage.
    if (file.size > maxBytes) {
      toast.error(`Image must be ${maxBytes / (1024 * 1024)} MB or less`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result || '');
      if (!data) {
        toast.error('Failed to read image');
        return;
      }
      onDone(data);
    };
    reader.onerror = () => toast.error('Failed to read image');
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    readImageFile(file, 2 * 1024 * 1024, (avatar) => {
      if (!updateUserAvatar(user.email, avatar)) {
        toast.error('Failed to save profile photo');
        return;
      }
      toast.success('Profile photo updated');
    });
  };

  const handleCoverUpload = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    readImageFile(file, 3 * 1024 * 1024, (image) => {
      if (!updateUserCover(user.email, image)) {
        toast.error('Failed to save cover photo');
        return;
      }
      toast.success('Cover photo updated');
    });
  };

  const handleFollow = () => {
    try {
      const nowFollowing = toggleFollow(user?.email, email);
      toast.success(nowFollowing ? `Following ${name}` : `Unfollowed ${name}`);
    } catch (err) {
      toast.error(err?.message || 'Failed to update follow');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6">
      <div className="mb-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/20"
        >
          <FaArrowLeft className="text-xs" /> Back
        </button>
      </div>

      {/* User header */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-xl backdrop-blur-md">
        {/* Cover photo — its own banner size, above the profile details */}
        <div className="relative h-32 w-full bg-linear-to-r from-[#38A1C7]/30 via-[#1288e2]/20 to-amber-400/10 sm:h-44">
          {cover && (
            <img
              src={cover}
              alt="Profile cover"
              className="h-full w-full object-cover"
            />
          )}
          {isMe && (
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleCoverUpload}
              />
              {cover && (
                <button
                  type="button"
                  title="Remove cover"
                  onClick={() => {
                    updateUserCover(user.email, '');
                    toast.success('Cover photo removed');
                  }}
                  className="rounded-full bg-black/60 p-2 text-slate-200 backdrop-blur-sm transition hover:bg-black/85 hover:text-red-300"
                >
                  <FaTimes className="text-xs" />
                </button>
              )}
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-medium text-slate-100 backdrop-blur-sm transition hover:bg-black/85"
              >
                <FaUpload className="text-xs" /> Change cover
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-5 p-5 sm:p-7">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <ProfileAvatar name={name} src={avatar} />
            {isMe && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-amber-400/50 hover:bg-amber-400/15 hover:text-amber-200"
                >
                  <FaUpload className="text-xs" /> Change photo
                </button>
              </>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold text-white sm:text-3xl">{name}</h1>
            <p className="truncate text-sm text-slate-400">{email}</p>
            <p className="mt-1 text-xs font-medium text-amber-300">{role}</p>
          </div>
          {user && !isMe && (
            <button
              type="button"
              onClick={handleFollow}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                isFollowing
                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                  : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {isFollowing ? <><FaCheck /> Following</> : <><FaUserPlus /> Follow</>}
            </button>
          )}
          {isMe && (
            <Link
              to="/addItme"
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              <FaImages /> Add Artwork
            </Link>
          )}
        </div>
      </div>

      {/* Totals */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-center">
          <p className="text-2xl font-bold text-white">{projects.length}</p>
          <p className="text-xs text-slate-400">Projects</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-center">
          <p className="text-2xl font-bold text-white">{galleryItems.length}</p>
          <p className="text-xs text-slate-400">Gallery items</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 h-40 w-full animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <>
          {/* Projects */}
          <section className="mt-9">
            <h2 className="mb-4 text-lg font-semibold text-slate-200">
              Projects ({projects.length})
            </h2>
            {projects.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">
                No projects yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {projects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() =>
                      navigate(`/project/${project.id}`, {
                        state: { project, allProjects: projects },
                      })
                    }
                    className="group relative aspect-square w-full overflow-hidden rounded-xl bg-black/50 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <SmartImage
                      src={project.imageSrc}
                      alt={project.title}
                      className="h-full w-full object-cover opacity-85 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="truncate text-sm font-semibold text-white">{project.title}</p>
                      {project.description && (
                        <p className="line-clamp-2 text-xs text-white/80">{project.description}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Gallery */}
          <section className="mt-9">
            <h2 className="mb-4 text-lg font-semibold text-slate-200">
              Gallery ({galleryItems.length})
            </h2>
            {galleryItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">
                No gallery items yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {galleryItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedImage(item)}
                    className="group relative aspect-square w-full overflow-hidden rounded-xl bg-black/50 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <SmartImage
                      src={item.imageSrc}
                      alt={item.title}
                      className="h-full w-full object-cover opacity-85 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-2">
                      <p className="truncate text-xs font-semibold text-white">{item.title}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Gallery image viewer */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-slate-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{selectedImage.title}</p>
                <p className="truncate text-xs text-slate-400">{selectedImage.description}</p>
                <div className="mt-1">
                  <UserChip
                    email={selectedImage.ownerEmail}
                    name={name}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                aria-label="Close image"
                className="shrink-0 rounded-full bg-white/10 p-2 text-slate-200 transition hover:bg-white/20"
              >
                <FaTimes />
              </button>
            </div>
            <SmartImage
              src={selectedImage.imageSrc}
              alt={selectedImage.title}
              className="max-h-[75vh] w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
