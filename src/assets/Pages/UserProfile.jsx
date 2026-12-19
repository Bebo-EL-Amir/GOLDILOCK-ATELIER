import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FaArrowLeft,
  FaBriefcase,
  FaCheck,
  FaEdit,
  FaEye,
  FaFacebook,
  FaImages,
  FaInstagram,
  FaLinkedin,
  FaSave,
  FaTimes,
  FaUpload,
  FaUser,
  FaUserPlus,
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import useFollowing from '../../hooks/useFollowing';
import { fetchCards, isGalleryCard, isProjectCard } from '../../services/cardsApi';
import {
  getFollowers,
  getFollowing,
  getViews,
  normalizeEmail,
  toggleFollow,
} from '../../services/socialApi';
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
  const { user, allUsers, updateUserAvatar, updateUserCover, updateUserProfile } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const following = useFollowing(user?.email);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [, setSocialTick] = useState(0);
  const [editingBio, setEditingBio] = useState(false);
  const [bioForm, setBioForm] = useState({
    aboutMe: '',
    workExperience: '',
    instagramUrl: '',
    linkedinUrl: '',
    facebookUrl: '',
  });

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
    const onSocialUpdate = () => setSocialTick((t) => t + 1);
    window.addEventListener('artspace_cards_updated', load);
    window.addEventListener('artspace_social_updated', onSocialUpdate);
    return () => {
      active = false;
      window.removeEventListener('artspace_cards_updated', load);
      window.removeEventListener('artspace_social_updated', onSocialUpdate);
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
  const totalProjectViews = projects.reduce((sum, p) => sum + getViews(p.id), 0);
  const followersCount = getFollowers(email).length;
  const followingCount = getFollowing(email).length;

  const aboutMe = registered?.aboutMe || '';
  const workExperience = registered?.workExperience || '';
  const instagramUrl = registered?.instagramUrl || '';
  const linkedinUrl = registered?.linkedinUrl || '';
  const facebookUrl = registered?.facebookUrl || '';

  const normalizeExternalUrl = (url) => {
    const trimmed = (url || '').trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const startEditingBio = () => {
    setBioForm({
      aboutMe,
      workExperience,
      instagramUrl,
      linkedinUrl,
      facebookUrl,
    });
    setEditingBio(true);
  };

  const handleSaveBio = (e) => {
    e.preventDefault();
    if (!updateUserProfile(user.email, {
      aboutMe: bioForm.aboutMe.trim(),
      workExperience: bioForm.workExperience.trim(),
      instagramUrl: bioForm.instagramUrl.trim(),
      linkedinUrl: bioForm.linkedinUrl.trim(),
      facebookUrl: bioForm.facebookUrl.trim(),
    })) {
      toast.error('Failed to save profile details');
      return;
    }
    setEditingBio(false);
    toast.success('Profile details updated');
  };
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
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-xl backdrop-blur-md">
        {/* Background cover photo filling the entire header box */}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#38A1C7]/30 via-[#1288e2]/20 to-amber-400/10">
          {cover && (
            <>
              <img
                src={cover}
                alt="Profile cover"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-slate-950/60" />
            </>
          )}
        </div>

        {isMe && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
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

        <div className="relative z-10 flex flex-wrap items-center gap-5 p-5 pt-12 sm:p-7 sm:pt-12">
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
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center">
          <p className="text-2xl font-bold text-white">{projects.length}</p>
          <p className="text-xs text-slate-400">Projects</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center">
          <p className="text-2xl font-bold text-white">{galleryItems.length}</p>
          <p className="text-xs text-slate-400">Gallery</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 text-2xl font-bold text-white">
            <FaEye className="text-base text-amber-300" />
            {totalProjectViews}
          </p>
          <p className="text-xs text-slate-400">Project Views</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center">
          <p className="text-2xl font-bold text-white">{followersCount}</p>
          <p className="text-xs text-slate-400">Followers</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center sm:col-span-1">
          <p className="text-2xl font-bold text-white">{followingCount}</p>
          <p className="text-xs text-slate-400">Following</p>
        </div>
      </div>

      {/* About Me, Work Experience & Social Links */}
      <section className="mt-5 rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Profile Details</h2>
          {isMe && !editingBio && (
            <button
              type="button"
              onClick={startEditingBio}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:bg-amber-400/15 hover:text-amber-200"
            >
              <FaEdit className="text-xs" /> Edit Details
            </button>
          )}
        </div>

        {editingBio ? (
          <form onSubmit={handleSaveBio} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <FaUser className="text-amber-300" /> About Me
                </label>
                <textarea
                  rows={4}
                  value={bioForm.aboutMe}
                  onChange={(e) => setBioForm((f) => ({ ...f, aboutMe: e.target.value }))}
                  placeholder="Write a short bio about yourself..."
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <FaBriefcase className="text-amber-300" /> Work Experience
                </label>
                <textarea
                  rows={4}
                  value={bioForm.workExperience}
                  onChange={(e) => setBioForm((f) => ({ ...f, workExperience: e.target.value }))}
                  placeholder="Share your work experience, roles, or studios..."
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <FaInstagram className="text-pink-400" /> Instagram Link
                </label>
                <input
                  type="text"
                  value={bioForm.instagramUrl}
                  onChange={(e) => setBioForm((f) => ({ ...f, instagramUrl: e.target.value }))}
                  placeholder="https://instagram.com/username"
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <FaLinkedin className="text-sky-400" /> LinkedIn Link
                </label>
                <input
                  type="text"
                  value={bioForm.linkedinUrl}
                  onChange={(e) => setBioForm((f) => ({ ...f, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <FaFacebook className="text-blue-400" /> Facebook Link
                </label>
                <input
                  type="text"
                  value={bioForm.facebookUrl}
                  onChange={(e) => setBioForm((f) => ({ ...f, facebookUrl: e.target.value }))}
                  placeholder="https://facebook.com/username"
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBio(false)}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <FaSave /> Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-300">
                  <FaUser /> About Me
                </h3>
                <p className="whitespace-pre-line text-sm text-slate-200">
                  {aboutMe || 'No bio added yet.'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-300">
                  <FaBriefcase /> Work Experience
                </h3>
                <p className="whitespace-pre-line text-sm text-slate-200">
                  {workExperience || 'No work experience added yet.'}
                </p>
              </div>
            </div>

            {(instagramUrl || linkedinUrl || facebookUrl) && (
              <div className="flex flex-wrap items-center gap-3">
                {instagramUrl && (
                  <a
                    href={normalizeExternalUrl(instagramUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-pink-400/30 bg-pink-500/10 px-4 py-2 text-xs font-medium text-pink-200 transition hover:bg-pink-500/20"
                  >
                    <FaInstagram className="text-sm text-pink-400" /> Instagram
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={normalizeExternalUrl(linkedinUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20"
                  >
                    <FaLinkedin className="text-sm text-sky-400" /> LinkedIn
                  </a>
                )}
                {facebookUrl && (
                  <a
                    href={normalizeExternalUrl(facebookUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-xs font-medium text-blue-200 transition hover:bg-blue-500/20"
                  >
                    <FaFacebook className="text-sm text-blue-400" /> Facebook
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </section>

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
