import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FaEdit, FaPlus, FaTrash, FaUpload } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SmartImage from '../components/SmartImage';
import { extractDirectImageUrl } from '../utils/imageUrl';
import {
  addCard,
  deleteUserCard,
  getUserCards,
  updateUserCard,
} from '../../services/cardsApi';

// ─── helpers ────────────────────────────────────────────────────────────────

const EMPTY_FORM = { title: '', description: '', imageSrc: '' };

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ─── ImageInput: URL field + file upload ────────────────────────────────────

function ImageInput({ value, onChange }) {
  const fileRef = useRef(null);
  // Local state so the user can type freely without the controlled input fighting them
  const [urlDraft, setUrlDraft] = useState(() =>
    value && !value.startsWith('data:') ? value : ''
  );

  // Keep urlDraft in sync when parent resets the value (e.g. Cancel)
  useEffect(() => {
    if (!value || value.startsWith('data:')) {
      setUrlDraft('');
    } else {
      setUrlDraft(value);
    }
  }, [value]);

  function handleUrlChange(e) {
    const v = e.target.value;
    setUrlDraft(v);
    onChange(v); // push to parent immediately so preview updates
  }

  function handleUrlBlur() {
    // On blur commit whatever was typed. If it's an image-search result link
    // (e.g. Google Images), show the real direct image URL it points to.
    const resolved = extractDirectImageUrl(urlDraft);
    setUrlDraft(resolved);
    onChange(resolved);
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please choose a valid image (JPG, PNG, WEBP, or GIF)');
      return;
    }
    const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
    if (file.size > MAX_SIZE_BYTES) {
      toast.error('Image size must be 5 MB or less');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      onChange(dataUrl);
      setUrlDraft(''); // clear the URL field when a file is chosen
      toast.success('Image uploaded');
    } catch {
      toast.error('Failed to read image file');
    }
  }

  const isValid = value && value.trim().length > 0;
  const previewHref = isValid ? extractDirectImageUrl(value) : '';
  const canOpenLink = /^https?:\/\//i.test(previewHref);

  const preview = (
    <SmartImage
      src={value}
      alt="preview"
      className="h-full w-full object-cover"
      fallback={
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-white/5 px-4 text-center text-xs text-slate-400">
          <span className="font-medium text-amber-300">Couldn&apos;t load this image</span>
          <span>Use a direct image link (ending in .jpg, .png, .webp …), not a page URL.</span>
        </div>
      }
    />
  );

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-slate-300">Image *</label>

      {/* preview */}
      {isValid && (
        <div className="relative h-40 w-full overflow-hidden rounded-lg border border-white/10 bg-white/5">
          {/* Click the preview to open the real image in a new tab */}
          {canOpenLink ? (
            <a
              href={previewHref}
              target="_blank"
              rel="noopener noreferrer"
              title="Open image in a new tab"
              className="block h-full w-full"
            >
              {preview}
            </a>
          ) : (
            preview
          )}
          <button
            type="button"
            onClick={() => { onChange(''); setUrlDraft(''); }}
            className="absolute right-2 top-2 z-10 rounded-md bg-black/70 px-2 py-0.5 text-xs text-slate-300 hover:bg-black"
          >
            Remove
          </button>
        </div>
      )}

      {/* URL input — use type="text" so the browser never rejects/clears the value */}
      <input
        type="text"
        placeholder="Paste image URL …"
        value={urlDraft}
        onChange={handleUrlChange}
        onBlur={handleUrlBlur}
        className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60 focus:ring-1 focus:ring-indigo-400/30"
      />

      {/* upload button */}
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="flex items-center gap-2 self-start rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10"
      >
        <FaUpload className="text-xs" /> Upload from device
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}

// ─── Form (add or edit) ──────────────────────────────────────────────────────

