import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FaCheckCircle, FaEdit, FaImages, FaPlus, FaStar, FaTrash, FaUpload } from 'react-icons/fa';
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

// ─── Project Form (multiple images + cover selection) ────────────────────────

function ProjectForm({ onSubmit, onCancel, isBusy }) {
  const fileRef = useRef(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [urlDraft, setUrlDraft] = useState('');

  async function handleFilesChange(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const MAX_SIZE_BYTES = 5 * 1024 * 1024;
    const validFiles = [];

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`Skipped "${file.name}": invalid image type`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        toast.error(`Skipped "${file.name}": size must be 5 MB or less`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    try {
      const dataUrls = await Promise.all(validFiles.map(fileToDataUrl));
      setImages((prev) => [...prev, ...dataUrls]);
      toast.success(`${dataUrls.length} image(s) added`);
    } catch {
      toast.error('Failed to read one or more image files');
    } finally {
      e.target.value = '';
    }
  }

  function handleAddUrl() {
    const resolved = extractDirectImageUrl(urlDraft.trim());
    if (!resolved) {
      toast.error('Please enter an image URL');
      return;
    }
    setImages((prev) => [...prev, resolved]);
    setUrlDraft('');
  }

  function handleRemoveImage(idx) {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (coverIndex === idx) {
        setCoverIndex(0);
      } else if (coverIndex > idx) {
        setCoverIndex((c) => Math.max(0, c - 1));
      }
      return next;
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Project title is required');
      return;
    }
    if (images.length === 0) {
      toast.error('Please add at least one project image');
      return;
    }
    const safeCoverIdx = coverIndex >= 0 && coverIndex < images.length ? coverIndex : 0;
    onSubmit({
      title,
      description,
      imageSrc: images[safeCoverIdx],
      images,
      type: 'project',
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-slate-300">Project Title *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter project title …"
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60 focus:ring-1 focus:ring-indigo-400/30"
        />
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-slate-300">Description</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Write a project description …"
          className="w-full resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60 focus:ring-1 focus:ring-indigo-400/30"
        />
      </div>

      {/* Multiple Images + Cover Selection */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-300">
          Project Images * <span className="text-xs font-normal text-slate-400">(Click an image to set it as Cover)</span>
        </label>

        {/* Image URL adder */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Paste image URL …"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60 focus:ring-1 focus:ring-indigo-400/30"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-slate-200 transition hover:bg-white/20"
          >
            Add URL
          </button>
        </div>

        {/* Multi-file upload button */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 self-start rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10"
        >
          <FaUpload className="text-xs" /> Upload multiple images from device
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFilesChange}
        />

        {/* Images Grid */}
        {images.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((src, idx) => {
              const isCover = idx === coverIndex;
              return (
                <div
                  key={`${idx}-${src.slice(0, 24)}`}
                  onClick={() => setCoverIndex(idx)}
                  className={`group relative aspect-square cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                    isCover
                      ? 'border-amber-400 ring-2 ring-amber-400/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <SmartImage src={src} alt={`Project ${idx + 1}`} className="h-full w-full object-cover" />

                  {/* Cover badge */}
                  <div
                    className={`absolute left-2 top-2 flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold shadow ${
                      isCover
                        ? 'bg-amber-400 text-slate-900'
                        : 'bg-black/60 text-slate-200 opacity-80 group-hover:opacity-100'
                    }`}
                  >
                    {isCover ? (
                      <>
                        <FaCheckCircle className="text-[10px]" /> Cover
                      </>
                    ) : (
                      <>
                        <FaStar className="text-[10px]" /> Set Cover
                      </>
                    )}
                  </div>

                  {/* Remove button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveImage(idx);
                    }}
                    title="Remove image"
                    className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-xs text-slate-200 hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="submit"
          disabled={isBusy}
          className="flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-50"
        >
          <FaImages className="inline" /> {isBusy ? 'Saving…' : 'Add Project'}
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
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-slate-100">{card.title}</p>
          <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            {card.type === 'gallery' ? 'Gallery' : 'Project'}
          </span>
        </div>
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

  // ── add new gallery item ──
  async function handleAdd(form) {
    setBusy(true);
    try {
      await addCard({ ...form, type: 'gallery', ownerEmail: user.email });
      toast.success("Item added! It's now visible on the Gallery page only.");
      loadMyCards();
      setMode('list');
    } catch (err) {
      toast.error(err.message || 'Failed to add item');
    } finally {
      setBusy(false);
    }
  }

  // ── add new project ──
  async function handleAddProject(form) {
    setBusy(true);
    try {
      await addCard({ ...form, ownerEmail: user.email });
      toast.success("Project added! It's now visible on the Project page only.");
      loadMyCards();
      setMode('list');
    } catch (err) {
      toast.error(err.message || 'Failed to add project');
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
            Gallery items appear on Home; projects appear on the Project page only.
          </p>
        </div>

        {mode === 'list' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode('add')}
              className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              <FaPlus /> Add Item
            </button>
            <button
              type="button"
              onClick={() => setMode('add-project')}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400"
            >
              <FaImages /> Add Project
            </button>
          </div>
        )}
      </div>

      {/* ── add gallery item form ── */}
      {mode === 'add' && (
        <div className="mb-8 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">New Gallery Item</h2>
          <CardForm
            onSubmit={handleAdd}
            onCancel={() => setMode('list')}
            isBusy={busy}
            submitLabel={<><FaPlus className="inline mr-1" /> Add Item</>}
          />
        </div>
      )}

      {/* ── add project form ── */}
      {mode === 'add-project' && (
        <div className="mb-8 rounded-2xl border border-emerald-400/30 bg-white/5 p-5 backdrop-blur-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-100">New Project</h2>
          <ProjectForm
            onSubmit={handleAddProject}
            onCancel={() => setMode('list')}
            isBusy={busy}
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
