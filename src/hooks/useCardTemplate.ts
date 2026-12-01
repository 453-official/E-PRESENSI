import { useCallback, useState } from 'react';
import {
  loadCardTemplate,
  normalizeCardTemplate,
  saveCardTemplate,
  type CardTemplate
} from '../lib/cardTemplate';

/** Template kartu tersimpan di perangkat, sehingga tetap berlaku setelah halaman dimuat ulang. */
export function useCardTemplate() {
  const [template, setTemplate] = useState<CardTemplate>(loadCardTemplate);

  const update = useCallback((patch: Partial<CardTemplate>) => {
    setTemplate((current) => saveCardTemplate(normalizeCardTemplate({ ...current, ...patch })));
  }, []);

  const reset = useCallback(() => {
    setTemplate(saveCardTemplate(undefined));
  }, []);

  return { template, update, reset };
}
