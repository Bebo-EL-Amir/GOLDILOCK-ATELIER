/**
 * Helpers for user-supplied image URLs.
 *
 * People often copy a link from an image-search results page (Google Images,
 * Bing Images, …) instead of the actual image file. Such a link points to an
 * HTML page, so <img> can never render it. Here we pull the real image URL out
 * of the search link so it works everywhere (preview, My Items, Home cards).
 */

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:\/\//i;
const IS_HTTP_URL = /^https?:\/\//i;

/** Search-result pages where we know which query parameter holds the image URL. */
const IMAGE_SEARCH_PAGES = [
  {
    host: (h) => h === 'google.com' || h.endsWith('.google.com'),
    path: /imgres/i,
    params: ['imgurl'],
  },
  {
    host: (h) => h === 'bing.com' || h.endsWith('.bing.com'),
    path: /\/images\/search/i,
    params: ['mediaurl'],
  },
  {
    host: (h) => h.includes('yandex.'),
    path: /\/images\//i,
    params: ['img_url'],
  },
];

function toUrl(raw) {
  try {
    return new URL(HAS_SCHEME.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
}

/**
 * Return a direct image URL when `raw` is an image-search result link,
 * otherwise return `raw` unchanged (trimmed).
 *
 * Example:
 *   https://www.google.com/imgres?q=sea&imgurl=https%3A%2F%2Fsite%2Fsea.jpg&...
 *   -> https://site/sea.jpg
 */
export function extractDirectImageUrl(raw) {
  const src = (raw || '').trim();
  if (!src) return src;

  const url = toUrl(src);
  if (!url) return src;

  const host = url.hostname.replace(/^www\./, '');

  for (const page of IMAGE_SEARCH_PAGES) {
    if (!page.host(host) || !page.path.test(url.pathname)) continue;

    for (const param of page.params) {
      const candidate = (url.searchParams.get(param) || '').trim();
      if (IS_HTTP_URL.test(candidate)) {
        return candidate;
      }
    }
  }

  return src;
}

export default extractDirectImageUrl;
