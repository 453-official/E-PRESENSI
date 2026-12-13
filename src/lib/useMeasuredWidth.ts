import { useCallback, useRef, useState } from 'react';

/** Mengukur lebar elemen (px) secara reaktif untuk menyamakan skala pratinjau berbasis mm. */
export function useMeasuredWidth() {
  const [width, setWidth] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (el) {
      observerRef.current = new ResizeObserver(() => setWidth(el.clientWidth));
      observerRef.current.observe(el);
      setWidth(el.clientWidth);
    } else {
      setWidth(0);
    }
  }, []);
  return [ref, width] as const;
}
