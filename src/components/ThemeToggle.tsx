import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

/**
 * Tombol switch mode gelap/terang (opt-in, tersimpan di perangkat ini saja).
 * Default tetap terang persis seperti sebelumnya; tidak mengubah data/sesi.
 */
const STORAGE_KEY = 'epresensi-theme';
const EVENT_NAME = 'epresensi-theme-change';

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains('dark'));
    sync();
    const onEvent = (event: Event) =>
      setDark(Boolean((event as CustomEvent<boolean>).detail));
    window.addEventListener(EVENT_NAME, onEvent);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT_NAME, onEvent);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.style.colorScheme = next ? 'dark' : 'light';
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      // penyimpanan lokal opsional
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
    setDark(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
      title={dark ? 'Mode terang' : 'Mode gelap'}
      className={
        className ??
        'rounded-xl p-2 text-slate-600 transition hover:bg-brand-50 hover:text-brand-700'
      }
    >
      {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
    </button>
  );
}
