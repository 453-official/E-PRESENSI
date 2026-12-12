import { DEFAULT_CARD_TEMPLATE, normalizeCardTemplate, type CardTemplate } from './cardTemplate';

/** Batas aman panjang tautan berbagi template (karakter URL). */
export const TEMPLATE_SHARE_MAX_CHARS = 8000;

/** Strip data URL gambar latar/font dari template agar tautan tetap pendek. */
function stripShareSecrets(template: CardTemplate): CardTemplate {
  return {
    ...template,
    backgroundImageDataUrl: null,
    backBackgroundImageDataUrl: null,
    customFontFace: null,
    images: (template.images ?? []).map((image) => ({ ...image, dataUrl: '' })).filter((image) => image.dataUrl),
    shapes: template.shapes ?? []
  };
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(code: string): string {
  const padded = code.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (code.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Encode template kartu menjadi kode tautan berbagi (base64url JSON).
 * Hanya field yang berbeda dari template bawaan yang ikut, agar tautan pendek.
 * Mengembalikan null bila hasil melewati batas panjang tautan yang aman;
 * pemakai sebaiknya menawarkan ekspor JSON sebagai alternatif.
 */
export function encodeTemplateShare(template: CardTemplate): string | null {
  try {
    const stripped = stripShareSecrets(template);
    const diff: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(stripped)) {
      if (JSON.stringify(value) !== JSON.stringify((DEFAULT_CARD_TEMPLATE as unknown as Record<string, unknown>)[key])) {
        diff[key] = value;
      }
    }
    const code = toBase64Url(JSON.stringify(diff));
    return code.length <= TEMPLATE_SHARE_MAX_CHARS ? code : null;
  } catch {
    return null;
  }
}

/** Decode kode tautan menjadi template ternormalisasi; null bila tidak valid. */
export function decodeTemplateShare(code: string): CardTemplate | null {
  try {
    const parsed = JSON.parse(fromBase64Url(code.trim())) as Partial<CardTemplate>;
    if (!parsed || typeof parsed !== 'object') return null;
    return normalizeCardTemplate(parsed);
  } catch {
    return null;
  }
}
