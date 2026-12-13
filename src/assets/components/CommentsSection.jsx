import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FaRegCommentDots, FaTrash } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import {
  addComment,
  deleteComment,
  getComments,
  subscribeToCommentUpdates,
} from '../../services/commentsApi';

const normalizeEmail = (email) => (email || '').toLowerCase().trim();

function timeAgo(timestamp) {
  const ts = Number(timestamp) || 0;
  if (!ts) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

function Avatar({ name, src }) {
  const [failed, setFailed] = useState(false);
  const initial = (name || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-amber-400/15 ring-1 ring-white/10">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-bold text-amber-300">
          {initial}
        </div>
      )}
    </div>
  );
}

export default function CommentsSection({ projectId, ownerEmail }) {
  const { user, allUsers } = useAuth();
  const [comments, setComments] = useState(() => getComments(projectId));
  const [loadedFor, setLoadedFor] = useState(projectId);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const isOwner =
    !!user?.email &&
    !!ownerEmail &&
    normalizeEmail(user.email) === normalizeEmail(ownerEmail);

  // Reload when navigating to a different project without unmounting.
  if (loadedFor !== projectId) {
    setLoadedFor(projectId);
    setComments(getComments(projectId));
  }

  const reload = useCallback(() => {
    setComments(getComments(projectId));
  }, [projectId]);

  useEffect(() => {
    return subscribeToCommentUpdates((payload) => {
      if (!payload?.projectId || String(payload.projectId) === String(projectId)) {
        reload();
      }
    });
  }, [projectId, reload]);

  const resolveAuthor = (comment) => {
    const registered = allUsers.find(
      (u) => normalizeEmail(u.email) === normalizeEmail(comment.authorEmail)
    );
    return {
      name: registered?.name || comment.authorName || comment.authorEmail.split('@')[0],
      avatar: registered?.avatar || comment.authorAvatar,
    };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!user) {
      toast.error('Sign in to leave a comment');
      return;
    }
    if (!text.trim()) return;

    setSubmitting(true);
    try {
      addComment(projectId, user, text);
      reload();
      setText('');
      toast.success('Comment posted');
    } catch (err) {
      toast.error(err?.message || 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (comment) => {
    if (!isOwner) {
      toast.error('Only the project owner can delete comments');
      return;
    }

    setBusyId(comment.id);
    try {
      deleteComment(projectId, comment.id, user.email, ownerEmail);
      reload();
      toast.success('Comment deleted');
    } catch (err) {
      toast.error(err?.message || 'Failed to delete comment');
    } finally {
      setBusyId(null);
    }
  };

  const myAvatar = allUsers.find(
    (u) => normalizeEmail(u.email) === normalizeEmail(user?.email)
  )?.avatar;

  return (
    <section className="mt-8 rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-xl backdrop-blur-md sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-100">
          <FaRegCommentDots className="text-amber-400" />
          Comments
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-slate-300">
            {comments.length}
          </span>
        </h2>
        {isOwner && (
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-300">
            You own this project · you can delete comments
          </span>
        )}
      </div>

      {user ? (
        <form onSubmit={handleSubmit} className="mb-6 flex gap-3">
          <Avatar name={user.name || user.email} src={myAvatar || user.avatar} />
          <div className="min-w-0 flex-1">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="Write a comment..."
              className="w-full resize-none rounded-xl border border-white/15 bg-white/5 p-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-400/60"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting || !text.trim()}
                className="rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? 'Posting...' : 'Post comment'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-6 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-400">
          <Link
            to="/login"
            className="font-medium text-amber-300 underline underline-offset-2 transition hover:text-amber-200"
          >
            Sign in
          </Link>{' '}
          to leave a comment.
        </div>
      )}

      {comments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">
          No comments yet. Be the first to share your thoughts.
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => {
            const author = resolveAuthor(comment);
            return (
              <li
                key={comment.id}
                className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 sm:p-4"
              >
                <Avatar name={author.name} src={author.avatar} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold text-slate-100">
                      {author.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      {timeAgo(comment.timestamp)}
                    </span>
                    {normalizeEmail(comment.authorEmail) ===
                      normalizeEmail(ownerEmail) && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        Owner
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
                    {comment.text}
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => handleDelete(comment)}
                    disabled={busyId === comment.id}
                    title="Delete comment"
                    aria-label="Delete comment"
                    className="h-8 w-8 shrink-0 rounded-lg text-slate-500 transition hover:bg-red-500/15 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FaTrash className="mx-auto text-xs" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
