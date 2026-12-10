export type CertBackgroundStyle = 'solid' | 'gradient';
export type CertBorderStyle = 'double' | 'single' | 'none';
export type CertFontKey = 'serifElegan' | 'sansModern' | 'klasik' | 'tulisTangan';

export const CERT_FONTS: Record<CertFontKey, { label: string; stack: string }> = {
  serifElegan: { label: 'Serif elegan (Playfair)', stack: "'Playfair Display', Georgia, serif" },
  sansModern: { label: 'Sans modern (Jakarta)', stack: "'Plus Jakarta Sans', 'Inter', ui-sans-serif, sans-serif" },
  klasik: { label: 'Klasik (Georgia)', stack: "Georgia, 'Times New Roman', serif" },
  tulisTangan: { label: 'Tulis tangan (Caveat)', stack: "'Caveat', cursive" }
};

/** Pengaturan tampilan sertifikat/piagam. Disimpan lokal di perangkat seperti template kartu. */
export interface CertificateTemplate {
  backgroundStyle: CertBackgroundStyle;
  backgroundColor: string;
  backgroundGradientTo: string;
  borderColor: string;
  borderWidth: number;
  borderStyle: CertBorderStyle;
  titleText: string;
  subtitleText: string;
  bodyText: string;
  closingText: string;
  signerName: string;
  signerTitle: string;
  signatureImageDataUrl: string | null;
  showLogo: boolean;
  logoSizeMm: number;
  fontKey: CertFontKey;
}

export const CERTIFICATE_STORAGE_KEY = 'presensi-certificate-template-v1';
export const MAX_SIGNATURE_DATA_URL = 1_500_000;

export const DEFAULT_CERTIFICATE_TEMPLATE: CertificateTemplate = {
  backgroundStyle: 'solid',
  backgroundColor: '#ffffff',
  backgroundGradientTo: '#eef3fe',
  borderColor: '#1e4fd6',
  borderWidth: 2,
  borderStyle: 'double',
  titleText: 'SERTIFIKAT PENGHARGAAN',
  subtitleText: 'Diberikan kepada:',
  bodyText:
    'Atas prestasi {achievement} yang telah diraih. Semoga menjadi motivasi untuk terus berprestasi dan menginspirasi siswa lainnya.',
  closingText: '{school}, {date}',
  signerName: 'Kepala Sekolah',
  signerTitle: 'Kepala SMP Empat Lima 3 Kedungpring',
  signatureImageDataUrl: null,
  showLogo: true,
  logoSizeMm: 18,
  fontKey: 'serifElegan'
};

const HEX_COLOR = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

function numberIn(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function colorOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_COLOR.test(value.trim()) ? value.trim() : fallback;
}

function boolOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function textOr(value: unknown, fallback: string, max = 300): string {
  return typeof value === 'string' ? value.slice(0, max) : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function normalizeCertificateTemplate(
  input: Partial<CertificateTemplate> | null | undefined
): CertificateTemplate {
  const value = input ?? {};
  const signature = value.signatureImageDataUrl;
  return {
    backgroundStyle: oneOf(value.backgroundStyle, ['solid', 'gradient'] as const, 'solid'),
    backgroundColor: colorOr(value.backgroundColor, DEFAULT_CERTIFICATE_TEMPLATE.backgroundColor),
    backgroundGradientTo: colorOr(value.backgroundGradientTo, DEFAULT_CERTIFICATE_TEMPLATE.backgroundGradientTo),
    borderColor: colorOr(value.borderColor, DEFAULT_CERTIFICATE_TEMPLATE.borderColor),
    borderWidth: numberIn(value.borderWidth, 0, 8, DEFAULT_CERTIFICATE_TEMPLATE.borderWidth),
    borderStyle: oneOf(value.borderStyle, ['double', 'single', 'none'] as const, 'double'),
    titleText: textOr(value.titleText, DEFAULT_CERTIFICATE_TEMPLATE.titleText),
    subtitleText: textOr(value.subtitleText, DEFAULT_CERTIFICATE_TEMPLATE.subtitleText),
    bodyText: textOr(value.bodyText, DEFAULT_CERTIFICATE_TEMPLATE.bodyText, 600),
    closingText: textOr(value.closingText, DEFAULT_CERTIFICATE_TEMPLATE.closingText),
    signerName: textOr(value.signerName, DEFAULT_CERTIFICATE_TEMPLATE.signerName),
    signerTitle: textOr(value.signerTitle, DEFAULT_CERTIFICATE_TEMPLATE.signerTitle),
    signatureImageDataUrl:
      typeof signature === 'string' && signature.startsWith('data:image/') && signature.length <= MAX_SIGNATURE_DATA_URL
        ? signature
        : null,
    showLogo: boolOr(value.showLogo, DEFAULT_CERTIFICATE_TEMPLATE.showLogo),
    logoSizeMm: numberIn(value.logoSizeMm, 8, 40, DEFAULT_CERTIFICATE_TEMPLATE.logoSizeMm),
    fontKey: oneOf(value.fontKey, Object.keys(CERT_FONTS) as CertFontKey[], 'serifElegan')
  };
}

export function loadCertificateTemplate(): CertificateTemplate {
  if (typeof window === 'undefined') return DEFAULT_CERTIFICATE_TEMPLATE;
  try {
    const raw = window.localStorage.getItem(CERTIFICATE_STORAGE_KEY);
    if (!raw) return DEFAULT_CERTIFICATE_TEMPLATE;
    return normalizeCertificateTemplate(JSON.parse(raw) as Partial<CertificateTemplate>);
  } catch {
    return DEFAULT_CERTIFICATE_TEMPLATE;
  }
}

export function saveCertificateTemplate(
  input: Partial<CertificateTemplate> | null | undefined
): CertificateTemplate {
  const normalized = normalizeCertificateTemplate(input);
  try {
    window.localStorage.setItem(CERTIFICATE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Penyimpanan penuh: template tetap berlaku selama halaman terbuka.
  }
  return normalized;
}
