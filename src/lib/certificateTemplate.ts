import { boolOr, colorOr, numberIn, oneOf, textOr } from './templateUtils';
import { readText, STORAGE_KEYS, writeText } from './storage';

export type CertBackgroundStyle = 'solid' | 'gradient';
export type CertBorderStyle = 'double' | 'single' | 'none';
export type CertFontKey = 'serifElegan' | 'sansModern' | 'klasik' | 'tulisTangan';
export type CertOrientation = 'landscape' | 'portrait';
export type CertSizeId = 'a4-landscape' | 'a4-portrait' | 'f4-landscape' | 'f4-portrait' | 'a5-portrait';

export const CERT_SIZES: Record<CertSizeId, { label: string; widthMm: number; heightMm: number }> = {
  'a4-landscape': { label: 'A4 Lanskap · 297×210', widthMm: 297, heightMm: 210 },
  'a4-portrait': { label: 'A4 Potret · 210×297', widthMm: 210, heightMm: 297 },
  'f4-landscape': { label: 'F4 Lanskap · 330×215', widthMm: 330, heightMm: 215 },
  'f4-portrait': { label: 'F4 Potret · 215×330', widthMm: 215, heightMm: 330 },
  'a5-portrait': { label: 'A5 Potret · 148×210', widthMm: 148, heightMm: 210 }
};
export type CertSignerMode = 'image' | 'qr' | 'script';
export type CertKopLayout = 'center' | 'left' | 'right';
export type CertBlockId = 'header' | 'title' | 'subtitle' | 'name' | 'body' | 'closing' | 'signers';

export interface CertBlockTransform {
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

export const CERT_BLOCKS: Array<{ id: CertBlockId; label: string }> = [
  { id: 'header', label: 'Kop Lembaga' },
  { id: 'title', label: 'Judul Piagam' },
  { id: 'subtitle', label: 'Subjudul' },
  { id: 'name', label: 'Nama Penerima' },
  { id: 'body', label: 'Isi Piagam' },
  { id: 'closing', label: 'Penutup / Tanggal' },
  { id: 'signers', label: 'Penandatangan' }
];

/** Satu penandatangan: kepala sekolah, panitia, atau orang lain yang ditambahkan. */
export interface CertificateSigner {
  id: string;
  name: string;
  title: string;
  mode: CertSignerMode;
  imageDataUrl: string | null;
}

/** Logo tambahan selain logo sekolah (mis. logo panitia/lembaga penyelenggara). */
export interface CertificateLogo {
  id: string;
  dataUrl: string;
  sizeMm: number;
}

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
  orientation: CertOrientation;
  sizeId: CertSizeId;
  kopLayout: CertKopLayout;
  textColor: string;
  mutedTextColor: string;
  headingColor: string;
  extraLogos: CertificateLogo[];
  signers: CertificateSigner[];
  certNumberPrefix?: string;
  certNumberStart?: number;
  certNumberDigits?: number;
  blockTransforms: Record<CertBlockId, CertBlockTransform>;
}

export const CERTIFICATE_STORAGE_KEY = STORAGE_KEYS.certificateTemplate;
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
  fontKey: 'serifElegan',
  orientation: 'landscape',
  sizeId: 'a4-landscape',
  kopLayout: 'center',
  textColor: '#0f172a',
  mutedTextColor: '#52607a',
  headingColor: '#101e46',
  extraLogos: [],
  signers: [
    {
      id: 'signer-utama',
      name: 'Kepala Sekolah',
      title: 'Kepala SMP Empat Lima 3 Kedungpring',
      mode: 'script',
      imageDataUrl: null
    }
  ],
  blockTransforms: {
    header: { x: 0, y: 0, rotation: 0, scale: 1 },
    title: { x: 0, y: 0, rotation: 0, scale: 1 },
    subtitle: { x: 0, y: 0, rotation: 0, scale: 1 },
    name: { x: 0, y: 0, rotation: 0, scale: 1 },
    body: { x: 0, y: 0, rotation: 0, scale: 1 },
    closing: { x: 0, y: 0, rotation: 0, scale: 1 },
    signers: { x: 0, y: 0, rotation: 0, scale: 1 }
  }
};

