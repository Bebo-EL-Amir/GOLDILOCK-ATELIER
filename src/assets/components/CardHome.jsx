import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FaCheck, FaLock } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import useFollowing from '../../hooks/useFollowing';
import {
  fetchCardById,
  fetchCards,
  isGalleryCard,
  updateUserCard,
} from '../../services/cardsApi';
import { normalizeEmail, sortByFollowing } from '../../services/socialApi';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from './Card';
import SmartImage from './SmartImage';
import UserChip from './UserChip';

function normalizeCard(card, index = 0) {
  return {
    id: card.id ?? index,
    title: card.title ?? '',
    description: card.description ?? '',
    imageSrc: card.imageSrc ?? card.image ?? card.imageUrl ?? '',
    ownerEmail: card.ownerEmail ?? '',
  };
}

// Only the signed-in owner of a card is allowed to change it.
const isCardOwner = (card, user) =>
  !!user?.email && !!card?.ownerEmail &&
  user.email.toLowerCase() === card.ownerEmail.toLowerCase();

function OverlayCard({ title, description, imageSrc, imageAlt, ownerName, ownerAvatar }) {
  return (
    <Card className="group relative aspect-square w-full overflow-hidden border-0 bg-black/50 py-0 shadow-sm">
      <CardContent className="h-full w-full">
        <SmartImage
          src={imageSrc}
          alt={imageAlt}
          className="h-full w-full object-cover opacity-85 transition-all duration-500 ease-out group-hover:scale-110 group-hover:opacity-100"
        />
      </CardContent>
      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 z-10">
        <CardHeader className="space-y-1 px-4 pb-3 text-white sm:px-6 sm:pb-4">
          <div className="flex items-center gap-2">
            {ownerName && (
              <div className="flex shrink-0 items-center rounded-full bg-black/45 p-0.5 pr-1 backdrop-blur-sm border border-white/15">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-500/80 text-[11px] font-bold text-white">
                  {ownerAvatar ? (
                    <img src={ownerAvatar} alt={ownerName} className="h-full w-full object-cover" />
                  ) : (
                    ownerName.charAt(0).toUpperCase()
                  )}
                </div>
                <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium text-white/95 opacity-0 -translate-x-2 transition-all duration-300 ease-out group-hover:ml-1.5 group-hover:mr-1 group-hover:max-w-[120px] group-hover:translate-x-0 group-hover:opacity-100">
                  {ownerName}
                </span>
              </div>
            )}
            <CardTitle className="truncate text-lg [text-shadow:0_2px_10px_rgba(0,0,0,0.55)] sm:text-xl">
              {title}
            </CardTitle>
          </div>
          <p className="line-clamp-3 max-w-sm text-xs leading-5 text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.45)] sm:text-sm">
            {description}
          </p>
        </CardHeader>
      </div>
    </Card>
  );
}

