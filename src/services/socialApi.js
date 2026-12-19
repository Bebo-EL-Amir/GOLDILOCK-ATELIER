// Social interactions: likes, views and follows
// ─────────────────────────────────────────────────────────────────────────────
// localStorage-backed mock API, same pattern as cardsApi / chatService:
//   likes   → { [projectId]: [email, ...] }
//   views   → { [projectId]: number }
//   follows → { [followerEmail]: [email, ...] }
// Swap these functions for real fetch() calls once a backend exists.
// ─────────────────────────────────────────────────────────────────────────────

const LIKES_KEY = 'artspace_project_likes';
const VIEWS_KEY = 'artspace_project_views';
const FOLLOWS_KEY = 'artspace_following';
const UPDATE_EVENT = 'artspace_social_updated';
const CHANNEL_NAME = 'artspace_social_channel';

export const normalizeEmail = (email) => (email || '').toLowerCase().trim();
const projectKey = (id) => String(id ?? '');

function read(key, fallback) {
  try {
    const data = localStorage.getItem(key);
    const parsed = data ? JSON.parse(data) : fallback;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : fallback;
  } catch (err) {
    console.error(`[socialApi] Failed to read ${key}:`, err);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`[socialApi] Failed to write ${key}:`, err);
  }
}

function broadcast(type, payload = {}) {
  const message = { type, ...payload };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(message);
      channel.close();
    }
  } catch (err) {
    console.error('[socialApi] BroadcastChannel error:', err);
  }
  try {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: message }));
  } catch (err) {
    console.error('[socialApi] Local update error:', err);
  }
}

// ── Likes ────────────────────────────────────────────────────────────────────

export function getLikeEmails(projectId) {
  const stored = read(LIKES_KEY, {})[projectKey(projectId)];
  return Array.isArray(stored) ? [...stored] : [];
}

/** Like / unlike as the signed-in user. Returns the new state. */
export function toggleLike(projectId, user) {
  const email = normalizeEmail(user?.email);
  if (!email) throw new Error('Sign in to like a project');

  const key = projectKey(projectId);
  const all = read(LIKES_KEY, {});
  const emails = Array.isArray(all[key]) ? [...all[key]] : [];

  const liked = !emails.includes(email);
  all[key] = liked ? [...emails, email] : emails.filter((e) => normalizeEmail(e) !== email);
  write(LIKES_KEY, all);

  broadcast('LIKE_CHANGE', { projectId: key });
  return { liked, count: all[key].length };
}

// ── Views ────────────────────────────────────────────────────────────────────

export function getViews(projectId) {
  const value = read(VIEWS_KEY, {})[projectKey(projectId)];
  return Number(value) || 0;
}

/** Count one project open. Returns the new total. */
export function recordView(projectId) {
  const key = projectKey(projectId);
  const all = read(VIEWS_KEY, {});
  const count = (Number(all[key]) || 0) + 1;
  all[key] = count;
  write(VIEWS_KEY, all);

  broadcast('VIEW_CHANGE', { projectId: key });
  return count;
}

// ── Follows ──────────────────────────────────────────────────────────────────

export function getFollowing(userEmail) {
  const stored = read(FOLLOWS_KEY, {})[normalizeEmail(userEmail)];
  return Array.isArray(stored) ? [...stored] : [];
}

export function getFollowers(targetEmail) {
  const target = normalizeEmail(targetEmail);
  if (!target) return [];
  const all = read(FOLLOWS_KEY, {});
  return Object.entries(all)
    .filter(([, targets]) =>
      Array.isArray(targets) &&
      targets.some((email) => normalizeEmail(email) === target)
    )
    .map(([followerEmail]) => followerEmail);
}

export function isFollowing(userEmail, targetEmail) {
  return getFollowing(userEmail).some(
    (email) => normalizeEmail(email) === normalizeEmail(targetEmail)
  );
}

/** Follow / unfollow a user. Returns true when now following. */
export function toggleFollow(userEmail, targetEmail) {
  const follower = normalizeEmail(userEmail);
  const target = normalizeEmail(targetEmail);
  if (!follower) throw new Error('Sign in to follow a user');
  if (!target || follower === target) throw new Error('You cannot follow yourself');

  const all = read(FOLLOWS_KEY, {});
  const current = Array.isArray(all[follower]) ? [...all[follower]] : [];
  const following = !current.some((email) => normalizeEmail(email) === target);
  all[follower] = following
    ? [...current, target]
    : current.filter((email) => normalizeEmail(email) !== target);
  write(FOLLOWS_KEY, all);

  broadcast('FOLLOW_CHANGE', { followerEmail: follower, targetEmail: target });
  return following;
}

/** Followed users' items first (newest of them at the top), others keep their order. */
export function sortByFollowing(items, following = []) {
  const followed = new Set((following || []).map(normalizeEmail));
  const isFromFollowed = (item) => followed.has(normalizeEmail(item?.ownerEmail));
  const newestFirst = (a, b) =>
    new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime();

  return [
    ...(items || []).filter(isFromFollowed).sort(newestFirst),
    ...(items || []).filter((item) => !isFromFollowed(item)),
  ];
}

// ── Real-time sync ───────────────────────────────────────────────────────────

export function subscribeToSocialUpdates(onUpdate) {
  let channel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event?.data) onUpdate(event.data);
      };
    }
  } catch (err) {
    console.error('[socialApi] BroadcastChannel error:', err);
  }

  const handleStorage = (event) => {
    if ([LIKES_KEY, VIEWS_KEY, FOLLOWS_KEY].includes(event.key)) {
      onUpdate({ type: 'STORAGE_CHANGE' });
    }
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
      console.error('[socialApi] Failed to close channel:', err);
    }
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(UPDATE_EVENT, handleLocal);
  };
}