export function normalizeCertificateTemplate(
  input: Partial<CertificateTemplate> | null | undefined
): CertificateTemplate {
  const value = input ?? {};
  const signature = value.signatureImageDataUrl;
  const validImage = (candidate: unknown): string | null =>
    typeof candidate === 'string' &&
    candidate.startsWith('data:image/') &&
    candidate.length <= MAX_SIGNATURE_DATA_URL
      ? candidate
      : null;
  const legacySignature = validImage(signature);
  const signers: CertificateSigner[] = (Array.isArray(value.signers) ? value.signers : [])
    .slice(0, 6)
    .map((signer, index) => ({
      id: typeof signer?.id === 'string' && signer.id ? signer.id.slice(0, 60) : `signer-${index}`,
      name: textOr(signer?.name, 'Penandatangan', 80),
      title: textOr(signer?.title, '', 120),
      mode: oneOf(signer?.mode, ['image', 'qr', 'script'] as const, 'script'),
      imageDataUrl: validImage(signer?.imageDataUrl)
    }));
  const finalSigners: CertificateSigner[] =
    signers.length > 0
      ? signers
      : [
          {
            id: 'signer-utama',
            name: textOr(value.signerName, DEFAULT_CERTIFICATE_TEMPLATE.signerName, 80),
            title: textOr(value.signerTitle, DEFAULT_CERTIFICATE_TEMPLATE.signerTitle, 120),
            mode: legacySignature ? ('image' as const) : ('script' as const),
            imageDataUrl: legacySignature
          }
        ];
  const extraLogos: CertificateLogo[] = (Array.isArray(value.extraLogos) ? value.extraLogos : [])
    .slice(0, 3)
    .map((logo, index) => ({
      id: typeof logo?.id === 'string' && logo.id ? logo.id.slice(0, 60) : `logo-${index}`,
      dataUrl: validImage(logo?.dataUrl) ?? '',
      sizeMm: numberIn(logo?.sizeMm, 8, 40, 14)
    }))
    .filter((logo) => logo.dataUrl.length > 0);
  return {
    backgroundStyle: oneOf(value.backgroundStyle, ['solid', 'gradient'] as const, 'solid'),
    backgroundColor: colorOr(value.backgroundColor, DEFAULT_CERTIFICATE_TEMPLATE.backgroundColor),
    backgroundGradientTo: colorOr(value.backgroundGradientTo, DEFAULT_CERTIFICATE_TEMPLATE.backgroundGradientTo),
    borderColor: colorOr(value.borderColor, DEFAULT_CERTIFICATE_TEMPLATE.borderColor),
    borderWidth: numberIn(value.borderWidth, 0, 8, DEFAULT_CERTIFICATE_TEMPLATE.borderWidth),
    borderStyle: oneOf(value.borderStyle, ['double', 'single', 'none'] as const, 'double'),
    certNumberPrefix: typeof value.certNumberPrefix === 'string' ? value.certNumberPrefix.slice(0, 40) : '',
    certNumberStart: numberIn(value.certNumberStart, 0, 999999, 1),
    certNumberDigits: numberIn(value.certNumberDigits, 0, 8, 3),
    titleText: textOr(value.titleText, DEFAULT_CERTIFICATE_TEMPLATE.titleText),
    subtitleText: textOr(value.subtitleText, DEFAULT_CERTIFICATE_TEMPLATE.subtitleText),
    bodyText: textOr(value.bodyText, DEFAULT_CERTIFICATE_TEMPLATE.bodyText, 600),
    closingText: textOr(value.closingText, DEFAULT_CERTIFICATE_TEMPLATE.closingText),
    signerName: finalSigners[0].name,
    signerTitle: finalSigners[0].title,
    signatureImageDataUrl: finalSigners[0].imageDataUrl,
    showLogo: boolOr(value.showLogo, DEFAULT_CERTIFICATE_TEMPLATE.showLogo),
    logoSizeMm: numberIn(value.logoSizeMm, 8, 40, DEFAULT_CERTIFICATE_TEMPLATE.logoSizeMm),
    fontKey: oneOf(value.fontKey, Object.keys(CERT_FONTS) as CertFontKey[], 'serifElegan'),
    orientation: oneOf(value.orientation, ['landscape', 'portrait'] as const, DEFAULT_CERTIFICATE_TEMPLATE.orientation),
    sizeId: oneOf(
      value.sizeId,
      ['a4-landscape', 'a4-portrait', 'f4-landscape', 'f4-portrait', 'a5-portrait'] as const,
      (value.orientation === 'portrait' ? 'a4-portrait' : 'a4-landscape') as CertSizeId
    ),
    kopLayout: oneOf(value.kopLayout, ['center', 'left', 'right'] as const, DEFAULT_CERTIFICATE_TEMPLATE.kopLayout),
    textColor: colorOr(value.textColor, DEFAULT_CERTIFICATE_TEMPLATE.textColor),
    mutedTextColor: colorOr(value.mutedTextColor, DEFAULT_CERTIFICATE_TEMPLATE.mutedTextColor),
    headingColor: colorOr(value.headingColor, DEFAULT_CERTIFICATE_TEMPLATE.headingColor),
    extraLogos,
    signers: finalSigners,
    blockTransforms: (() => {
      const raw = (value.blockTransforms ?? {}) as Partial<Record<CertBlockId, Partial<CertBlockTransform>>>;
      const result = {} as Record<CertBlockId, CertBlockTransform>;
      for (const block of CERT_BLOCKS) {
        const t = raw[block.id] ?? {};
        result[block.id] = {
          x: numberIn(t.x, -120, 120, 0),
          y: numberIn(t.y, -120, 120, 0),
          rotation: numberIn(t.rotation, -180, 180, 0),
          scale: numberIn(t.scale, 0.5, 2, 1)
        };
      }
      return result;
    })()
  };
}