function CardTile({
  card,
  original,
  isEditing,
  isBusy,
  canEdit,
  isFollowed,
  ownerLabel,
  ownerAvatar,
  draft,
  onDraftChange,
  onStartEdit,
  onOpen,
  onSaveLocal,
  onCancel,
  onRevert,
}) {
  const isModified = ['title', 'description', 'imageSrc'].some(
    (field) => card[field] !== original?.[field]
  );

  const openDetails = (event) => {
    event?.stopPropagation();
    onOpen?.();
  };

  return (
    <div
      className={`relative ${isEditing ? '' : 'cursor-pointer'}`}
      role={isEditing ? undefined : 'button'}
      tabIndex={isEditing ? undefined : 0}
      onClick={isEditing ? undefined : openDetails}
      onKeyDown={
        isEditing
          ? undefined
          : (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openDetails();
              }
            }
      }
      aria-label={isEditing ? undefined : `Open ${card.title}`}
    >
      <OverlayCard
        title={card.title}
        description={card.description}
        imageSrc={card.imageSrc}
        imageAlt={card.title || 'gallery image'}
        ownerName={ownerLabel}
        ownerAvatar={ownerAvatar}
      />

      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
        <UserChip
          email={card.ownerEmail}
          name={ownerLabel}
          avatar={ownerAvatar}
          label={canEdit ? 'You' : undefined}
        />
        {isFollowed && (
          <span className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-medium text-amber-200 backdrop-blur-sm">
            <FaCheck className="text-[9px]" /> Following
          </span>
        )}
        {isModified && !isEditing && (
          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-900">
            Edited locally
          </span>
        )}
      </div>

      {isEditing ? (
        <div className="absolute inset-0 z-30 flex flex-col gap-1.5 rounded-xl bg-slate-950/95 p-3 text-slate-100 backdrop-blur-sm">
          <label className="text-[11px] text-slate-400" htmlFor={`title-${card.id}`}>
            Title
          </label>
          <input
            id={`title-${card.id}`}
            value={draft.title}
            onChange={(e) => onDraftChange('title', e.target.value)}
            className="w-full rounded-md border border-white/15 bg-white/10 p-1 text-sm outline-none focus:border-white/40"
          />

          <label className="text-[11px] text-slate-400" htmlFor={`desc-${card.id}`}>
            Description
          </label>
          <textarea
            id={`desc-${card.id}`}
            rows={2}
            value={draft.description}
            onChange={(e) => onDraftChange('description', e.target.value)}
            className="w-full resize-none rounded-md border border-white/15 bg-white/10 p-3 text-sm outline-none focus:border-white/40"
          />

          <label className="text-[11px] text-slate-400" htmlFor={`image-${card.id}`}>
            Image URL
          </label>
          <input
            id={`image-${card.id}`}
            value={draft.imageSrc}
            onChange={(e) => onDraftChange('imageSrc', e.target.value)}
            className="w-full rounded-md border border-white/15 bg-white/10 p-1 text-sm outline-none focus:border-white/40"
          />

          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onSaveLocal}
              disabled={isBusy}
              className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {isBusy ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-white/15 px-3 py-1.5 text-xs transition hover:bg-white/10"
            >
              Cancel
            </button>
            {/* <button
              type="button"
              onClick={onRevert}
              disabled={isBusy}
              className="rounded-md border border-amber-400/40 px-3 py-0.5 text-xs text-amber-300 transition hover:bg-amber-400/10 disabled:opacity-50"
            >
              {isBusy ? 'Loading...' : 'Back to API'}
            </button> */}
          </div>
        </div>
      ) : canEdit ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onStartEdit();
          }}
          className="absolute right-2 top-2 z-20 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-black/80"
        >
          Edit
        </button>
      ) : (
        <button
          type="button"
          disabled
          title="Only the card owner can edit this card"
          className="absolute right-2 top-2 z-20 flex cursor-not-allowed items-center gap-1 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-slate-300 opacity-70"
        >
          <FaLock className="text-[10px]" /> Locked
        </button>
      )}
    </div>
  );
}

