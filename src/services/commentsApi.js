// Project comments API layer
// ─────────────────────────────────────────────────────────────────────────────
// Same approach as cardsApi / chatService: localStorage is the mock "server"
// so comments survive refreshes and stay in sync across tabs of this browser.
// Replace these functions with real fetch() calls when a backend is available.
// ─────────────────────────────────────────────────────────────────────────────

const COMMENTS_STORAGE_KEY = 'artspace_project_comments';
const UPDATE_EVENT = 'artspace_comments_updated';
const CHANNEL_NAME = 'artspace_comments_channel';

const projectKey = (projectId) => String(projectId ?? '');
const normalizeEmail = (email) => (email || '').toLowerCase().trim();
const byNewest = (a, b) => (b.timestamp || 0) - (a.timestamp || 0);

function readAll() {
  try {
    const data = localStorage.getItem(COMMENTS_STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    console.error('[commentsApi] Failed to load comments:', err);
    return {};
  }
}

function writeAll(all) {
  try {
    localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    console.error('[commentsApi] Failed to save comments:', err);
  }
}

// Let other open tabs (and the current one) know that comments changed.
function broadcast(projectId) {
  const payload = { type: 'COMMENTS_CHANGE', projectId: projectKey(projectId) };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    }
  } catch (err) {
    console.error('[commentsApi] BroadcastChannel error:', err);
  }
  try {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: payload }));
  } catch (err) {
    console.error('[commentsApi] Local update error:', err);
  }
}

/** Comments for one project, newest first. */
export function getComments(projectId) {
  const list = readAll()[projectKey(projectId)];
  return (Array.isArray(list) ? [...list] : []).sort(byNewest);
}

/** Post a comment as the signed-in user. */
export function addComment(projectId, user, text) {
  const cleanText = (text || '').trim();
  if (!cleanText) throw new Error('Comment cannot be empty');
  if (!user?.email) throw new Error('You must be signed in to comment');

  const now = Date.now();
  const comment = {
    id: `cmt_${now}_${Math.random().toString(36).slice(2, 7)}`,
    projectId: projectKey(projectId),
    authorEmail: normalizeEmail(user.email),
    authorName: (user.name || user.email.split('@')[0]).trim(),
    authorAvatar: user.avatar || '',
    text: cleanText,
    timestamp: now,
    createdAt: new Date(now).toISOString(),
  };

  const key = projectKey(projectId);
  const all = readAll();
  const existing = Array.isArray(all[key]) ? all[key] : [];
  all[key] = [...existing, comment].sort(byNewest);
  writeAll(all);
  broadcast(key);
  return comment;
}

/** Delete any comment on a project — only the project owner is allowed. */
export function deleteComment(projectId, commentId, callerEmail, ownerEmail) {
  const caller = normalizeEmail(callerEmail);
  const owner = normalizeEmail(ownerEmail);
  if (!caller) throw new Error('You must be signed in');
  if (!owner || caller !== owner) {
    throw new Error('Only the project owner can delete comments');
  }

  const key = projectKey(projectId);
  const all = readAll();
  const list = Array.isArray(all[key]) ? all[key] : [];
  if (!list.some((c) => String(c.id) === String(commentId))) {
    throw new Error('Comment not found');
  }

  all[key] = list.filter((c) => String(c.id) !== String(commentId));
  writeAll(all);
  broadcast(key);
}

/** Subscribe to comment changes in this tab and in other tabs. */
export function subscribeToCommentUpdates(onUpdate) {
  let channel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event?.data) onUpdate(event.data);
      };
    }
  } catch (err) {
    console.error('[commentsApi] BroadcastChannel error:', err);
  }

  const handleStorage = (event) => {
    if (event.key === COMMENTS_STORAGE_KEY) onUpdate({ type: 'STORAGE_CHANGE' });
  };
  const handleLocal = (event) => {
    onUpdate(event.detail || { type: 'LOCAL_UPDATE' });
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(UPDATE_EVENT, handleLocal);

  return () => {
    try {
      channel?.close();
    } catch (err) {
      console.error('[commentsApi] Failed to close channel:', err);
    }
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(UPDATE_EVENT, handleLocal);
  };
}