export function loadCertificateTemplate(): CertificateTemplate {
  if (typeof window === 'undefined') return DEFAULT_CERTIFICATE_TEMPLATE;
  try {
    const raw = readText(CERTIFICATE_STORAGE_KEY);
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
  writeText(CERTIFICATE_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export interface CertificatePreset {
  id: string;
  label: string;
  description: string;
  swatch: [string, string];
  patch: Partial<CertificateTemplate>;
}

/** Model piagam bawaan berbasis data: lanskap dan potret, beragam warna dan gaya bingkai. */
export const CERTIFICATE_PRESETS: CertificatePreset[] = [
  {
    id: 'royal-lanskap',
    label: 'Royal Lanskap',
    description: 'Lanskap klasik biru royal dengan bingkai ganda.',
    swatch: ['#ffffff', '#1e4fd6'],
    patch: {
      orientation: 'landscape',
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#eef3fe',
      borderColor: '#1e4fd6',
      borderWidth: 2,
      borderStyle: 'double',
      headingColor: '#101e46',
      textColor: '#0f172a',
      mutedTextColor: '#52607a',
      fontKey: 'serifElegan',
      logoSizeMm: 18
    }
  },
  {
    id: 'potret-emas',
    label: 'Potret Emas',
    description: 'Potret krem elegan dengan bingkai emas ganda.',
    swatch: ['#fffdf5', '#d9a521'],
    patch: {
      orientation: 'portrait',
      backgroundStyle: 'solid',
      backgroundColor: '#fffdf5',
      backgroundGradientTo: '#fffdf5',
      borderColor: '#d9a521',
      borderWidth: 2,
      borderStyle: 'double',
      headingColor: '#92400e',
      textColor: '#292524',
      mutedTextColor: '#78716c',
      fontKey: 'klasik',
      logoSizeMm: 20
    }
  },
  {
    id: 'modern-biru',
    label: 'Modern Biru',
    description: 'Lanskap gradasi biru muda dengan kop lembaga di kiri dan bingkai tunggal tipis.',
    swatch: ['#eef3fe', '#1e4fd6'],
    patch: {
      orientation: 'landscape',
      kopLayout: 'left',
      backgroundStyle: 'gradient',
      backgroundColor: '#eef3fe',
      backgroundGradientTo: '#dbeafe',
      borderColor: '#1e4fd6',
      borderWidth: 1,
      borderStyle: 'single',
      headingColor: '#1e4fd6',
      textColor: '#0f172a',
      mutedTextColor: '#52607a',
      fontKey: 'sansModern',
      logoSizeMm: 16
    }
  },
  {
    id: 'minimal-putih',
    label: 'Minimal Putih',
    description: 'Potret putih bersih minimalis, hemat tinta.',
    swatch: ['#ffffff', '#cbd5e1'],
    patch: {
      orientation: 'portrait',
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#ffffff',
      borderColor: '#cbd5e1',
      borderWidth: 1,
      borderStyle: 'single',
      headingColor: '#111827',
      textColor: '#111827',
      mutedTextColor: '#6b7280',
      fontKey: 'sansModern',
      logoSizeMm: 16
    }
  },
  {
    id: 'neon-malam',
    label: 'Neon Malam',
    description: 'Lanskap gelap futuristik dengan aksen cyan bercahaya.',
    swatch: ['#050816', '#5cc8f2'],
    patch: {
      orientation: 'landscape',
      backgroundStyle: 'gradient',
      backgroundColor: '#050816',
      backgroundGradientTo: '#101e46',
      borderColor: '#5cc8f2',
      borderWidth: 2,
      borderStyle: 'double',
      headingColor: '#ffffff',
      textColor: '#e2e8f0',
      mutedTextColor: '#94a3b8',
      fontKey: 'sansModern',
      logoSizeMm: 18
    }
  },
  {
    id: 'senja-ceria',
    label: 'Senja Ceria',
    description: 'Lanskap hangat oranye senja yang ceria dengan kop di kanan.',
    swatch: ['#fff7ed', '#ea580c'],
    patch: {
      orientation: 'landscape',
      kopLayout: 'right',
      backgroundStyle: 'gradient',
      backgroundColor: '#fff7ed',
      backgroundGradientTo: '#ffedd5',
      borderColor: '#ea580c',
      borderWidth: 1,
      borderStyle: 'single',
      headingColor: '#9a3412',
      textColor: '#431407',
      mutedTextColor: '#9a3412',
      fontKey: 'serifElegan',
      logoSizeMm: 18
    }
  },
  {
    id: 'pergamen-klasik',
    label: 'Pergamen Klasik',
    description: 'Potret kertas perkamen dengan serif klasik.',
    swatch: ['#f7f1e3', '#92400e'],
    patch: {
      orientation: 'portrait',
      backgroundStyle: 'solid',
      backgroundColor: '#f7f1e3',
      backgroundGradientTo: '#f7f1e3',
      borderColor: '#92400e',
      borderWidth: 2,
      borderStyle: 'double',
      headingColor: '#78350f',
      textColor: '#292524',
      mutedTextColor: '#78716c',
      fontKey: 'klasik',
      logoSizeMm: 20
    }
  },
  {
    id: 'samudra-hijau',
    label: 'Samudra Hijau',
    description: 'Lanskap gradasi hijau segar dengan bingkai ganda.',
    swatch: ['#ecfdf5', '#059669'],
    patch: {
      orientation: 'landscape',
      backgroundStyle: 'gradient',
      backgroundColor: '#ecfdf5',
      backgroundGradientTo: '#d1fae5',
      borderColor: '#059669',
      borderWidth: 2,
      borderStyle: 'double',
      headingColor: '#065f46',
      textColor: '#064e3b',
      mutedTextColor: '#047857',
      fontKey: 'serifElegan',
      logoSizeMm: 18
    }
  }
];

/** Format nomor sertifikat berikutnya dari pengaturan template (sequence mulai dari 1). */
export function formatCertificateNumber(
  template: Pick<CertificateTemplate, 'certNumberPrefix' | 'certNumberStart' | 'certNumberDigits'>,
  sequence: number,
  dateIso?: string
): string {
  const digits = Math.max(0, Math.min(8, Math.round(template.certNumberDigits ?? 3)));
  const num = String(Math.max(0, template.certNumberStart ?? 1) + Math.max(0, sequence - 1)).padStart(digits, '0');
  const prefix = (template.certNumberPrefix ?? '').trim();
  if (prefix) return `${prefix}${num}`;
  const months = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const date = dateIso ? new Date(`${dateIso}T00:00:00`) : new Date();
  const valid = Number.isFinite(date.getTime());
  return `${num.padStart(Math.max(3, digits), '0')}/SMP45-3/${months[valid ? date.getMonth() : 0]}/${valid ? date.getFullYear() : new Date().getFullYear()}`;
}