export default function CardHome() {
  const { user, allUsers } = useAuth();
  const navigate = useNavigate();
  const following = useFollowing(user?.email);
  const [cards, setCards] = useState([]);
  const [apiCards, setApiCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [reloadingAll, setReloadingAll] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ title: '', description: '', imageSrc: '' });

  const canEditCard = (card) => isCardOwner(card, user);

  const ownerFor = (card) => {
    const email = card?.ownerEmail;
    if (!email) return null;
    return allUsers.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    ) || null;
  };

  const ownerNameFor = (card) => {
    const email = card?.ownerEmail;
    if (!email) return 'Unknown';
    return ownerFor(card)?.name || email.split('@')[0];
  };

  const ownerAvatarFor = (card) => ownerFor(card)?.avatar || '';

  // Cards from users you follow come first, newest of them at the top.
  const visibleCards = useMemo(
    () => sortByFollowing(cards, following),
    [cards, following]
  );

  // Close the editor if the signed-in user changes to someone who does not
  // own the card being edited.
  useEffect(() => {
    if (editingId === null) return;
    const activeCard = cards.find((card) => card.id === editingId);
    if (!isCardOwner(activeCard, user)) setEditingId(null);
  }, [user, cards, editingId]);

  const loadCards = useCallback(async () => {
    const data = await fetchCards();
    const normalized = data.filter(isGalleryCard).map(normalizeCard);
    setCards(normalized);
    setApiCards(normalized.map((card) => ({ ...card })));
  }, []);

  useEffect(() => {
    let active = true;
    fetchCards()
      .then((data) => {
        if (!active) return;
        const normalized = data.filter(isGalleryCard).map(normalizeCard);
        setCards(normalized);
        setApiCards(normalized.map((card) => ({ ...card })));
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unknown error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reload whenever a user adds/edits/deletes a card from the addItme page
  useEffect(() => {
    const handleUpdate = () => loadCards();
    window.addEventListener('artspace_cards_updated', handleUpdate);
    return () => window.removeEventListener('artspace_cards_updated', handleUpdate);
  }, [loadCards]);

  const startEdit = (card) => {
    if (!canEditCard(card)) {
      toast.error('Only the card owner can edit this card');
      return;
    }
    setEditingId(card.id);
    setDraft({
      title: card.title,
      description: card.description,
      imageSrc: card.imageSrc,
    });
  };

  const saveLocal = async () => {
    const target = cards.find((card) => card.id === editingId);
    if (!canEditCard(target)) {
      toast.error('Only the card owner can modify this card');
      setEditingId(null);
      return;
    }
    setBusyId(editingId);
    try {
      const updated = normalizeCard(
        await updateUserCard(editingId, draft, user.email)
      );
      setCards((prev) =>
        prev.map((card) => (card.id === editingId ? updated : card))
      );
      setApiCards((prev) =>
        prev.map((card) => (card.id === editingId ? { ...updated } : card))
      );
      setEditingId(null);
      toast.success('Changes saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save changes');
    } finally {
      setBusyId(null);
    }
  };

  const revertCard = async (id) => {
    const target = cards.find((card) => card.id === id);
    if (!canEditCard(target)) {
      toast.error('Only the card owner can restore this card');
      return;
    }
    setBusyId(id);
    try {
      const fresh = normalizeCard(await fetchCardById(id));
      setCards((prev) => prev.map((card) => (card.id === id ? fresh : card)));
      setApiCards((prev) =>
        prev.map((card) => (card.id === id ? { ...fresh } : card))
      );
      setEditingId((prev) => (prev === id ? null : prev));
      toast.success('Card restored from the API');
    } catch (err) {
      toast.error(err.message || 'Failed to restore the card from the API');
    } finally {
      setBusyId(null);
    }
  };

  const reloadAll = async () => {
    setReloadingAll(true);
    try {
      await loadCards();
      setEditingId(null);
      setError(null);
      toast.success('All cards reloaded from the API');
    } catch (err) {
      toast.error(err.message || 'Failed to load cards');
    } finally {
      setReloadingAll(false);
    }
  };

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
        <p>An error occurred while loading the data: {error}</p>
        <button
          type="button"
          onClick={reloadAll}
          className="rounded-md border border-red-400/40 px-3 py-1.5 text-sm transition hover:bg-red-400/10"
        >
          Retry
        </button>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-16 text-slate-400">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-14 w-14 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-lg font-medium text-slate-300">No artwork yet</p>
        <p className="text-sm text-slate-500">Be the first to share something — click <strong className="text-slate-300">Profile → Add Art</strong></p>
      </div>
    );
  }

  return (
    <div className="p-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-sm text-slate-400">
          You can only edit your own cards.
        </p>
        <button
          type="button"
          onClick={reloadAll}
          disabled={reloadingAll}
          className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-sm transition hover:bg-white/20 disabled:opacity-50"
        >
          {reloadingAll ? 'Loading...' : 'Reload from API'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {visibleCards.map((card) => (
          <CardTile
            key={card.id}
            card={card}
            original={apiCards.find((item) => item.id === card.id)}
            isEditing={editingId === card.id}
            isBusy={busyId === card.id || reloadingAll}
            canEdit={canEditCard(card)}
            isFollowed={following.some(
              (email) => normalizeEmail(email) === normalizeEmail(card.ownerEmail)
            )}
            ownerLabel={ownerNameFor(card)}
            ownerAvatar={ownerAvatarFor(card)}
            draft={draft}
            onDraftChange={(field, value) =>
              setDraft((prev) => ({ ...prev, [field]: value }))
            }
            onStartEdit={() => startEdit(card)}
            onOpen={() =>
              navigate(`/gallery/${card.id}`, {
                state: { item: card, allItems: visibleCards },
              })
            }
            onSaveLocal={saveLocal}
            onCancel={() => setEditingId(null)}
            onRevert={() => revertCard(card.id)}
          />
        ))}
      </div>
    </div>
  );
}
