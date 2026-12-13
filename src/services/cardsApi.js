// Cards API layer
// ─────────────────────────────────────────────────────────────────────────────
// Dual-write strategy:
//   • localStorage  → instant, works offline, shared across tabs on same device
//   • mockApiStore  → in-memory "server" (simulates a real REST API response)
//
// When a real backend is ready, replace mockApiStore operations with fetch()
// calls and keep the localStorage layer as a cache / offline fallback.
// ─────────────────────────────────────────────────────────────────────────────

const LS_KEY = 'artspace_user_cards';
const DELAY = 300; // simulated network latency (ms)

export const CARD_TYPE_GALLERY = 'gallery';
export const CARD_TYPE_PROJECT = 'project';

// Gallery items are stored with type: 'gallery'. Everything else (including
// older cards created before the type existed) belongs to the Projects page.
export const isGalleryCard = (card) => card?.type === CARD_TYPE_GALLERY;
export const isProjectCard = (card) => !isGalleryCard(card);

// ── In-memory "API" store (initialised from localStorage on load) ─────────────
let _apiStore = _loadFromStorage();

function _loadFromStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function _saveToStorage(cards) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(cards));
  } catch (err) {
    console.error('[cardsApi] localStorage write failed:', err);
  }
}

/** Persist to both stores and fire the update event so CardHome reloads. */
function _commit(cards) {
  _apiStore = cards;
  _saveToStorage(cards);
  window.dispatchEvent(new CustomEvent('artspace_cards_updated'));
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (c) => ({ ...c });

// ── Public API ────────────────────────────────────────────────────────────────

/** Returns all cards (from the in-memory API store). */
export async function fetchCards() {
  await delay(DELAY);
  return _apiStore.map(clone);
}

/** Returns a single card by id. */
export async function fetchCardById(id) {
  await delay(DELAY / 2);
  const card = _apiStore.find((c) => String(c.id) === String(id));
  if (!card) throw new Error(`Card ${id} not found`);
  return clone(card);
}

/** Synchronously reads user cards from localStorage (used by addItme page). */
export function getUserCards() {
  return _loadFromStorage();
}

/** Add a new card — written to both the API store and localStorage. */
export async function addCard({ title, description, imageSrc, images, type, ownerEmail }) {
  await delay(DELAY);
  const newCard = {
    id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim(),
    description: description.trim(),
    imageSrc: imageSrc.trim(),
    ...(Array.isArray(images) && images.length > 0 ? { images } : {}),
    ...(type ? { type } : {}),
    ownerEmail,
    createdAt: new Date().toISOString(),
  };
  _commit([..._apiStore, newCard]);
  return clone(newCard);
}

/** Update a card — owner only. Writes to both stores. */
export async function updateUserCard(id, updates, callerEmail) {
  await delay(DELAY);
  const idx = _apiStore.findIndex((c) => String(c.id) === String(id));
  if (idx === -1) throw new Error('Card not found');
  if (_apiStore[idx].ownerEmail.toLowerCase() !== callerEmail.toLowerCase())
    throw new Error('Only the card owner can update this card');

  const updated = [..._apiStore];
  updated[idx] = { ...updated[idx], ...updates, updatedAt: new Date().toISOString() };
  _commit(updated);
  return clone(updated[idx]);
}

/** Delete a card — owner only. Removes from both stores. */
export async function deleteUserCard(id, callerEmail) {
  await delay(DELAY);
  const target = _apiStore.find((c) => String(c.id) === String(id));
  if (!target) throw new Error('Card not found');
  if (target.ownerEmail.toLowerCase() !== callerEmail.toLowerCase())
    throw new Error('Only the card owner can delete this card');

  _commit(_apiStore.filter((c) => String(c.id) !== String(id)));
}
