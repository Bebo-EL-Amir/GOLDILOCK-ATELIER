// Service to manage real-time user-to-user chat storage and synchronization

const CHAT_STORAGE_KEY = 'artspace_real_chat_messages';
const LAST_CONTACT_STORAGE_KEY = 'artspace_chat_last_contact';
const READ_STATE_STORAGE_KEY = 'artspace_chat_read_state';
const FRIEND_REQUESTS_STORAGE_KEY = 'artspace_friend_requests';
const CHANNEL_NAME = 'artspace_live_chat_channel';
const CHAT_UPDATE_EVENT = 'artspace_chat_updated';

// Normalize email for conversation keys
export const normalizeEmail = (email) => {
  return (email || '').toLowerCase().trim();
};

// Notify other tabs/windows about a change
const broadcastUpdate = (payload) => {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    }
  } catch (err) {
    console.error('BroadcastChannel error:', err);
  }
};

// Notify the current tab too — storage events only fire in other tabs
const notifyLocalUpdate = (payload) => {
  try {
    window.dispatchEvent(new CustomEvent(CHAT_UPDATE_EVENT, { detail: payload }));
  } catch (err) {
    console.error('Local chat update error:', err);
  }
};

// Generate a deterministic conversation ID for any pair of users
export const getConversationId = (email1, email2) => {
  if (!email1 || !email2) return '';
  const u1 = normalizeEmail(email1);
  const u2 = normalizeEmail(email2);
  const sorted = [u1, u2].sort();
  return `conv_${sorted[0]}___${sorted[1]}`;
};

// Remember which conversation each account was last viewing, so switching
// accounts and switching back reopens the same chat instead of the first contact
export const getLastContactEmail = (userEmail) => {
  const key = normalizeEmail(userEmail);
  if (!key) return '';
  try {
    const data = localStorage.getItem(LAST_CONTACT_STORAGE_KEY);
    const map = data ? JSON.parse(data) : {};
    return map[key] || '';
  } catch (err) {
    console.error('Failed to load last selected contact:', err);
    return '';
  }
};

