import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadCardTemplate,
  normalizeCardTemplate,
  CARD_TEMPLATE_STORAGE_KEY,
  type CardTemplate
} from '../lib/cardTemplate';
import { writeText } from '../lib/storage';

const SAVE_DEBOUNCE_MS = 300;

/**
 * Template kartu tersimpan di perangkat, sehingga tetap berlaku setelah halaman dimuat ulang.
 * Penulisan ke localStorage ditunda singkat (debounce) agar penyertaan selama
 * drag/resize di kanvas tidak tersendat; tetap di-flush saat halaman ditutup
 * atau disembunyikan sehingga tidak ada perubahan yang hilang.
 */
export function useCardTemplate() {
  const [template, setTemplate] = useState<CardTemplate>(loadCardTemplate);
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
