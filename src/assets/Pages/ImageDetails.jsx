import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { fetchCards, isGalleryCard } from '../../services/cardsApi';
import { normalizeEmail } from '../../services/socialApi';
import SmartImage from '../components/SmartImage';
import UserChip from '../components/UserChip';
import SocialStats from '../components/SocialStats';
import CommentsSection from '../components/CommentsSection';

function normalizeItem(card, index = 0) {
  return {
    id: card.id ?? index,
    title: card.title ?? '',
    description: card.description ?? '',
    imageSrc: card.imageSrc ?? card.image ?? card.imageUrl ?? '',
    ownerEmail: card.ownerEmail ?? '',
    createdAt: card.createdAt ?? '',
  };
}

export default function ImageDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { allUsers } = useAuth();

  const stateItem = location.state?.item;
  const stateAllItems = location.state?.allItems;

  const [item, setItem] = useState(stateItem ? normalizeItem(stateItem) : null);
  const [allItems, setAllItems] = useState(stateAllItems || []);
  const [shownId, setShownId] = useState(stateItem ? String(stateItem.id) : '');
  const [loading, setLoading] = useState(!stateItem);
  const [error, setError] = useState(null);

  // Navigating to another item with state should show it immediately.
  if (stateItem && String(stateItem.id) !== shownId) {
    setShownId(String(stateItem.id));
    setItem(normalizeItem(stateItem));
    if (stateAllItems?.length) setAllItems(stateAllItems);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    // State from a card click is already loaded into `item`. A different id
    // (e.g. "More from this user") is fetched below.
    if (stateItem && String(stateItem.id) === String(id)) return;

    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchCards();
        if (cancelled) return;
        const normalized = Array.isArray(data)
          ? data.filter(isGalleryCard).map(normalizeItem)
          : [];
        setAllItems(normalized);
        setItem(normalized.find((entry) => String(entry.id) === String(id)) || null);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load image details');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, stateItem, stateAllItems]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <div className="h-[460px] w-full animate-pulse rounded-3xl bg-white/5" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-4 p-12 text-center text-slate-300">
        <p className="text-lg font-medium">{error || 'Image not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/20"
        >
          <FaArrowLeft className="text-xs" /> Back to Gallery
        </button>
      </div>
    );
  }

  const owner = allUsers.find(
    (u) => normalizeEmail(u.email) === normalizeEmail(item.ownerEmail)
  );
  const moreFromOwner = allItems
    .filter(
      (entry) =>
        String(entry.id) !== String(item.id) &&
        normalizeEmail(entry.ownerEmail) === normalizeEmail(item.ownerEmail)
    )
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/20"
        >
          <FaArrowLeft className="text-xs" /> Back to Gallery
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl backdrop-blur-md">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="flex flex-col items-center justify-center gap-3 bg-black/40 p-3 sm:p-5">
            <div className="relative flex w-full items-center justify-center">
              <SmartImage
                src={item.imageSrc}
                alt={item.title || 'gallery image'}
                className="max-h-[70vh] w-full rounded-2xl object-contain"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div className="space-y-4">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {item.title || 'Untitled'}
              </h1>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300 sm:text-base">
                {item.description || 'No description provided.'}
              </p>

              <SocialStats itemId={item.id} />
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span>Shared by</span>
                <UserChip
                  email={item.ownerEmail}
                  name={owner?.name}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <CommentsSection projectId={item.id} ownerEmail={item.ownerEmail} />

      {moreFromOwner.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold text-slate-200">
            More from {owner?.name || item.ownerEmail?.split('@')[0]}
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {moreFromOwner.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() =>
                  navigate(`/gallery/${entry.id}`, {
                    state: { item: entry, allItems },
                  })
                }
                className="group relative aspect-square w-full overflow-hidden rounded-xl bg-black/50 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <SmartImage
                  src={entry.imageSrc}
                  alt={entry.title}
                  className="h-full w-full object-cover opacity-85 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-2">
                  <p className="truncate text-xs font-semibold text-white">{entry.title}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
