import { CARD_FONTS, type CardFont, type CardTemplate } from './cardTemplate';

/**
 * Font Google dimuat sesuai kebutuhan, bukan semuanya di index.html.
 * Inter dan Plus Jakarta Sans sudah dimuat sebagai font antarmuka, jadi
 * tidak didaftarkan lagi di sini.
 */
const QUERY_BY_FAMILY: Record<string, string> = {
  Poppins: 'Poppins:wght@400;500;600;700',
  Montserrat: 'Montserrat:wght@500;600;700;800',
  Roboto: 'Roboto:wght@400;500;700',
  Nunito: 'Nunito:wght@400;600;700;800',
  Quicksand: 'Quicksand:wght@500;600;700',
  'DM Sans': 'DM+Sans:wght@400;500;700',
  'Playfair Display': 'Playfair+Display:wght@500;600;700',
  Lora: 'Lora:wght@400;500;600',
  Oswald: 'Oswald:wght@500;600',
  'Bebas Neue': 'Bebas+Neue',
  Pacifico: 'Pacifico',
  Caveat: 'Caveat:wght@500;600;700',
  Lato: 'Lato:wght@400;700',
  Raleway: 'Raleway:wght@500;600;700',
  'Libre Baskerville': 'Libre+Baskerville:wght@400;700',
  'Cormorant Garamond': 'Cormorant+Garamond:wght@500;600;700',
  'EB Garamond': 'EB+Garamond:wght@400;500;600',
  Cinzel: 'Cinzel:wght@500;600;700',
  'Abril Fatface': 'Abril+Fatface',
  'Roboto Mono': 'Roboto+Mono:wght@400;500;700',
  'IBM Plex Mono': 'IBM+Plex+Mono:wght@400;500;600',
  Merriweather: 'Merriweather:wght@400;700',
  'Open Sans': 'Open+Sans:wght@400;600;700',
  'Nunito Sans': 'Nunito+Sans:wght@400;600;700;800'
};

const injected = new Set<string>();

/** Nama keluarga Google utama dari stack font kartu (null untuk font sistem). */
export function googleFamilyOf(font: CardFont): string | null {
  const stack = CARD_FONTS[font]?.stack ?? '';
  const match = stack.match(/^['"]([^'"]+)['"]/);
  if (!match) return null;
  return QUERY_BY_FAMILY[match[1]] ? match[1] : null;
}

/** Muat satu/beberapa keluarga font Google (sekali saja per halaman). */
export function ensureFontsByFamily(families: Iterable<string>) {
  if (typeof document === 'undefined') return;
  for (const family of new Set(families)) {
    const query = QUERY_BY_FAMILY[family];
    if (!query) continue;
    const id = `ep-font-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (injected.has(id) || document.getElementById(id)) {
      injected.add(id);
      continue;
    }
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
    document.head.appendChild(link);
    injected.add(id);
  }
}

/** Muat font Google untuk sekumpulan font kartu. */
export function ensureGoogleFonts(fonts: Iterable<CardFont>) {
  const families: string[] = [];
  for (const font of new Set(fonts)) {
    const family = googleFamilyOf(font);
    if (family) families.push(family);
  }
  ensureFontsByFamily(families);
}

/** Semua keluarga font kartu yang dipakai template ini (termasuk teks kustom). */
export function cardTemplateFonts(template: CardTemplate): CardFont[] {
  const fonts: CardFont[] = [template.fontFamily];
  for (const font of Object.values(template.textFonts ?? {})) fonts.push(font);
  for (const text of template.customTexts ?? []) fonts.push(text.font);
  return fonts;
}
