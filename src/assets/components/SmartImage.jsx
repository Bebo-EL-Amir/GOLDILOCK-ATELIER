import { useState } from 'react';
import { extractDirectImageUrl } from '../utils/imageUrl';

/**
 * A drop-in <img> replacement for user-supplied (often external) image URLs.
 *
 * Why this exists:
 *  - Many image hosts block "hotlinked" images when a Referer header is sent,
 *    so we load without one (`referrerPolicy="no-referrer"`).
 *  - An `http://` image on an https page is treated as mixed content and is
 *    silently blocked, so we retry over https automatically.
 *  - A copied image-search link (e.g. Google Images `/imgres`) points to an
 *    HTML page, not a picture — we unwrap the real image URL first.
 *  - A broken URL used to leave an empty/broken box; now we show a clear fallback.
 */
function buildCandidates(rawSrc) {
  const src = (rawSrc || '').trim();
  if (!src) return [];

  const base = extractDirectImageUrl(src);
  const candidates = [base];
  if (base.startsWith('http://')) {
    candidates.push(`https://${base.slice(7)}`);
  }
  return [...new Set(candidates)];
}

function DefaultFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-white/5 p-2 text-center text-[10px] leading-tight text-slate-400">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-6 w-6 opacity-60"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.4}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span>Image unavailable</span>
    </div>
  );
}

export default function SmartImage({ src, alt = '', className = '', fallback, ...imgProps }) {
  const candidates = buildCandidates(src);
  const [state, setState] = useState({ src, attempt: 0, failed: false });

  // Reset when the URL changes (e.g. typing a new link or removing the image).
  // Adjusting state during render is the React-recommended alternative to an
  // effect here, and avoids an extra commit.
  if (state.src !== src) {
    setState({ src, attempt: 0, failed: false });
  }

  const { attempt, failed } = state;

  if (!candidates.length) {
    return fallback ? <div className={className}>{fallback}</div> : null;
  }

  if (failed) {
    return (
      <div className={className}>
        {fallback ?? <DefaultFallback />}
      </div>
    );
  }

  const currentSrc = candidates[Math.min(attempt, candidates.length - 1)];

  return (
    <img
      {...imgProps}
      key={`${currentSrc}-${attempt}`}
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        if (attempt < candidates.length - 1) {
          setState({ src, attempt: attempt + 1, failed: false });
        } else {
          setState({ src, attempt, failed: true });
        }
      }}
    />
  );
}
