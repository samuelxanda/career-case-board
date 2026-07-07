const API_BASE =
  import.meta.env.VITE_INSFORGE_URL ??
  import.meta.env.VITE_INSFORGE_API_BASE ??
  'https://m9t44d3y.us-east.insforge.app';

/** Turn stored img_url / legacy paths into a browser-loadable src. */
export function resolveImageSrc(
  imgUrl?: string | null,
  legacyDataUrl?: string | null
): string {
  const raw = imgUrl?.trim() || legacyDataUrl?.trim() || '';
  if (!raw) return '';
  if (raw.startsWith('data:') || raw.startsWith('blob:')) return raw;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  if (raw.startsWith('/')) return `${API_BASE.replace(/\/$/, '')}${raw}`;
  return raw;
}