export const setLastContactEmail = (userEmail, contactEmail) => {
  const key = normalizeEmail(userEmail);
  if (!key) return;
  try {
    const data = localStorage.getItem(LAST_CONTACT_STORAGE_KEY);
    const map = data ? JSON.parse(data) : {};
    if (contactEmail) {
      map[key] = normalizeEmail(contactEmail);
    } else {
      delete map[key];
    }
    localStorage.setItem(LAST_CONTACT_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.error('Failed to save last selected contact:', err);
  }
};

// Retrieve all messages dictionary from localStorage
export const getAllConversations = () => {
  try {
    const data = localStorage.getItem(CHAT_STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (err) {
    console.error('Failed to load chats from localStorage:', err);
    return {};
  }
};

// Get messages for a specific pair of users
export const getMessagesBetween = (email1, email2) => {
  const convId = getConversationId(email1, email2);
  if (!convId) return [];
  const all = getAllConversations();
  return [...(all[convId] || [])].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
};

// ---------------------------------------------------------------------------
// Unread tracking
// For every account we store the timestamp of the last message it has actually
// seen with each contact. Any newer message sent BY the contact is unread.
// ---------------------------------------------------------------------------

export const getAllReadStates = () => {
  try {
    const data = localStorage.getItem(READ_STATE_STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (err) {
    console.error('Failed to load read states:', err);
    return {};
  }
};

export const getLastReadTimestamp = (userEmail, contactEmail) => {
  const reader = normalizeEmail(userEmail);
  const contact = normalizeEmail(contactEmail);
  if (!reader || !contact) return 0;

  const all = getAllReadStates();
  return all[reader]?.[contact] || 0;
};

// Mark every message up to `timestamp` as seen. Returns true only when the
// stored timestamp actually advanced, so callers can broadcast safely without
// creating update loops between tabs.
export const markConversationRead = (userEmail, contactEmail, timestamp = Date.now()) => {
  const reader = normalizeEmail(userEmail);
  const contact = normalizeEmail(contactEmail);
  if (!reader || !contact) return false;

  const all = getAllReadStates();
  const current = all[reader]?.[contact] || 0;
  if (timestamp <= current) return false;

  all[reader] = { ...(all[reader] || {}), [contact]: timestamp };

  try {
    localStorage.setItem(READ_STATE_STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    console.error('Failed to save read state:', err);
    return false;
  }

  const payload = {
    type: 'READ_STATE_CHANGE',
    readerEmail: reader,
    contactEmail: contact,
    timestamp,
  };
  broadcastUpdate(payload);
  notifyLocalUpdate(payload);
  return true;
};

// Number of messages this contact sent that the user has not seen yet
export const getUnreadCount = (userEmail, contactEmail) => {
  const reader = normalizeEmail(userEmail);
  if (!reader || !contactEmail) return 0;

  const lastRead = getLastReadTimestamp(reader, contactEmail);
  return getMessagesBetween(reader, contactEmail).filter(
    (msg) => normalizeEmail(msg.senderEmail) !== reader && (msg.timestamp || 0) > lastRead
  ).length;
};

// Unread totals for a whole contact list
export const getUnreadSummary = (userEmail, contactEmails = []) => {
  const byContact = {};
  let chats = 0;
  let messages = 0;

  (contactEmails || []).forEach((email) => {
    const count = getUnreadCount(userEmail, email);
    if (count > 0) {
      byContact[normalizeEmail(email)] = count;
      chats += 1;
      messages += count;
    }
  });

  return { chats, messages, byContact };
};

// ---------------------------------------------------------------------------
// Friend requests
// One record is kept per pair: accepted = friends, pending = a request that
// the receiver can accept/reject. Rejected pairs can send a new request later.
// ---------------------------------------------------------------------------

export const getAllFriendRequests = () => {
  try {
    const data = localStorage.getItem(FRIEND_REQUESTS_STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to load friend requests:', err);
    return [];
  }
};

const saveFriendRequests = (requests) => {
  try {
    localStorage.setItem(FRIEND_REQUESTS_STORAGE_KEY, JSON.stringify(requests));
    return true;
  } catch (err) {
    console.error('Failed to save friend requests:', err);
    return false;
  }
};

const findRequestForPair = (requests, email1, email2) => {
  const a = normalizeEmail(email1);
  const b = normalizeEmail(email2);

  return (
    requests.find((req) => {
      const from = normalizeEmail(req.fromEmail);
      const to = normalizeEmail(req.toEmail);
      return (from === a && to === b) || (from === b && to === a);
    }) || null
  );
};

// 'friends' | 'outgoing' | 'incoming' | 'none'
export const getFriendStatus = (userEmail, otherEmail) => {
  const user = normalizeEmail(userEmail);
  const other = normalizeEmail(otherEmail);
  if (!user || !other || user === other) return 'none';

  const request = findRequestForPair(getAllFriendRequests(), user, other);
  if (!request) return 'none';
  if (request.status === 'accepted') return 'friends';
  if (request.status === 'pending') {
    return normalizeEmail(request.fromEmail) === user ? 'outgoing' : 'incoming';
  }
  return 'none';
};

// Emails of all accepted friends
export const getFriends = (userEmail) => {
  const user = normalizeEmail(userEmail);
  if (!user) return [];

  return getAllFriendRequests()
    .filter((req) => req.status === 'accepted')
    .filter(
      (req) =>
        normalizeEmail(req.fromEmail) === user || normalizeEmail(req.toEmail) === user
    )
    .map((req) =>
      normalizeEmail(req.fromEmail) === user
        ? normalizeEmail(req.toEmail)
        : normalizeEmail(req.fromEmail)
    );
};

export const getIncomingFriendRequests = (userEmail) => {
  const user = normalizeEmail(userEmail);
  if (!user) return [];

  return getAllFriendRequests().filter(
    (req) => req.status === 'pending' && normalizeEmail(req.toEmail) === user
  );
};

export const getOutgoingFriendRequests = (userEmail) => {
  const user = normalizeEmail(userEmail);
  if (!user) return [];

  return getAllFriendRequests().filter(
    (req) => req.status === 'pending' && normalizeEmail(req.fromEmail) === user
  );
};

export const sendFriendRequest = (fromUser, toEmail) => {
  const from = normalizeEmail(fromUser?.email);
  const to = normalizeEmail(toEmail);
  if (!from || !to || from === to) return { ok: false, reason: 'invalid' };

  const requests = getAllFriendRequests();
  const existing = findRequestForPair(requests, from, to);

  if (existing?.status === 'accepted') {
    return { ok: false, reason: 'already-friends' };
  }

  if (existing?.status === 'pending') {
    return {
      ok: false,
      reason:
        normalizeEmail(existing.fromEmail) === from ? 'already-sent' : 'incoming-pending',
    };
  }

  const now = Date.now();
  let request;

  if (existing) {
    // Reuse a rejected request so every pair keeps a single record
    request = existing;
    request.fromEmail = from;
    request.fromName = fromUser.name || from;
    request.fromAvatar = fromUser.avatar || '';
    request.toEmail = to;
    request.status = 'pending';
    request.createdAt = now;
    request.respondedAt = null;
  } else {
    request = {
      id: `req_${now}_${Math.random().toString(36).substring(2, 7)}`,
      fromEmail: from,
      fromName: fromUser.name || from,
      fromAvatar: fromUser.avatar || '',
      toEmail: to,
      status: 'pending',
      createdAt: now,
      respondedAt: null,
    };
    requests.push(request);
  }

  if (!saveFriendRequests(requests)) return { ok: false, reason: 'storage-error' };

  const payload = { type: 'FRIEND_REQUESTS_CHANGE', action: 'sent', request };
  broadcastUpdate(payload);
  notifyLocalUpdate(payload);

  return { ok: true, request };
};

export const respondToFriendRequest = (requestId, userEmail, response) => {
  const user = normalizeEmail(userEmail);
  if (!user || (response !== 'accepted' && response !== 'rejected')) return false;

  const requests = getAllFriendRequests();
  const request = requests.find((req) => req.id === requestId);
  if (!request || request.status !== 'pending') return false;
  if (normalizeEmail(request.toEmail) !== user) return false;

  request.status = response;
  request.respondedAt = Date.now();

  if (!saveFriendRequests(requests)) return false;

  const payload = { type: 'FRIEND_REQUESTS_CHANGE', action: response, request };
  broadcastUpdate(payload);
  notifyLocalUpdate(payload);

  return true;
};

// Save a new message sent by a real user
export const sendRealMessage = (sender, receiverEmail, text) => {
  if (!sender || !sender.email || !receiverEmail || !text.trim()) {
    return null;
  }

  const convId = getConversationId(sender.email, receiverEmail);

  const now = new Date();
  const newMsg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    senderEmail: normalizeEmail(sender.email),
    senderName: sender.name || sender.email.split('@')[0],
    senderAvatar: sender.avatar,
    receiverEmail: normalizeEmail(receiverEmail),
    text: text.trim(),
    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    timestamp: now.getTime(),
  };

  // Re-read right before writing so a message sent from another tab is never lost
  const all = getAllConversations();
  const updatedList = [...(all[convId] || []), newMsg].sort(
    (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
  );
  all[convId] = updatedList;

  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    console.error('Failed to save message to localStorage:', err);
  }

  // Broadcast to other open tabs / windows in real-time
  const payload = {
    type: 'NEW_MESSAGE',
    convId,
    message: newMsg,
  };
  broadcastUpdate(payload);
  notifyLocalUpdate(payload);

  return newMsg;
};

// Clear chat history between two users
export const clearChatBetween = (email1, email2) => {
  const convId = getConversationId(email1, email2);
  if (!convId) return;

  const all = getAllConversations();
  delete all[convId];

  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    console.error('Failed to clear chat:', err);
  }

  const payload = {
    type: 'CLEAR_CHAT',
    convId,
  };
  broadcastUpdate(payload);
  notifyLocalUpdate(payload);
};

// Subscribe to real-time chat updates (storage events and BroadcastChannel)
export const subscribeToChatUpdates = (onUpdate) => {
  let channel = null;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event && event.data) {
          onUpdate(event.data);
        }
      };
    }
  } catch (err) {
    console.error('Error creating BroadcastChannel:', err);
  }

  // Also listen to storage events across tabs (messages, read state, friends)
  const handleStorage = (event) => {
    if (
      event.key === CHAT_STORAGE_KEY ||
      event.key === READ_STATE_STORAGE_KEY ||
      event.key === FRIEND_REQUESTS_STORAGE_KEY
    ) {
      onUpdate({ type: 'STORAGE_CHANGE' });
    }
  };
  window.addEventListener('storage', handleStorage);

  // Same-tab updates (e.g. a conversation was just marked as read)
  const handleLocalUpdate = (event) => {
    onUpdate(event.detail || { type: 'LOCAL_UPDATE' });
  };
  window.addEventListener(CHAT_UPDATE_EVENT, handleLocalUpdate);

  return () => {
    if (channel) {
      try {
        channel.close();
      } catch (err) {
        console.error('Error closing BroadcastChannel:', err);
      }
    }
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(CHAT_UPDATE_EVENT, handleLocalUpdate);
  };
};