function CardForm({ initial = EMPTY_FORM, onSubmit, onCancel, isBusy, submitLabel }) {
  const [form, setForm] = useState(initial);
  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!form.imageSrc.trim()) { toast.error('Image is required'); return; }
    // Store a direct image URL, never an image-search results page.
    onSubmit({ ...form, imageSrc: extractDirectImageUrl(form.imageSrc) });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-slate-300">Title *</label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="Enter a title …"
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60 focus:ring-1 focus:ring-indigo-400/30"
        />
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-slate-300">Description</label>
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="Write a short description …"
          className="w-full resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60 focus:ring-1 focus:ring-indigo-400/30"
        />
      </div>

      {/* Image */}
      <ImageInput value={form.imageSrc} onChange={(v) => set('imageSrc', v)} />

      {/* Actions */}
      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="submit"
          disabled={isBusy}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
        >
          {isBusy ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

// ─── My card row ─────────────────────────────────────────────────────────────

function MyCardRow({ card, onEdit, onDelete, isBusy }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/5 p-3">
      {/* thumb */}
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5">
        {card.imageSrc && (
          <SmartImage
            src={card.imageSrc}
            alt={card.title}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-100">{card.title}</p>
        <p className="truncate text-xs text-slate-400">{card.description || '—'}</p>
      </div>

      {/* actions */}
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => onEdit(card)}
          disabled={isBusy}
          title="Edit"
          className="rounded-md bg-white/8 p-2 text-sm text-slate-300 transition hover:bg-indigo-500/30 hover:text-indigo-300 disabled:opacity-50"
        >
          <FaEdit />
        </button>
        <button
          type="button"
          onClick={() => onDelete(card.id)}
          disabled={isBusy}
          title="Delete"
          className="rounded-md bg-white/8 p-2 text-sm text-slate-300 transition hover:bg-red-500/30 hover:text-red-300 disabled:opacity-50"
        >
          <FaTrash />
        </button>
      </div>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────

export default function AddItme() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [myCards, setMyCards] = useState([]);
  const [mode, setMode] = useState('list'); // 'list' | 'add' | 'edit'
  const [editTarget, setEditTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  // Load user's own cards
  function loadMyCards() {
    if (!user?.email) return;
    setMyCards(
      getUserCards().filter(
        (c) => c.ownerEmail.toLowerCase() === user.email.toLowerCase()
      )
    );
  }

  useEffect(() => {
    loadMyCards();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // ── not signed in ──
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-16 text-slate-400">
        <p className="text-lg">You must be signed in to add items.</p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400"
        >
          Go to Login
        </button>
      </div>
    );
  }

  // ── add new card ──
  async function handleAdd(form) {
    setBusy(true);
    try {
      await addCard({ ...form, ownerEmail: user.email });
      toast.success("Item added! It's now visible on the Home page.");
      loadMyCards();
      setMode('list');
    } catch (err) {
      toast.error(err.message || 'Failed to add item');
    } finally {
      setBusy(false);
    }
  }

  // ── save edit ──
  async function handleEdit(form) {
    setBusy(true);
    try {
      await updateUserCard(editTarget.id, form, user.email);
      toast.success('Item updated!');
      loadMyCards();
      setMode('list');
      setEditTarget(null);
    } catch (err) {
      toast.error(err.message || 'Failed to update item');
    } finally {
      setBusy(false);
    }
  }

  // ── delete ──
  async function handleDelete(id) {
    if (!window.confirm('Delete this item?')) return;
    setBusy(true);
    try {
      await deleteUserCard(id, user.email);
      toast.success('Item deleted');
      loadMyCards();
    } catch (err) {
      toast.error(err.message || 'Failed to delete item');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {/* ── header ── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">My Items</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Items you add appear on the Home page for everyone to see.
          </p>
        </div>

        {mode === 'list' && (
          <button
            type="button"
            onClick={() => setMode('add')}
            className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            <FaPlus /> Add Item
          </button>
        )}
      </div>

      {/* ── add form ── */}
      {mode === 'add' && (
        <div className="mb-8 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">New Item</h2>
          <CardForm
            onSubmit={handleAdd}
            onCancel={() => setMode('list')}
            isBusy={busy}
            submitLabel={<><FaPlus className="inline mr-1" /> Add Item</>}
          />
        </div>
      )}

      {/* ── edit form ── */}
      {mode === 'edit' && editTarget && (
        <div className="mb-8 rounded-2xl border border-indigo-400/30 bg-white/5 p-5 backdrop-blur-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">Edit Item</h2>
          <CardForm
            initial={{ title: editTarget.title, description: editTarget.description, imageSrc: editTarget.imageSrc }}
            onSubmit={handleEdit}
            onCancel={() => { setMode('list'); setEditTarget(null); }}
            isBusy={busy}
            submitLabel={<><FaEdit className="inline mr-1" /> Save Changes</>}
          />
        </div>
      )}

      {/* ── my cards list ── */}
      {mode === 'list' && (
        <div className="flex flex-col gap-3">
          {myCards.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/10 p-12 text-slate-400">
              <p>You haven't added any items yet.</p>
              <button
                type="button"
                onClick={() => setMode('add')}
                className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400"
              >
                <FaPlus /> Add your first item
              </button>
            </div>
          ) : (
            myCards.map((card) => (
              <MyCardRow
                key={card.id}
                card={card}
                isBusy={busy}
                onEdit={(c) => { setEditTarget(c); setMode('edit'); }}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
