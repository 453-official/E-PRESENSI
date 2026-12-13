import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadCardTemplate,
  normalizeCardTemplate,
  CARD_TEMPLATE_STORAGE_KEY,
  type CardTemplate
} from '../lib/cardTemplate';
import { writeText } from '../lib/storage';
import { compressDataUrl } from '../lib/cardImage';

const SAVE_DEBOUNCE_MS = 300;

/**
 * Template kartu tersimpan di perangkat, sehingga tetap berlaku setelah halaman dimuat ulang.
 * Penulisan ke localStorage ditunda singkat (debounce) agar penyertaan selama
 * drag/resize di kanvas tidak tersendat; tetap di-flush saat halaman ditutup
 * atau disembunyikan sehingga tidak ada perubahan yang hilang.
 */
export function useCardTemplate() {
  const [template, setTemplate] = useState<CardTemplate>(loadCardTemplate);
  const templateRef = useRef(template);
  templateRef.current = template;
  const pendingRef = useRef<CardTemplate | null>(null);
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingRef.current) {
      try {
        writeText(CARD_TEMPLATE_STORAGE_KEY, JSON.stringify(pendingRef.current));
      } catch {
        // penyimpanan penuh/gagal tidak boleh menghentikan pengeditan
      }
      pendingRef.current = null;
    }
  }, []);

  const scheduleSave = useCallback(
    (next: CardTemplate) => {
      pendingRef.current = next;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(flush, SAVE_DEBOUNCE_MS);
    },
    [flush]
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      flush();
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [flush]);

  const update = useCallback(
    (patch: Partial<CardTemplate>) => {
      setTemplate((current) => {
        const next = normalizeCardTemplate({ ...current, ...patch });
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  // Pembersihan sekali jalan: gambar lama yang tersimpan besar dikompresi
  // agar pemuatan berikutnya ringan (tanpa menunggu diimpor ulang).
  const cleanupDoneRef = useRef(false);
  useEffect(() => {
    if (cleanupDoneRef.current) return;
    cleanupDoneRef.current = true;
    let alive = true;
    void (async () => {
      const base = template;
      const patch: Partial<CardTemplate> = {};
      const THRESHOLD = 900_000;
      if (base.backgroundImageDataUrl && base.backgroundImageDataUrl.length > THRESHOLD) {
        const compressed = await compressDataUrl(base.backgroundImageDataUrl);
        if (compressed !== base.backgroundImageDataUrl) patch.backgroundImageDataUrl = compressed;
      }
      if (base.backBackgroundImageDataUrl && base.backBackgroundImageDataUrl.length > THRESHOLD) {
        const compressed = await compressDataUrl(base.backBackgroundImageDataUrl);
        if (compressed !== base.backBackgroundImageDataUrl) patch.backBackgroundImageDataUrl = compressed;
      }
      let imagesChanged = false;
      const nextImages = await Promise.all(
        (base.images ?? []).map(async (im) => {
          if (im.dataUrl && im.dataUrl.length > THRESHOLD) {
            const compressed = await compressDataUrl(im.dataUrl);
            if (compressed !== im.dataUrl) {
              imagesChanged = true;
              return { ...im, dataUrl: compressed };
            }
          }
          return im;
        })
      );
      if (imagesChanged) patch.images = nextImages;
      let assetsChanged = false;
      const nextAssets = await Promise.all(
        (base.linkedAssets ?? []).map(async (asset) => {
          if (asset.dataUrl && asset.dataUrl.length > THRESHOLD) {
            const compressed = await compressDataUrl(asset.dataUrl);
            if (compressed !== asset.dataUrl) {
              assetsChanged = true;
              return { ...asset, dataUrl: compressed };
            }
          }
          return asset;
        })
      );
      if (assetsChanged) patch.linkedAssets = nextAssets;
      if (alive && templateRef.current === base && Object.keys(patch).length > 0) update(patch);
    })();
    return () => {
      alive = false;
    };
    // Hanya sekali saat template pertama dimuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingRef.current = null;
    const next = normalizeCardTemplate(undefined);
    try {
      writeText(CARD_TEMPLATE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // abaikan kegagalan penyimpanan
    }
    setTemplate(next);
  }, []);

  return { template, update, reset };
}
