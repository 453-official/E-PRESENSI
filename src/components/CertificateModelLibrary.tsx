import { useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { TextInput } from './ui';
import {
  CERTIFICATE_PRESETS,
  CERT_PRESET_CATEGORIES,
  type CertificatePreset,
  type CertPresetCategory
} from '../lib/certificateTemplate';
import { readText, writeText, STORAGE_KEYS } from '../lib/storage';

/**
 * Pustaka model piagam: pencarian, kategori, favorit, dan terakhir dipakai.
 * Dipakai di halaman Sertifikat maupun di editor visual.
 */
export function CertificateModelLibrary({
  selectedId = '',
  onSelect,
  columns = 2
}: {
  selectedId?: string;
  onSelect: (preset: CertificatePreset) => void;
  columns?: 2 | 3;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CertPresetCategory | 'semua'>('semua');
  const [favOnly, setFavOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() =>
    (readText(STORAGE_KEYS.certPresetFavorites) ?? '').split(',').filter(Boolean)
  );
  const [recent, setRecent] = useState<string[]>(() =>
    (readText(STORAGE_KEYS.certPresetRecent) ?? '').split(',').filter(Boolean)
  );

  const choose = (preset: CertificatePreset) => {
    const nextRecent = [preset.id, ...recent.filter((id) => id !== preset.id)].slice(0, 6);
    setRecent(nextRecent);
    writeText(STORAGE_KEYS.certPresetRecent, nextRecent.join(','));
    onSelect(preset);
  };

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
    setFavorites(next);
    writeText(STORAGE_KEYS.certPresetFavorites, next.join(','));
  };

  const queryText = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      CERTIFICATE_PRESETS.filter((preset) => {
        if (favOnly && !favorites.includes(preset.id)) return false;
        if (category !== 'semua' && preset.category !== category) return false;
        if (!queryText) return true;
        const label = CERT_PRESET_CATEGORIES.find((item) => item.id === preset.category)?.label ?? '';
        return `${preset.label} ${preset.description} ${label}`.toLowerCase().includes(queryText);
      }),
    [queryText, category, favOnly, favorites]
  );

  return (
    <>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari model (mis. emas, OSIS, potret)…"
          aria-label="Cari model sertifikat"
          className="pl-9"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori model">
        {CERT_PRESET_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              category === item.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={favOnly}
          onClick={() => setFavOnly((value) => !value)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
            favOnly ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Star className={`h-3 w-3 ${favOnly ? 'fill-white' : ''}`} aria-hidden /> Favorit
        </button>
      </div>
      {recent.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
          <span className="font-semibold">Terakhir:</span>
          {recent.slice(0, 4).map((id) => {
            const preset = CERTIFICATE_PRESETS.find((item) => item.id === id);
            if (!preset) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => choose(preset)}
                className="rounded-full bg-slate-100 px-2 py-0.5 font-medium hover:bg-slate-200"
              >
                {preset.label}
              </button>
            );
          })}
        </p>
      )}
      <div
        className={`mt-2 grid max-h-80 gap-2 overflow-y-auto pr-1 ${
          columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'
        }`}
      >
        {filtered.map((preset) => (
          <div key={preset.id} className="relative">
            <button
              type="button"
              onClick={() => choose(preset)}
              aria-pressed={selectedId === preset.id}
              className={`w-full overflow-hidden rounded-xl border p-2 text-left transition ${
                selectedId === preset.id
                  ? 'border-brand-500 ring-2 ring-brand-200'
                  : 'border-slate-200 hover:border-brand-300 hover:shadow-sm'
              }`}
            >
              <span
                className="block h-8 rounded-lg"
                style={{ background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})` }}
                aria-hidden
              />
              <span className="mt-1.5 block truncate text-xs font-semibold text-slate-800">{preset.label}</span>
              <span className="block truncate text-[10px] text-slate-500">
                {CERT_PRESET_CATEGORIES.find((item) => item.id === preset.category)?.label} ·{' '}
                {preset.patch.orientation === 'portrait' ? 'Potret' : 'Lanskap'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(preset.id)}
              aria-label={`${favorites.includes(preset.id) ? 'Hapus dari' : 'Tambah ke'} favorit ${preset.label}`}
              aria-pressed={favorites.includes(preset.id)}
              className="absolute top-1 right-1 rounded-full bg-white/90 p-1 shadow-sm"
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  favorites.includes(preset.id) ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                }`}
                aria-hidden
              />
            </button>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full rounded-xl bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
            Tidak ada model yang cocok dengan pencarian atau filter.
          </p>
        )}
      </div>
    </>
  );
}
