import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FaEye, FaHeart, FaRegHeart } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import {
  getLikeEmails,
  getViews,
  normalizeEmail,
  recordView,
  subscribeToSocialUpdates,
  toggleLike,
} from '../../services/socialApi';

/** Like button + view counter shared by project and gallery details. */
export default function SocialStats({ itemId }) {
  const { user } = useAuth();
  const viewer = normalizeEmail(user?.email);
  const recordedIdRef = useRef(null);
  const [views, setViews] = useState(() => getViews(itemId));
  const [likeInfo, setLikeInfo] = useState(() => ({
    id: itemId,
    viewer,
    emails: getLikeEmails(itemId),
  }));

  // One view per open (initial load included). The ref guard prevents
  // StrictMode's double effect run from counting the same visit twice.
  useEffect(() => {
    if (recordedIdRef.current === itemId) return;
    recordedIdRef.current = itemId;
    const count = recordView(itemId);
    queueMicrotask(() => setViews(count));
  }, [itemId]);

  if (likeInfo.id !== itemId || likeInfo.viewer !== viewer) {
    setLikeInfo({ id: itemId, viewer, emails: getLikeEmails(itemId) });
  }

  useEffect(() => {
    return subscribeToSocialUpdates((payload) => {
      if (String(payload?.projectId) !== String(itemId)) return;
      if (payload.type === 'LIKE_CHANGE') {
        setLikeInfo((prev) => ({ ...prev, emails: getLikeEmails(itemId) }));
      }
      if (payload.type === 'VIEW_CHANGE') {
        setViews(getViews(itemId));
      }
    });
  }, [itemId]);

  const liked = likeInfo.emails.some(
    (email) => normalizeEmail(email) === viewer
  );

  const handleLike = () => {
    try {
      toggleLike(itemId, user);
      setLikeInfo((prev) => ({ ...prev, emails: getLikeEmails(itemId) }));
    } catch (err) {
      toast.error(err?.message || 'Failed to update like');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <button
        type="button"
        onClick={handleLike}
        aria-label={liked ? 'Unlike' : 'Like'}
        title={liked ? 'Unlike' : 'Like this'}
        className={`group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition ${
          liked
            ? 'border-red-500/50 bg-red-500/15 text-red-100'
            : 'border-white/15 bg-white/5 text-slate-300 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200'
        }`}
      >
        {liked ? (
          <FaHeart className="text-base text-red-500 drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
        ) : (
          <FaRegHeart className="text-base text-slate-400 transition group-hover:text-red-400" />
        )}
        <span className="text-sm font-semibold tabular-nums">
          {likeInfo.emails.length}
        </span>
        <span className="text-xs font-medium">{liked ? 'Liked' : 'Like'}</span>
      </button>

      <div
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-slate-200"
        title="Views"
      >
        <FaEye className="text-base text-slate-300" />
        <span className="text-sm font-semibold tabular-nums">{views}</span>
        <span className="text-xs text-slate-400">views</span>
      </div>
    </div>
  );
}
