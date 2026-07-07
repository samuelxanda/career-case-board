import { useEffect, useState } from 'react';
import type { BoardItem } from '../types';
import { insforge } from '../lib/insforge';
import { resolveImageSrc } from '../lib/imageUrl';

const blobCache = new Map<string, string>();

function extractStorageKey(url?: string | null): string | null {
  if (!url?.includes('/board-photos/objects/')) return null;
  const match = url.match(/\/objects\/(.+?)(\?|$)/);
  if (!match) return null;
  return decodeURIComponent(match[1]);
}

/** Resolved photo src — uses auth download for private storage, direct URL otherwise. */
export function usePhotoSrc(item: BoardItem | undefined): string {
  const imgUrl = item?.imgUrl ?? '';
  const img = item?.img ?? '';
  const legacy = item?.properties?._legacy_img as string | undefined;
  const imgKey = (item?.properties?.img_key as string | undefined) ?? '';
  const storageKey = imgKey || extractStorageKey(imgUrl) || '';

  const direct = resolveImageSrc(imgUrl || img, legacy);
  const [src, setSrc] = useState(direct);

  const depKey = `${imgUrl}|${storageKey}|${legacy ? 'legacy' : ''}|${img.startsWith('blob:') ? img : ''}`;

  useEffect(() => {
    let cancelled = false;
    let blobUrl: string | null = null;

    const fallback = resolveImageSrc(imgUrl || img, legacy);

    if (!fallback || fallback.startsWith('data:') || fallback.startsWith('blob:')) {
      setSrc(fallback);
      return;
    }

    if (!storageKey) {
      setSrc(fallback);
      return;
    }

    const cached = blobCache.get(storageKey);
    if (cached) {
      setSrc(cached);
      return;
    }

    void insforge.storage
      .from('board-photos')
      .download(storageKey)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) {
          setSrc(fallback);
          return;
        }
        blobUrl = URL.createObjectURL(data);
        blobCache.set(storageKey, blobUrl);
        setSrc(blobUrl);
      });

    return () => {
      cancelled = true;
    };
  }, [depKey]);

  return src;
}
