import { boolOr, colorOr, numberIn, oneOf, textOr } from './templateUtils';
import { readText, STORAGE_KEYS, writeText } from './storage';

export type CertBackgroundStyle = 'solid' | 'gradient';
export type CertBorderStyle = 'double' | 'single' | 'none';
export type CertFontKey = 'serifElegan' | 'sansModern' | 'klasik' | 'tulisTangan';
export type CertOrientation = 'landscape' | 'portrait';
export type CertSizeId = 'a4-landscape' | 'a4-portrait' | 'f4-landscape' | 'f4-portrait' | 'a5-portrait';
export type CertPatternId = 'none' | 'dots' | 'grid' | 'diagonal' | 'floral' | 'islamic' | 'batik' | 'rays' | 'confetti' | 'waves' | 'hexagon' | 'crosshatch' | 'scales' | 'chevron' | 'marble';
export type CertCornerId = 'none' | 'classic' | 'floral' | 'geometric' | 'islamic' | 'baroque' | 'art-deco' | 'laurel' | 'modern';
export type CertSealId = 'none' | 'gold' | 'line';
export type CertBorderDesignId =
  | 'none'
  | 'royal-gold'
  | 'victorian'
  | 'triple-classic'
  | 'islamic-arch'
  | 'batik-edge'
  | 'modern-corner'
  | 'laurel-frame'
  | 'double-gold'
  | 'minimal-inner';

export const CERT_SIZES: Record<CertSizeId, { label: string; widthMm: number; heightMm: number }> = {
  'a4-landscape': { label: 'A4 Lanskap · 297×210', widthMm: 297, heightMm: 210 },
  'a4-portrait': { label: 'A4 Potret · 210×297', widthMm: 210, heightMm: 297 },
  'f4-landscape': { label: 'F4 Lanskap · 330×215', widthMm: 330, heightMm: 215 },
  'f4-portrait': { label: 'F4 Potret · 215×330', widthMm: 215, heightMm: 330 },
  'a5-portrait': { label: 'A5 Potret · 148×210', widthMm: 148, heightMm: 210 }
};
export type CertSignerMode = 'image' | 'qr' | 'script';
export type CertKopLayout = 'center' | 'left' | 'right';
export type CertKopMode = 'lengkap' | 'sederhana' | 'tanpa';
export type CertBlockId = 'header' | 'title' | 'subtitle' | 'name' | 'body' | 'closing' | 'signers';

export interface CertElement {
  id: string;
  assetId: string;
  x: number;
  y: number;
  sizeMm: number;
  rotation: number;
  /** Kosong berarti mengikuti warna bingkai template. */
  color: string;
  opacity: number;
  locked: boolean;
}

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
  backgroundPattern: CertPatternId;
  cornerStyle: CertCornerId;
  marginMm: number;
  kopMode: CertKopMode;
  sealStyle: CertSealId;
  borderDesign: CertBorderDesignId;
  elements: CertElement[];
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
  backgroundPattern: 'none',
  cornerStyle: 'classic',
  marginMm: 13,
  kopMode: 'sederhana',
  sealStyle: 'none',
  borderDesign: 'none',
  elements: [],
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
    marginMm: numberIn(value.marginMm, 6, 30, 13),
    kopMode: oneOf(value.kopMode, ['lengkap', 'sederhana', 'tanpa'] as const, 'sederhana'),
    backgroundPattern: oneOf(
      value.backgroundPattern,
      ['none', 'dots', 'grid', 'diagonal', 'floral', 'islamic', 'batik', 'rays', 'confetti', 'waves', 'hexagon', 'crosshatch', 'scales', 'chevron', 'marble'] as const,
      'none'
    ),
    cornerStyle: oneOf(
      value.cornerStyle,
      ['none', 'classic', 'floral', 'geometric', 'islamic', 'baroque', 'art-deco', 'laurel', 'modern'] as const,
      'classic'
    ),
    sealStyle: oneOf(value.sealStyle, ['none', 'gold', 'line'] as const, 'none'),
    borderDesign: oneOf(
      value.borderDesign,
      [
        'none',
        'royal-gold',
        'victorian',
        'triple-classic',
        'islamic-arch',
        'batik-edge',
        'modern-corner',
        'laurel-frame',
        'double-gold',
        'minimal-inner'
      ] as const,
      'none'
    ),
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
    elements: (Array.isArray(value.elements) ? value.elements : [])
      .slice(0, 40)
      .map((element, index) => ({
        id: typeof element?.id === 'string' && element.id ? element.id.slice(0, 60) : `el-${index}`,
        assetId:
          typeof element?.assetId === 'string' && CERT_ELEMENT_ASSETS.some((item) => item.id === element.assetId)
            ? element.assetId
            : '',
        x: numberIn(element?.x, -200, 200, 0),
        y: numberIn(element?.y, -200, 200, 0),
        sizeMm: numberIn(element?.sizeMm, 4, 150, 24),
        rotation: numberIn(element?.rotation, -180, 180, 0),
        color: colorOr(element?.color, ''),
        opacity: numberIn(element?.opacity, 0.05, 1, 1),
        locked: element?.locked === true
      }))
      .filter((element) => element.assetId.length > 0),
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

export type CertPresetCategory =
  | 'penghargaan'
  | 'akademik'
  | 'nonakademik'
  | 'beasiswa'
  | 'organisasi'
  | 'peserta'
  | 'kegiatan'
  | 'ldks'
  | 'osis'
  | 'pramuka'
  | 'phbn'
  | 'phbi'
  | 'kokurikuler';

export const CERT_PRESET_CATEGORIES: Array<{ id: CertPresetCategory | 'semua'; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'penghargaan', label: 'Penghargaan' },
  { id: 'akademik', label: 'Prestasi Akademik' },
  { id: 'nonakademik', label: 'Prestasi Nonakademik' },
  { id: 'beasiswa', label: 'Beasiswa' },
  { id: 'organisasi', label: 'Organisasi' },
  { id: 'peserta', label: 'Peserta Kegiatan' },
  { id: 'kegiatan', label: 'Kegiatan Sekolah' },
  { id: 'ldks', label: 'LDKS' },
  { id: 'osis', label: 'OSIS' },
  { id: 'pramuka', label: 'Pramuka' },
  { id: 'phbn', label: 'PHBN' },
  { id: 'phbi', label: 'PHBI' },
  { id: 'kokurikuler', label: 'Kokurikuler' }
];

export interface CertificatePreset {
  id: string;
  label: string;
  description: string;
  category: CertPresetCategory;
  swatch: [string, string];
  patch: Partial<CertificateTemplate>;
}

/** Model piagam bawaan berbasis data: lanskap dan potret, beragam warna dan gaya bingkai. */
const LEGACY_CERTIFICATE_PRESETS: Array<Omit<CertificatePreset, 'category'>> = [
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

/** Susunan blok bawaan dengan penyesuaian per model (geser/skala/rotasi). */
export function certBlockLayout(
  patch: Partial<Record<CertBlockId, Partial<CertBlockTransform>>> = {}
): Record<CertBlockId, CertBlockTransform> {
  const base = DEFAULT_CERTIFICATE_TEMPLATE.blockTransforms;
  const result = { ...base };
  for (const [id, value] of Object.entries(patch) as Array<[CertBlockId, Partial<CertBlockTransform>]>) {
    result[id] = { ...base[id], ...value };
  }
  return result;
}

interface PresetSpec {
  id: string;
  label: string;
  description: string;
  category: CertPresetCategory;
  swatch: [string, string];
  orientation?: CertOrientation;
  bg: string;
  bgTo?: string;
  gradient?: boolean;
  border: string;
  borderWidth?: number;
  borderStyle?: CertBorderStyle;
  heading: string;
  text: string;
  muted: string;
  font: CertFontKey;
  kop?: CertKopLayout;
  logo?: number;
  showLogo?: boolean;
  layout?: Partial<Record<CertBlockId, Partial<CertBlockTransform>>>;
}

function makePreset(spec: PresetSpec): CertificatePreset {
  return {
    id: spec.id,
    label: spec.label,
    description: spec.description,
    category: spec.category,
    swatch: spec.swatch,
    patch: {
      orientation: spec.orientation ?? 'landscape',
      kopLayout: spec.kop ?? 'center',
      backgroundStyle: spec.gradient ? 'gradient' : 'solid',
      backgroundColor: spec.bg,
      backgroundGradientTo: spec.bgTo ?? spec.bg,
      borderColor: spec.border,
      borderWidth: spec.borderWidth ?? 2,
      borderStyle: spec.borderStyle ?? 'double',
      headingColor: spec.heading,
      textColor: spec.text,
      mutedTextColor: spec.muted,
      fontKey: spec.font,
      showLogo: spec.showLogo ?? true,
      logoSizeMm: spec.logo ?? 18,
      blockTransforms: certBlockLayout(spec.layout)
    }
  };
}

const LEGACY_PRESET_CATEGORIES: Record<string, CertPresetCategory> = {
  'royal-lanskap': 'penghargaan',
  'potret-emas': 'penghargaan',
  'modern-biru': 'akademik',
  'minimal-putih': 'peserta',
  'neon-malam': 'nonakademik',
  'senja-ceria': 'nonakademik',
  'pergamen-klasik': 'kegiatan',
  'samudra-hijau': 'akademik'
};

/** Pustaka model piagam: 50 desain berbeda kategori, warna, font, dan komposisi. */
const LIBRARY_CERTIFICATE_PRESETS: CertificatePreset[] = [
  // Penghargaan
  makePreset({ id: 'piagam-klasik-emas', label: 'Piagam Klasik Emas', category: 'penghargaan', description: 'Krem hangat, bingkai emas ganda, serif klasik.', swatch: ['#fffdf5', '#b45309'], bg: '#fffdf5', border: '#b45309', heading: '#78350f', text: '#292524', muted: '#78716c', font: 'klasik', layout: { title: { y: -3, scale: 1.05 } } }),
  makePreset({ id: 'piagam-kerajaan-navy', label: 'Piagam Kerajaan Navy', category: 'penghargaan', description: 'Navy gelap dengan aksen emas, potret megah.', swatch: ['#0f1e46', '#d4af37'], orientation: 'portrait', gradient: true, bg: '#0f1e46', bgTo: '#16295e', border: '#d4af37', heading: '#f5e6b8', text: '#e8edf7', muted: '#b9c4da', font: 'serifElegan', layout: { name: { scale: 1.08 } } }),
  makePreset({ id: 'penghargaan-elegan-hijau', label: 'Penghargaan Elegan Hijau', category: 'penghargaan', description: 'Hijau zamrud tenang dengan serif elegan.', swatch: ['#f2fbf5', '#047857'], bg: '#f2fbf5', border: '#047857', heading: '#064e3b', text: '#134e4a', muted: '#6b7280', font: 'serifElegan' }),
  makePreset({ id: 'penghargaan-modern-ungu', label: 'Penghargaan Modern Ungu', category: 'penghargaan', description: 'Gradasi ungu lembut, sans modern.', swatch: ['#f5f3ff', '#6d28d9'], gradient: true, bg: '#f5f3ff', bgTo: '#ede9fe', border: '#6d28d9', heading: '#4c1d95', text: '#1e1b4b', muted: '#6b7280', font: 'sansModern' }),
  makePreset({ id: 'penghargaan-minimal-charcoal', label: 'Penghargaan Minimal Charcoal', category: 'penghargaan', description: 'Putih bersih, garis arang tipis, hemat tinta.', swatch: ['#ffffff', '#334155'], bg: '#ffffff', border: '#334155', borderWidth: 1, borderStyle: 'single', heading: '#0f172a', text: '#334155', muted: '#64748b', font: 'sansModern', logo: 14 }),
  makePreset({ id: 'penghargaan-merah-putih', label: 'Penghargaan Merah Putih', category: 'penghargaan', description: 'Semangat nasional merah bersih.', swatch: ['#fff1f2', '#dc2626'], gradient: true, bg: '#fff1f2', bgTo: '#ffffff', border: '#dc2626', heading: '#991b1b', text: '#1f2937', muted: '#6b7280', font: 'sansModern' }),

  // Prestasi akademik
  makePreset({ id: 'akademik-biru-emas', label: 'Akademik Biru Emas', category: 'akademik', description: 'Biru akademik dengan bingkai emas.', swatch: ['#eff6ff', '#1d4ed8'], gradient: true, bg: '#eff6ff', bgTo: '#dbeafe', border: '#1d4ed8', heading: '#1e3a8a', text: '#0f172a', muted: '#475569', font: 'serifElegan' }),
  makePreset({ id: 'akademik-hijau-segar', label: 'Akademik Hijau Segar', category: 'akademik', description: 'Hijau segar untuk juara kelas.', swatch: ['#ecfdf5', '#059669'], gradient: true, bg: '#ecfdf5', bgTo: '#d1fae5', border: '#059669', heading: '#065f46', text: '#064e3b', muted: '#047857', font: 'sansModern' }),
  makePreset({ id: 'akademik-putih-bersih', label: 'Akademik Putih Bersih', category: 'akademik', description: 'Minimalis abu-biru, fokus pada teks.', swatch: ['#ffffff', '#94a3b8'], bg: '#ffffff', border: '#94a3b8', borderWidth: 1, borderStyle: 'single', heading: '#0f172a', text: '#1e293b', muted: '#64748b', font: 'sansModern', logo: 14, layout: { title: { scale: 0.95 }, body: { scale: 0.95 } } }),
  makePreset({ id: 'akademik-navy-cerah', label: 'Akademik Navy Cerah', category: 'akademik', description: 'Indigo cerah untuk olimpiade.', swatch: ['#e0e7ff', '#312e81'], gradient: true, bg: '#e0e7ff', bgTo: '#c7d2fe', border: '#312e81', heading: '#1e1b4b', text: '#111827', muted: '#4b5563', font: 'serifElegan' }),
  makePreset({ id: 'akademik-ungu-muda', label: 'Akademik Ungu Muda', category: 'akademik', description: 'Ungu lembut untuk lomba literasi.', swatch: ['#faf5ff', '#7e22ce'], gradient: true, bg: '#faf5ff', bgTo: '#f3e8ff', border: '#7e22ce', heading: '#581c87', text: '#1e1b4b', muted: '#6b7280', font: 'serifElegan' }),
  makePreset({ id: 'akademik-teal', label: 'Akademik Teal', category: 'akademik', description: 'Teal tenang untuk kompetisi sains.', swatch: ['#f0fdfa', '#0f766e'], gradient: true, bg: '#f0fdfa', bgTo: '#ccfbf1', border: '#0f766e', heading: '#134e4a', text: '#042f2e', muted: '#0f766e', font: 'sansModern' }),

  // Prestasi nonakademik
  makePreset({ id: 'nonakademik-oranye-ceria', label: 'Nonakademik Oranye Ceria', category: 'nonakademik', description: 'Oranye hangat untuk lomba seni.', swatch: ['#fff7ed', '#ea580c'], gradient: true, bg: '#fff7ed', bgTo: '#ffedd5', border: '#ea580c', heading: '#9a3412', text: '#431407', muted: '#9a3412', font: 'sansModern' }),
  makePreset({ id: 'nonakademik-pink-lembut', label: 'Nonakademik Pink Lembut', category: 'nonakademik', description: 'Pink lembut untuk festival budaya.', swatch: ['#fdf2f8', '#db2777'], gradient: true, bg: '#fdf2f8', bgTo: '#fce7f3', border: '#db2777', heading: '#831843', text: '#3b0764', muted: '#9d174d', font: 'serifElegan' }),
  makePreset({ id: 'nonakademik-sunset', label: 'Nonakademik Sunset', category: 'nonakademik', description: 'Gradasi senja hangat untuk panggung.', swatch: ['#fff1e6', '#f97316'], gradient: true, bg: '#fff1e6', bgTo: '#ffe4e6', border: '#f97316', heading: '#7c2d12', text: '#431407', muted: '#9a3412', font: 'sansModern' }),
  makePreset({ id: 'nonakademik-hijau-limau', label: 'Nonakademik Hijau Limau', category: 'nonakademik', description: 'Hijau limau segar untuk olahraga.', swatch: ['#f7fee7', '#65a30d'], gradient: true, bg: '#f7fee7', bgTo: '#ecfccb', border: '#65a30d', heading: '#365314', text: '#1a2e05', muted: '#4d7c0f', font: 'sansModern' }),
  makePreset({ id: 'nonakademik-biru-laut', label: 'Nonakademik Biru Laut', category: 'nonakademik', description: 'Biru laut dalam untuk ekstrakurikuler.', swatch: ['#ecfeff', '#0891b2'], gradient: true, bg: '#ecfeff', bgTo: '#cffafe', border: '#0891b2', heading: '#164e63', text: '#083344', muted: '#0e7490', font: 'serifElegan' }),

  // Beasiswa
  makePreset({ id: 'beasiswa-emas-biru', label: 'Beasiswa Emas Biru', category: 'beasiswa', description: 'Krem emas dengan judul biru prestasi.', swatch: ['#fffbeb', '#d97706'], gradient: true, bg: '#fffbeb', bgTo: '#fef3c7', border: '#d97706', heading: '#1e3a8a', text: '#1f2937', muted: '#92400e', font: 'serifElegan' }),
  makePreset({ id: 'beasiswa-hijau-harapan', label: 'Beasiswa Hijau Harapan', category: 'beasiswa', description: 'Hijau harapan untuk penerima beasiswa.', swatch: ['#f0fdf4', '#16a34a'], gradient: true, bg: '#f0fdf4', bgTo: '#dcfce7', border: '#16a34a', heading: '#14532d', text: '#052e16', muted: '#15803d', font: 'sansModern' }),
  makePreset({ id: 'beasiswa-ungu-elegan', label: 'Beasiswa Ungu Elegan', category: 'beasiswa', description: 'Ungu elegan untuk beasiswa prestasi.', swatch: ['#f5f3ff', '#8b5cf6'], gradient: true, bg: '#f5f3ff', bgTo: '#ede9fe', border: '#8b5cf6', heading: '#4c1d95', text: '#1e1b4b', muted: '#6d28d9', font: 'serifElegan' }),
  makePreset({ id: 'beasiswa-cream-warm', label: 'Beasiswa Krem Hangat', category: 'beasiswa', description: 'Krem klasik untuk beasiswa yayasan.', swatch: ['#fffaf0', '#a16207'], bg: '#fffaf0', border: '#a16207', heading: '#713f12', text: '#292524', muted: '#78716c', font: 'klasik' }),

  // Organisasi
  makePreset({ id: 'osis-biru-tegas', label: 'OSIS Biru Tegas', category: 'osis', description: 'Biru tegas untuk pengurus OSIS.', swatch: ['#eff6ff', '#1d4ed8'], gradient: true, bg: '#eff6ff', bgTo: '#e0e7ff', border: '#1d4ed8', heading: '#172554', text: '#111827', muted: '#475569', font: 'sansModern' }),
  makePreset({ id: 'osis-merah-putih', label: 'OSIS Merah Putih', category: 'osis', description: 'Merah putih untuk kepengurusan OSIS.', swatch: ['#fef2f2', '#b91c1c'], gradient: true, bg: '#fef2f2', bgTo: '#fee2e2', border: '#b91c1c', heading: '#7f1d1d', text: '#1f2937', muted: '#991b1b', font: 'sansModern' }),
  makePreset({ id: 'pramuka-coklat-hijau', label: 'Pramuka Coklat Hijau', category: 'pramuka', description: 'Coklat-hijau khas kepramukaan.', swatch: ['#fefce8', '#854d0e'], gradient: true, bg: '#fefce8', bgTo: '#ecfccb', border: '#854d0e', heading: '#365314', text: '#1a2e05', muted: '#4d7c0f', font: 'sansModern' }),
  makePreset({ id: 'organisasi-ungu-modern', label: 'Organisasi Ungu Modern', category: 'organisasi', description: 'Ungu modern untuk pengurus ekstrakurikuler.', swatch: ['#faf5ff', '#6d28d9'], gradient: true, bg: '#faf5ff', bgTo: '#ede9fe', border: '#6d28d9', heading: '#3b0764', text: '#1e1b4b', muted: '#7e22ce', font: 'sansModern' }),

  // Peserta kegiatan
  makePreset({ id: 'peserta-bersih-biru', label: 'Peserta Bersih Biru', category: 'peserta', description: 'Biru bersih untuk sertifikat peserta.', swatch: ['#ffffff', '#2563eb'], bg: '#ffffff', border: '#2563eb', borderWidth: 1, borderStyle: 'single', heading: '#1e3a8a', text: '#0f172a', muted: '#64748b', font: 'sansModern', logo: 14 }),
  makePreset({ id: 'peserta-hangat', label: 'Peserta Hangat', category: 'peserta', description: 'Kuning hangat untuk seminar.', swatch: ['#fff7ed', '#d97706'], gradient: true, bg: '#fff7ed', bgTo: '#fef3c7', border: '#d97706', heading: '#92400e', text: '#431407', muted: '#b45309', font: 'sansModern' }),
  makePreset({ id: 'peserta-alam', label: 'Peserta Alam', category: 'peserta', description: 'Hijau alam untuk kegiatan luar sekolah.', swatch: ['#f0fdf4', '#15803d'], gradient: true, bg: '#f0fdf4', bgTo: '#ecfdf5', border: '#15803d', heading: '#14532d', text: '#052e16', muted: '#166534', font: 'serifElegan' }),
  makePreset({ id: 'peserta-minimal', label: 'Peserta Minimal', category: 'peserta', description: 'Minimal abu untuk cetak hemat tinta.', swatch: ['#ffffff', '#cbd5e1'], bg: '#ffffff', border: '#cbd5e1', borderWidth: 1, borderStyle: 'single', heading: '#334155', text: '#0f172a', muted: '#64748b', font: 'sansModern', logo: 12 }),

  // Kegiatan sekolah
  makePreset({ id: 'kegiatan-nasional-merah', label: 'Kegiatan Nasional Merah', category: 'kegiatan', description: 'Merah nasional untuk upacara dan PHBN.', swatch: ['#fff1f2', '#dc2626'], gradient: true, bg: '#fff1f2', bgTo: '#ffe4e6', border: '#dc2626', heading: '#7f1d1d', text: '#1f2937', muted: '#991b1b', font: 'sansModern' }),
  makePreset({ id: 'kegiatan-islami-hijau-emas', label: 'Kegiatan Islami Hijau Emas', category: 'kegiatan', description: 'Hijau-emas untuk kegiatan keagamaan.', swatch: ['#f0fdf4', '#047857'], gradient: true, bg: '#f0fdf4', bgTo: '#ecfdf5', border: '#047857', heading: '#78350f', text: '#064e3b', muted: '#047857', font: 'serifElegan' }),
  makePreset({ id: 'kegiatan-batik-coklat', label: 'Kegiatan Batik Coklat', category: 'kegiatan', description: 'Coklat batik untuk kegiatan budaya.', swatch: ['#fdf6ec', '#92400e'], gradient: true, bg: '#fdf6ec', bgTo: '#f5e6cc', border: '#92400e', heading: '#78350f', text: '#292524', muted: '#78716c', font: 'klasik' }),
  makePreset({ id: 'kegiatan-sekolah-navy', label: 'Kegiatan Sekolah Navy', category: 'kegiatan', description: 'Navy resmi untuk kegiatan sekolah.', swatch: ['#eef2ff', '#1e40af'], gradient: true, bg: '#eef2ff', bgTo: '#e0e7ff', border: '#1e40af', heading: '#1e3a8a', text: '#111827', muted: '#475569', font: 'sansModern' }),

  // LDKS
  makePreset({ id: 'ldks-kepemimpinan-emas', label: 'LDKS Kepemimpinan Emas', category: 'ldks', description: 'Gelap berwibawa dengan aksen emas kepemimpinan.', swatch: ['#0b1220', '#f59e0b'], gradient: true, bg: '#0b1220', bgTo: '#1e293b', border: '#f59e0b', heading: '#fde68a', text: '#f8fafc', muted: '#cbd5e1', font: 'sansModern', layout: { title: { y: -2, scale: 1.1 }, name: { scale: 1.06 } } }),
  makePreset({ id: 'ldks-modern-biru', label: 'LDKS Modern Biru', category: 'ldks', description: 'Biru modern untuk peserta LDKS.', swatch: ['#eff6ff', '#2563eb'], gradient: true, bg: '#eff6ff', bgTo: '#dbeafe', border: '#2563eb', heading: '#1e3a8a', text: '#0f172a', muted: '#475569', font: 'sansModern' }),

  // PHBN
  makePreset({ id: 'phbn-kemerdekaan', label: 'PHBN Kemerdekaan', category: 'phbn', description: 'Merah putih untuk Hari Kemerdekaan.', swatch: ['#fff1f2', '#b91c1c'], gradient: true, bg: '#fff1f2', bgTo: '#fee2e2', border: '#b91c1c', heading: '#7f1d1d', text: '#1f2937', muted: '#991b1b', font: 'sansModern' }),
  makePreset({ id: 'phbn-pendidikan', label: 'PHBN Hari Pendidikan', category: 'phbn', description: 'Hijau pendidikan untuk Hardiknas.', swatch: ['#ecfdf5', '#059669'], gradient: true, bg: '#ecfdf5', bgTo: '#d1fae5', border: '#059669', heading: '#064e3b', text: '#022c22', muted: '#047857', font: 'serifElegan' }),
  makePreset({ id: 'phbn-sumpah-pemuda', label: 'PHBN Sumpah Pemuda', category: 'phbn', description: 'Kuning semangat untuk Sumpah Pemuda.', swatch: ['#fefce8', '#ca8a04'], gradient: true, bg: '#fefce8', bgTo: '#fef9c3', border: '#ca8a04', heading: '#713f12', text: '#422006', muted: '#a16207', font: 'sansModern' }),

  // PHBI
  makePreset({ id: 'phbi-maulid', label: 'PHBI Maulid Nabi', category: 'phbi', description: 'Hijau Islami untuk Maulid Nabi.', swatch: ['#f0fdf4', '#15803d'], gradient: true, bg: '#f0fdf4', bgTo: '#dcfce7', border: '#15803d', heading: '#14532d', text: '#052e16', muted: '#166534', font: 'serifElegan' }),
  makePreset({ id: 'phbi-ramadhan', label: 'PHBI Ramadhan', category: 'phbi', description: 'Malam ungu untuk kegiatan Ramadhan.', swatch: ['#1e1b4b', '#c4b5fd'], gradient: true, bg: '#1e1b4b', bgTo: '#312e81', border: '#c4b5fd', heading: '#ede9fe', text: '#e0e7ff', muted: '#c7d2fe', font: 'serifElegan', layout: { title: { scale: 1.08 } } }),

  // Kokurikuler
  makePreset({ id: 'kokurikuler-hijau', label: 'Kokurikuler Hijau', category: 'kokurikuler', description: 'Hijau pembiasaan karakter.', swatch: ['#f7fee7', '#4d7c0f'], gradient: true, bg: '#f7fee7', bgTo: '#ecfccb', border: '#4d7c0f', heading: '#1a2e05', text: '#1a2e05', muted: '#3f6212', font: 'sansModern' }),
  makePreset({ id: 'kokurikuler-biru', label: 'Kokurikuler Biru', category: 'kokurikuler', description: 'Biru tenang untuk kegiatan pembiasaan.', swatch: ['#f0f9ff', '#0369a1'], gradient: true, bg: '#f0f9ff', bgTo: '#e0f2fe', border: '#0369a1', heading: '#082f49', text: '#082f49', muted: '#075985', font: 'sansModern' })
];

export const CERTIFICATE_PRESETS: CertificatePreset[] = [
  ...LEGACY_CERTIFICATE_PRESETS.map((preset) => ({
    ...preset,
    category: LEGACY_PRESET_CATEGORIES[preset.id] ?? 'penghargaan'
  })),
  ...LIBRARY_CERTIFICATE_PRESETS
];

/** Patch model yang juga menyesuaikan ukuran kertas bila orientasinya berubah. */
export function certificatePresetPatch(
  current: Pick<CertificateTemplate, 'sizeId'>,
  preset: CertificatePreset
): Partial<CertificateTemplate> {
  const patch: Partial<CertificateTemplate> = { ...preset.patch };
  if (patch.orientation) {
    const wantPortrait = patch.orientation === 'portrait';
    const size = CERT_SIZES[current.sizeId] ?? CERT_SIZES['a4-landscape'];
    const isPortrait = size.heightMm > size.widthMm;
    if (wantPortrait !== isPortrait) patch.sizeId = wantPortrait ? 'a4-portrait' : 'a4-landscape';
  }
  return patch;
}

export interface CertificateTextPreset {
  id: string;
  label: string;
  category: CertPresetCategory;
  title?: string;
  subtitle?: string;
  bodyText: string;
}

/** Contoh kalimat isi piagam siap pakai (tetap dapat diedit). */
export const CERTIFICATE_TEXT_PRESETS: CertificateTextPreset[] = [
  {
    id: 'penghargaan',
    label: 'Penghargaan umum',
    category: 'penghargaan',
    title: 'PIAGAM PENGHARGAAN',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan sebagai bentuk penghargaan dan apresiasi atas dedikasi, partisipasi, serta kontribusi yang telah diberikan dalam kegiatan {achievement}.'
  },
  {
    id: 'siswa-teladan',
    label: 'Siswa teladan',
    category: 'penghargaan',
    title: 'PIAGAM PENGHARGAAN',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan sebagai penghargaan atas keteladanan, kedisiplinan, dan sikap positif yang telah ditunjukkan selama mengikuti kegiatan di {school}.'
  },
  {
    id: 'akademik',
    label: 'Prestasi akademik',
    category: 'akademik',
    title: 'SERTIFIKAT PRESTASI AKADEMIK',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas prestasi dan pencapaian luar biasa dalam bidang akademik sebagai {achievement}.'
  },
  {
    id: 'nonakademik',
    label: 'Prestasi nonakademik',
    category: 'nonakademik',
    title: 'SERTIFIKAT PRESTASI',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan sebagai penghargaan atas prestasi dan kemampuan yang telah ditunjukkan dalam bidang {achievement}.'
  },
  {
    id: 'juara-lomba',
    label: 'Juara lomba',
    category: 'akademik',
    title: 'SERTIFIKAT JUARA',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan sebagai penghargaan atas keberhasilan meraih {achievement} dalam kegiatan lomba yang diselenggarakan oleh {school}.'
  },
  {
    id: 'beasiswa',
    label: 'Penerima beasiswa',
    category: 'beasiswa',
    title: 'SERTIFIKAT BEASISWA',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan sebagai penerima beasiswa {achievement} atas prestasi, dedikasi, dan/atau kriteria yang telah ditetapkan.'
  },
  {
    id: 'pengurus',
    label: 'Pengurus organisasi',
    category: 'organisasi',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan sebagai bentuk pengakuan atas kepercayaan dan tanggung jawab yang telah diemban sebagai pengurus {achievement}.'
  },
  {
    id: 'anggota',
    label: 'Anggota organisasi',
    category: 'organisasi',
    title: 'SERTIFIKAT KEANGGOTAAN',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan kepada yang bersangkutan sebagai anggota {achievement} yang telah berpartisipasi dan berkontribusi dalam kegiatan organisasi.'
  },
  {
    id: 'peserta',
    label: 'Peserta kegiatan',
    category: 'peserta',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas partisipasi dan keikutsertaan sebagai peserta dalam kegiatan {achievement}.'
  },
  {
    id: 'panitia',
    label: 'Kepanitiaan',
    category: 'kegiatan',
    title: 'SERTIFIKAT KEPANITIAAN',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas dedikasi dan tanggung jawab sebagai panitia dalam penyelenggaraan kegiatan {achievement}.'
  },
  {
    id: 'narasumber',
    label: 'Narasumber',
    category: 'kegiatan',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas dedikasi dan kontribusi sebagai narasumber dalam kegiatan {achievement}.'
  },
  {
    id: 'pembimbing',
    label: 'Pembimbing',
    category: 'kegiatan',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas peran dan kontribusi sebagai pembimbing dalam kegiatan {achievement}.'
  },
  {
    id: 'pelatih',
    label: 'Pelatih',
    category: 'kegiatan',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas peran dan dedikasi sebagai pelatih dalam kegiatan {achievement}.'
  },
  {
    id: 'juri',
    label: 'Juri',
    category: 'kegiatan',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas peran dan tanggung jawab sebagai juri dalam kegiatan {achievement}.'
  },
  {
    id: 'fasilitator',
    label: 'Fasilitator',
    category: 'kegiatan',
    title: 'SERTIFIKAT',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas peran dan kontribusi sebagai fasilitator dalam kegiatan {achievement}.'
  },
  {
    id: 'penyelesaian-program',
    label: 'Penyelesaian program',
    category: 'kegiatan',
    title: 'SERTIFIKAT PENYELESAIAN',
    subtitle: 'Diberikan kepada:',
    bodyText:
      'Diberikan atas keberhasilan menyelesaikan program {achievement} dengan baik dan penuh tanggung jawab.'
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


// ---------------------------------------------------------------------------
// Aset desain piagam: pola latar, ornamen sudut, emblem, tata letak, jenis dokumen.
// Semua definisi data agar dapat ditambah tanpa mengubah alur editor.
// ---------------------------------------------------------------------------

export const CERT_PATTERNS: Array<{ id: CertPatternId; label: string }> = [
  { id: 'none', label: 'Tanpa pola' },
  { id: 'dots', label: 'Titik halus' },
  { id: 'grid', label: 'Garis kotak' },
  { id: 'diagonal', label: 'Garis diagonal' },
  { id: 'floral', label: 'Floral' },
  { id: 'islamic', label: 'Geometris islami' },
  { id: 'batik', label: 'Batik' },
  { id: 'rays', label: 'Sinar' },
  { id: 'confetti', label: 'Konfeti' },
  { id: 'waves', label: 'Gelombang' },
  { id: 'hexagon', label: 'Heksagon' },
  { id: 'crosshatch', label: 'Silang' },
  { id: 'scales', label: 'Sisik' },
  { id: 'chevron', label: 'Chevron' },
  { id: 'marble', label: 'Marmer' }
];

/** Warna hex dengan alfa tambahan (mis. #1e4fd6 + 0.16). */
export function certColorWithAlpha(color: string, alpha: number): string {
  const hex = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
      .toString(16)
      .padStart(2, '0');
    return `${hex}${a}`;
  }
  return color;
}

export interface CertPatternStyle {
  image: string;
  size: string;
}

/** Gaya latar pola untuk CSS (background-image + background-size). */
export function certPatternStyle(id: CertPatternId, color: string): CertPatternStyle | null {
  const c = certColorWithAlpha(color, 0.16);
  switch (id) {
    case 'dots':
      return { image: `radial-gradient(${c} 1px, transparent 1.2px)`, size: '7px 7px' };
    case 'grid':
      return {
        image: `linear-gradient(${c} 0.5px, transparent 0.5px), linear-gradient(90deg, ${c} 0.5px, transparent 0.5px)`,
        size: '10px 10px'
      };
    case 'diagonal':
      return { image: `repeating-linear-gradient(45deg, ${c} 0 0.6px, transparent 0.6px 8px)`, size: 'auto' };
    case 'floral':
      return {
        image: `radial-gradient(circle at 30% 30%, ${c} 1.4px, transparent 1.6px), radial-gradient(circle at 70% 70%, ${c} 1.4px, transparent 1.6px)`,
        size: '18px 18px'
      };
    case 'islamic':
      return {
        image: `repeating-conic-gradient(from 45deg at 50% 50%, ${c} 0deg 12deg, transparent 12deg 24deg)`,
        size: '22px 22px'
      };
    case 'batik':
      return {
        image: `radial-gradient(circle at 0 0, transparent 6px, ${c} 6.5px 7px, transparent 7.5px), radial-gradient(circle at 12px 12px, transparent 6px, ${c} 6.5px 7px, transparent 7.5px)`,
        size: '24px 24px'
      };
    case 'rays':
      return {
        image: `repeating-conic-gradient(from 0deg at 50% 0%, ${c} 0deg 3deg, transparent 3deg 7deg)`,
        size: 'auto'
      };
    case 'confetti':
      return {
        image: `radial-gradient(${c} 1.2px, transparent 1.4px), radial-gradient(${c} 1px, transparent 1.2px), radial-gradient(${c} 0.8px, transparent 1px)`,
        size: '26px 22px, 17px 29px, 11px 13px'
      };
    case 'waves':
      return {
        image: `radial-gradient(circle at 50% 100%, transparent 6px, ${c} 6.5px 7px, transparent 7.5px)`,
        size: '14px 7px'
      };
    case 'hexagon':
      return {
        image: `repeating-conic-gradient(from 0deg at 50% 50%, ${c} 0deg 30deg, transparent 30deg 60deg)`,
        size: '18px 18px'
      };
    case 'crosshatch':
      return {
        image: `repeating-linear-gradient(45deg, ${c} 0 0.6px, transparent 0.6px 7px), repeating-linear-gradient(-45deg, ${c} 0 0.6px, transparent 0.6px 7px)`,
        size: 'auto'
      };
    case 'scales':
      return {
        image: `radial-gradient(circle at 50% 0, transparent 7px, ${c} 7.5px 8px, transparent 8.5px)`,
        size: '16px 8px'
      };
    case 'chevron':
      return {
        image: `repeating-linear-gradient(135deg, ${c} 0 0.8px, transparent 0.8px 6px), repeating-linear-gradient(45deg, ${c} 0 0.8px, transparent 0.8px 6px)`,
        size: 'auto'
      };
    case 'marble':
      return {
        image: `radial-gradient(circle at 20% 30%, ${c} 0 8%, transparent 9%), radial-gradient(circle at 75% 65%, ${c} 0 6%, transparent 7%), radial-gradient(circle at 55% 20%, ${c} 0 4%, transparent 5%)`,
        size: '120px 90px'
      };
    default:
      return null;
  }
}

export const CERT_CORNERS: Array<{ id: CertCornerId; label: string; paths: string[] }> = [
  { id: 'none', label: 'Tanpa ornamen', paths: [] },
  {
    id: 'classic',
    label: 'Klasik',
    paths: ['M2 34 C2 16 16 2 34 2', 'M7 34 C7 20 20 7 34 7', 'M12 30 C18 18 18 18 30 12']
  },
  {
    id: 'floral',
    label: 'Floral',
    paths: ['M2 34 C10 22 12 10 34 2', 'M8 34 C14 26 20 20 34 8', 'M2 34 C14 30 30 14 34 2']
  },
  {
    id: 'geometric',
    label: 'Geometris',
    paths: ['M2 34 V14 L14 2 H34', 'M6 34 V16 L16 6 H34', 'M2 24 H10 L24 10 V2']
  },
  {
    id: 'islamic',
    label: 'Islami',
    paths: ['M2 34 C2 16 16 2 34 2', 'M12 34 C12 22 22 12 34 12', 'M2 24 L12 24 L24 12 L24 2']
  },
  {
    id: 'baroque',
    label: 'Barok',
    paths: ['M2 34 C4 20 12 8 26 4 C18 12 14 20 14 30', 'M8 34 C10 24 16 14 28 10', 'M2 26 C8 24 12 20 14 14']
  },
  {
    id: 'art-deco',
    label: 'Art deco',
    paths: ['M2 34 V18 H6 V10 H14 V6 H34', 'M6 34 V22 H10 V14 H18 V10 H34', 'M2 28 H10 L10 20 H18 L18 12']
  },
  {
    id: 'laurel',
    label: 'Laurel',
    paths: ['M4 34 C4 20 18 6 34 6', 'M10 32 C12 22 20 14 30 12', 'M6 24 C10 22 14 18 16 14']
  },
  {
    id: 'modern',
    label: 'Modern',
    paths: ['M2 34 V20 H20 V2 H34', 'M8 34 V26 H26 V8 H34']
  }
];

export interface CertBorderLayer {
  insetMm: number;
  widthMm: number;
  style: 'solid' | 'double' | 'dashed' | 'dotted';
  tone: 'border' | 'gold' | 'muted';
  opacity: number;
}

export interface CertBorderDesign {
  id: CertBorderDesignId;
  label: string;
  layers: CertBorderLayer[];
}

/** Lapisan bingkai tambahan; bisa dikombinasikan dengan bingkai utama. */
export const CERT_BORDER_DESIGNS: CertBorderDesign[] = [
  { id: 'none', label: 'Tanpa bingkai tambahan', layers: [] },
  {
    id: 'royal-gold',
    label: 'Royal emas',
    layers: [
      { insetMm: 9, widthMm: 1.1, style: 'double', tone: 'gold', opacity: 1 },
      { insetMm: 12, widthMm: 0.3, style: 'solid', tone: 'gold', opacity: 0.8 }
    ]
  },
  {
    id: 'victorian',
    label: 'Victoria',
    layers: [
      { insetMm: 8.5, widthMm: 0.7, style: 'dashed', tone: 'border', opacity: 0.85 },
      { insetMm: 11, widthMm: 0.3, style: 'solid', tone: 'muted', opacity: 0.7 }
    ]
  },
  {
    id: 'triple-classic',
    label: 'Tiga garis klasik',
    layers: [
      { insetMm: 8, widthMm: 0.9, style: 'solid', tone: 'border', opacity: 0.9 },
      { insetMm: 10, widthMm: 0.4, style: 'solid', tone: 'border', opacity: 0.7 },
      { insetMm: 12, widthMm: 0.9, style: 'solid', tone: 'border', opacity: 0.9 }
    ]
  },
  {
    id: 'islamic-arch',
    label: 'Lengkung islami',
    layers: [
      { insetMm: 9, widthMm: 0.8, style: 'double', tone: 'gold', opacity: 0.9 },
      { insetMm: 12, widthMm: 0.25, style: 'dotted', tone: 'border', opacity: 0.8 }
    ]
  },
  {
    id: 'batik-edge',
    label: 'Tepi batik',
    layers: [
      { insetMm: 9, widthMm: 0.6, style: 'dotted', tone: 'border', opacity: 0.9 },
      { insetMm: 11, widthMm: 0.3, style: 'solid', tone: 'gold', opacity: 0.8 },
      { insetMm: 13, widthMm: 0.6, style: 'dotted', tone: 'border', opacity: 0.9 }
    ]
  },
  {
    id: 'modern-corner',
    label: 'Modern',
    layers: [{ insetMm: 9, widthMm: 0.5, style: 'solid', tone: 'border', opacity: 0.8 }]
  },
  {
    id: 'laurel-frame',
    label: 'Laurel',
    layers: [
      { insetMm: 9, widthMm: 0.9, style: 'double', tone: 'border', opacity: 0.9 },
      { insetMm: 11.5, widthMm: 0.25, style: 'solid', tone: 'muted', opacity: 0.7 }
    ]
  },
  {
    id: 'double-gold',
    label: 'Ganda emas',
    layers: [
      { insetMm: 9, widthMm: 1.4, style: 'double', tone: 'gold', opacity: 1 },
      { insetMm: 12.5, widthMm: 0.3, style: 'solid', tone: 'gold', opacity: 0.9 }
    ]
  },
  {
    id: 'minimal-inner',
    label: 'Minimal dalam',
    layers: [{ insetMm: 10, widthMm: 0.3, style: 'solid', tone: 'muted', opacity: 0.7 }]
  }
];

export function certBorderDesignLayers(id: CertBorderDesignId): CertBorderLayer[] {
  return CERT_BORDER_DESIGNS.find((item) => item.id === id)?.layers ?? [];
}

export const CERT_SEALS: Array<{ id: CertSealId; label: string }> = [
  { id: 'none', label: 'Tanpa emblem' },
  { id: 'gold', label: 'Emblem emas (watermark)' },
  { id: 'line', label: 'Emblem garis (watermark)' }
];

export interface CertLayoutSpec {
  id: string;
  label: string;
  description: string;
  transforms: Record<CertBlockId, CertBlockTransform>;
}

export const CERT_LAYOUTS: CertLayoutSpec[] = [
  {
    id: 'classic-centered',
    label: 'Klasik terpusat',
    description: 'Kop dan judul di tengah, tanda tangan di kanan.',
    transforms: certBlockLayout()
  },
  {
    id: 'royal-frame',
    label: 'Royal berbingkai',
    description: 'Judul lebih besar, nama menonjol.',
    transforms: certBlockLayout({ title: { y: -2, scale: 1.08 }, name: { scale: 1.06 } })
  },
  {
    id: 'modern-asymmetric',
    label: 'Modern asimetris',
    description: 'Kop bergeser kiri, isi bergeser kanan.',
    transforms: certBlockLayout({
      header: { x: -8 },
      title: { x: 6, y: -3, scale: 1.05 },
      body: { x: 6 },
      signers: { x: 6 }
    })
  },
  {
    id: 'minimal-centered',
    label: 'Minimal terpusat',
    description: 'Ringkas dan seimbang.',
    transforms: certBlockLayout({ title: { scale: 0.95 }, name: { scale: 0.95 }, body: { scale: 0.95 } })
  },
  {
    id: 'islamic-arch',
    label: 'Arsitektur islami',
    description: 'Kop naik, judul dan isi lebih lapang.',
    transforms: certBlockLayout({ header: { y: -4 }, title: { y: 2, scale: 1.05 }, body: { y: 2 } })
  },
  {
    id: 'academic-medal',
    label: 'Medali akademik',
    description: 'Nama besar, penutup rapat ke bawah.',
    transforms: certBlockLayout({ name: { scale: 1.1 }, body: { y: 2 }, signers: { y: 4 } })
  }
];

export function certLayoutById(id: string): CertLayoutSpec {
  return CERT_LAYOUTS.find((item) => item.id === id) ?? CERT_LAYOUTS[0];
}

export type CertDocCategory = 'penghargaan' | 'prestasi' | 'keanggotaan' | 'kegiatan' | 'beasiswa' | 'profesional';

export const CERT_DOC_CATEGORIES: Array<{ id: CertDocCategory; label: string }> = [
  { id: 'penghargaan', label: 'Piagam Penghargaan' },
  { id: 'prestasi', label: 'Piagam Prestasi' },
  { id: 'keanggotaan', label: 'Keanggotaan & Jabatan' },
  { id: 'kegiatan', label: 'Sertifikat Kegiatan' },
  { id: 'beasiswa', label: 'Sertifikat Beasiswa' },
  { id: 'profesional', label: 'Profesional & Khusus' }
];

export interface CertDocType {
  id: string;
  label: string;
  category: CertDocCategory;
  title: string;
  body: string;
  presetId?: string;
}

const AWARD_BODY =
  'Diberikan sebagai bentuk penghargaan dan apresiasi atas dedikasi, partisipasi, serta kontribusi yang telah diberikan.';

export const CERT_DOC_TYPES: CertDocType[] = [
  { id: 'penghargaan-umum', label: 'Penghargaan umum', category: 'penghargaan', title: 'PIAGAM PENGHARGAAN', body: AWARD_BODY, presetId: 'piagam-klasik-emas' },
  { id: 'siswa-teladan', label: 'Siswa teladan', category: 'penghargaan', title: 'PIAGAM PENGHARGAAN', body: 'Diberikan sebagai penghargaan atas keteladanan, disiplin, dan sikap positif yang ditunjukkan selama mengikuti kegiatan sekolah.', presetId: 'penghargaan-elegan-hijau' },
  { id: 'siswa-berprestasi', label: 'Siswa berprestasi', category: 'penghargaan', title: 'PIAGAM PENGHARGAAN', body: 'Diberikan sebagai apresiasi atas prestasi, semangat belajar, dan kontribusi yang membanggakan sekolah.', presetId: 'akademik-biru-emas' },
  { id: 'dedikasi-guru', label: 'Dedikasi guru', category: 'penghargaan', title: 'PIAGAM APRESIASI', body: 'Diberikan sebagai penghargaan atas dedikasi, loyalitas, dan pengabdian yang telah diberikan dalam dunia pendidikan.', presetId: 'piagam-kerajaan-navy' },
  { id: 'kontribusi-sekolah', label: 'Kontribusi sekolah', category: 'penghargaan', title: 'PIAGAM PENGHARGAAN', body: 'Diberikan atas kontribusi nyata dalam mendukung program dan kemajuan sekolah.', presetId: 'kegiatan-sekolah-navy' },

  { id: 'juara-1', label: 'Juara 1', category: 'prestasi', title: 'SERTIFIKAT PRESTASI', body: 'Diberikan kepada yang bersangkutan atas prestasi dan pencapaian luar biasa sebagai Juara 1 dalam {achievement}.', presetId: 'akademik-biru-emas' },
  { id: 'juara-umum', label: 'Juara umum', category: 'prestasi', title: 'SERTIFIKAT PRESTASI', body: 'Diberikan sebagai penghargaan atas pencapaian terbaik dan konsistensi prestasi yang telah diraih.', presetId: 'piagam-kerajaan-navy' },
  { id: 'akademik', label: 'Prestasi akademik', category: 'prestasi', title: 'SERTIFIKAT PRESTASI AKADEMIK', body: 'Diberikan atas prestasi dan pencapaian luar biasa dalam bidang akademik sebagai {achievement}.', presetId: 'akademik-navy-cerah' },
  { id: 'nonakademik', label: 'Prestasi nonakademik', category: 'prestasi', title: 'SERTIFIKAT PRESTASI', body: 'Diberikan sebagai penghargaan atas prestasi dan kemampuan yang telah ditunjukkan dalam bidang {achievement}.', presetId: 'nonakademik-oranye-ceria' },
  { id: 'olimpiade', label: 'Olimpiade', category: 'prestasi', title: 'SERTIFIKAT OLIMPIADE', body: 'Diberikan atas keberhasilan mengikuti olimpiade {achievement} dengan capaian yang membanggakan.', presetId: 'akademik-teal' },
  { id: 'olahraga', label: 'Kompetisi olahraga', category: 'prestasi', title: 'SERTIFIKAT PRESTASI OLAHRAGA', body: 'Diberikan atas prestasi dan sportivitas dalam kompetisi olahraga {achievement}.', presetId: 'nonakademik-hijau-limau' },
  { id: 'seni', label: 'Seni & budaya', category: 'prestasi', title: 'SERTIFIKAT PRESTASI SENI', body: 'Diberikan atas prestasi dan kreativitas dalam bidang seni dan budaya {achievement}.', presetId: 'nonakademik-pink-lembut' },
  { id: 'keagamaan', label: 'Prestasi keagamaan', category: 'prestasi', title: 'SERTIFIKAT PRESTASI KEAGAMAAN', body: 'Diberikan atas prestasi dalam kegiatan keagamaan {achievement}.', presetId: 'phbi-maulid' },
  { id: 'teknologi', label: 'Teknologi & informatika', category: 'prestasi', title: 'SERTIFIKAT PRESTASI TEKNOLOGI', body: 'Diberikan atas prestasi dan inovasi dalam bidang teknologi dan informatika {achievement}.', presetId: 'akademik-ungu-muda' },

  { id: 'ketua-osis', label: 'Ketua OSIS', category: 'keanggotaan', title: 'SERTIFIKAT', body: 'Diberikan sebagai bentuk pengakuan atas kepercayaan dan tanggung jawab yang telah diemban sebagai Ketua OSIS periode {achievement}.', presetId: 'osis-biru-tegas' },
  { id: 'pengurus-osis', label: 'Pengurus OSIS', category: 'keanggotaan', title: 'SERTIFIKAT', body: 'Diberikan sebagai bentuk pengakuan atas kepercayaan dan tanggung jawab yang telah diemban sebagai pengurus OSIS periode {achievement}.', presetId: 'osis-merah-putih' },
  { id: 'anggota-osis', label: 'Anggota OSIS', category: 'keanggotaan', title: 'SERTIFIKAT KEANGGOTAAN', body: 'Diberikan kepada yang bersangkutan sebagai anggota OSIS yang telah berpartisipasi dan berkontribusi dalam kegiatan organisasi.', presetId: 'peserta-bersih-biru' },
  { id: 'dewan-penggalang', label: 'Dewan Penggalang', category: 'keanggotaan', title: 'SERTIFIKAT', body: 'Diberikan sebagai pengakuan atas peran serta dalam Dewan Penggalang periode {achievement}.', presetId: 'pramuka-coklat-hijau' },
  { id: 'ketua-regu', label: 'Ketua regu', category: 'keanggotaan', title: 'SERTIFIKAT', body: 'Diberikan atas tanggung jawab sebagai ketua regu dalam kegiatan kepramukaan.', presetId: 'pramuka-coklat-hijau' },
  { id: 'ekstrakurikuler', label: 'Pengurus ekstrakurikuler', category: 'keanggotaan', title: 'SERTIFIKAT', body: 'Diberikan atas peran sebagai pengurus ekstrakurikuler {achievement}.', presetId: 'organisasi-ungu-modern' },

  { id: 'ldks', label: 'LDKS', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan kepada yang bersangkutan atas partisipasi dan keikutsertaannya sebagai peserta dalam kegiatan Latihan Dasar Kepemimpinan Siswa (LDKS).', presetId: 'ldks-kepemimpinan-emas' },
  { id: 'orpram', label: 'ORPRAM', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan Orientasi Pramuka (ORPRAM) yang telah dilaksanakan dengan baik.', presetId: 'pramuka-coklat-hijau' },
  { id: 'phbi', label: 'PHBI', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan Peringatan Hari Besar Islam {achievement}.', presetId: 'phbi-ramadhan' },
  { id: 'phbn', label: 'PHBN', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan Peringatan Hari Besar Nasional {achievement}.', presetId: 'phbn-kemerdekaan' },
  { id: 'pondok-ramadhan', label: 'Pondok Ramadhan', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan Pondok Ramadhan yang telah dilaksanakan dengan tertib.', presetId: 'phbi-maulid' },
  { id: 'bakti-sosial', label: 'Bakti sosial', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan bakti sosial sebagai wujud kepedulian kepada masyarakat.', presetId: 'kokurikuler-hijau' },
  { id: 'class-meeting', label: 'Class meeting', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan class meeting {achievement}.', presetId: 'nonakademik-sunset' },
  { id: 'kokurikuler', label: 'Kokurikuler', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam kegiatan kokurikuler {achievement}.', presetId: 'kokurikuler-biru' },
  { id: 'seminar', label: 'Seminar', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi sebagai peserta dalam seminar {achievement}.', presetId: 'peserta-hangat' },
  { id: 'workshop', label: 'Workshop', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi aktif dalam workshop {achievement}.', presetId: 'peserta-alam' },
  { id: 'pelatihan', label: 'Pelatihan', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas keberhasilan mengikuti pelatihan {achievement}.', presetId: 'akademik-hijau-segar' },
  { id: 'lomba', label: 'Peserta lomba', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas partisipasi dalam lomba {achievement}.', presetId: 'nonakademik-biru-laut' },
  { id: 'kunjungan', label: 'Kunjungan edukasi', category: 'kegiatan', title: 'SERTIFIKAT', body: 'Diberikan atas keikutsertaan dalam kunjungan edukasi {achievement}.', presetId: 'peserta-minimal' },

  { id: 'beasiswa-prestasi', label: 'Beasiswa prestasi', category: 'beasiswa', title: 'SERTIFIKAT BEASISWA', body: 'Diberikan kepada yang bersangkutan sebagai penerima beasiswa prestasi atas prestasi, dedikasi, dan/atau kriteria yang telah ditetapkan.', presetId: 'beasiswa-emas-biru' },
  { id: 'beasiswa-akademik', label: 'Beasiswa akademik', category: 'beasiswa', title: 'SERTIFIKAT BEASISWA', body: 'Diberikan sebagai penerima beasiswa akademik atas capaian belajar yang membanggakan.', presetId: 'beasiswa-hijau-harapan' },
  { id: 'beasiswa-nonakademik', label: 'Beasiswa nonakademik', category: 'beasiswa', title: 'SERTIFIKAT BEASISWA', body: 'Diberikan sebagai penerima beasiswa nonakademik atas prestasi dan kontribusi di bidang {achievement}.', presetId: 'beasiswa-ungu-elegan' },
  { id: 'beasiswa-bantuan', label: 'Bantuan pendidikan', category: 'beasiswa', title: 'SERTIFIKAT BEASISWA', body: 'Diberikan sebagai penerima bantuan pendidikan untuk mendukung kelancaran belajar.', presetId: 'beasiswa-cream-warm' },

  { id: 'narasumber', label: 'Narasumber', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan atas dedikasi sebagai narasumber dalam kegiatan {achievement}.', presetId: 'peserta-hangat' },
  { id: 'pembimbing', label: 'Pembimbing', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan atas peran sebagai pembimbing dalam kegiatan {achievement}.', presetId: 'peserta-alam' },
  { id: 'pelatih', label: 'Pelatih', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan atas peran sebagai pelatih dalam kegiatan {achievement}.', presetId: 'peserta-hangat' },
  { id: 'juri', label: 'Juri', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan atas peran sebagai juri dalam kegiatan {achievement}.', presetId: 'penghargaan-modern-ungu' },
  { id: 'panitia', label: 'Panitia', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan kepada yang bersangkutan atas dedikasi dan tanggung jawab sebagai panitia dalam penyelenggaraan kegiatan {achievement}.', presetId: 'kegiatan-sekolah-navy' },
  { id: 'fasilitator', label: 'Fasilitator', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan atas peran sebagai fasilitator dalam kegiatan {achievement}.', presetId: 'akademik-teal' },
  { id: 'peserta-umum', label: 'Peserta', category: 'profesional', title: 'SERTIFIKAT', body: 'Diberikan kepada yang bersangkutan atas partisipasi dan keikutsertaannya sebagai peserta dalam kegiatan {achievement}.', presetId: 'peserta-bersih-biru' },
  { id: 'penyelesaian-program', label: 'Penyelesaian program', category: 'profesional', title: 'SERTIFIKAT PENYELESAIAN', body: 'Diberikan atas keberhasilan menyelesaikan program {achievement} dengan baik.', presetId: 'akademik-putih-bersih' }
];


// ---------------------------------------------------------------------------
// Pustaka ornamen bebas (SVG) yang dapat ditambah, digeser, diputar, dan ditumpuk.
// ---------------------------------------------------------------------------

export interface CertElementAsset {
  id: string;
  label: string;
  category: 'ornamen' | 'flourish' | 'floral' | 'medali' | 'islami' | 'pendidikan' | 'pramuka' | 'nasional';
  viewBox: string;
  paths: string[];
}

export const CERT_ELEMENT_ASSETS: CertElementAsset[] = [
  { id: 'bintang', label: 'Bintang', category: 'ornamen', viewBox: '0 0 100 100', paths: ['M50 4 L61 36 L95 36 L67 57 L78 90 L50 70 L22 90 L33 57 L5 36 L39 36 Z'] },
  { id: 'bintang-kecil', label: 'Bintang kecil', category: 'ornamen', viewBox: '0 0 100 100', paths: ['M50 15 L58 38 L82 38 L62 52 L70 76 L50 62 L30 76 L38 52 L18 38 L42 38 Z'] },
  { id: 'bintang-empat', label: 'Bintang empat', category: 'ornamen', viewBox: '0 0 100 100', paths: ['M50 5 L58 42 L95 50 L58 58 L50 95 L42 58 L5 50 L42 42 Z'] },
  { id: 'pemisah-berlian', label: 'Pemisah berlian', category: 'flourish', viewBox: '0 0 100 100', paths: ['M8 50 H38', 'M62 50 H92', 'M50 40 L60 50 L50 60 L40 50 Z'] },
  { id: 'garis-ganda', label: 'Garis ganda', category: 'flourish', viewBox: '0 0 100 100', paths: ['M8 47 H92', 'M8 53 H92'] },
  { id: 'flourish', label: 'Flourish', category: 'flourish', viewBox: '0 0 100 100', paths: ['M8 72 C28 40 62 38 52 58 C46 70 30 70 28 58 C26 46 42 42 56 48 C72 54 82 42 92 28'] },
  { id: 'sulur', label: 'Sulur daun', category: 'flourish', viewBox: '0 0 100 100', paths: ['M10 85 C30 70 45 45 50 12', 'M35 60 C24 58 18 48 20 38 C32 40 38 50 35 60 Z', 'M45 38 C38 30 38 18 46 12 C54 20 52 32 45 38 Z'] },
  { id: 'daun', label: 'Daun', category: 'floral', viewBox: '0 0 100 100', paths: ['M50 92 C18 70 18 28 50 8 C82 28 82 70 50 92 Z', 'M50 92 V8'] },
  { id: 'bunga', label: 'Bunga', category: 'floral', viewBox: '0 0 100 100', paths: ['M50 50 C32 32 32 12 50 12 C68 12 68 32 50 50', 'M50 50 C68 32 88 32 88 50 C88 68 68 68 50 50', 'M50 50 C68 68 68 88 50 88 C32 88 32 68 50 50', 'M50 50 C32 68 12 68 12 50 C12 32 32 32 50 50', 'M50 44 A6 6 0 1 1 49.9 44'] },
  { id: 'laurel', label: 'Laurel', category: 'floral', viewBox: '0 0 100 100', paths: ['M50 95 C18 78 10 45 28 8', 'M50 95 C82 78 90 45 72 8', 'M30 70 C18 62 14 48 18 34', 'M70 70 C82 62 86 48 82 34', 'M38 48 C28 40 26 26 32 14', 'M62 48 C72 40 74 26 68 14'] },
  { id: 'medali', label: 'Medali', category: 'medali', viewBox: '0 0 100 100', paths: ['M50 92 A24 24 0 1 1 49.9 92', 'M42 70 L26 10 L46 18', 'M58 70 L74 10 L54 18'] },
  { id: 'piala', label: 'Piala', category: 'medali', viewBox: '0 0 100 100', paths: ['M28 12 H72 V34 C72 54 62 64 50 64 C38 64 28 54 28 34 Z', 'M40 64 V78 H60 V64', 'M24 78 H76 V90 H24 Z', 'M18 18 H28', 'M72 18 H82'] },
  { id: 'segel', label: 'Segel', category: 'medali', viewBox: '0 0 100 100', paths: ['M50 8 A42 42 0 1 1 49.9 8', 'M50 20 A30 30 0 1 1 49.9 20', 'M50 30 L56 44 L70 44 L59 53 L63 68 L50 59 L37 68 L41 53 L30 44 L44 44 Z'] },
  { id: 'kitab', label: 'Kitab', category: 'pendidikan', viewBox: '0 0 100 100', paths: ['M50 25 C38 18 22 18 12 22 V78 C22 74 38 74 50 81 C62 74 78 74 88 78 V22 C78 18 62 18 50 25 Z', 'M50 25 V81'] },
  { id: 'buku-terbuka', label: 'Buku terbuka', category: 'pendidikan', viewBox: '0 0 100 100', paths: ['M10 28 C28 22 42 24 50 32 C58 24 72 22 90 28 V76 C72 70 58 72 50 80 C42 72 28 70 10 76 Z', 'M50 32 V80'] },
  { id: 'topi-toga', label: 'Topi toga', category: 'pendidikan', viewBox: '0 0 100 100', paths: ['M50 22 L96 42 L50 62 L4 42 Z', 'M24 50 V68 C24 76 36 84 50 84 C64 84 76 76 76 68 V50'] },
  { id: 'masjid', label: 'Masjid', category: 'islami', viewBox: '0 0 100 100', paths: ['M50 12 C42 26 30 28 30 42 V68 H70 V42 C70 28 58 26 50 12', 'M22 68 H78 V84 H22 Z', 'M50 2 V10', 'M38 84 V72 A12 12 0 0 1 62 72 V84'] },
  { id: 'bulan-bintang', label: 'Bulan & bintang', category: 'islami', viewBox: '0 0 100 100', paths: ['M62 18 A34 34 0 1 0 62 82 A27 27 0 1 1 62 18 Z', 'M72 30 L76 40 L86 40 L78 46 L81 56 L72 50 L63 56 L66 46 L58 40 L68 40 Z'] },
  { id: 'arabesque', label: 'Arabesque', category: 'islami', viewBox: '0 0 100 100', paths: ['M50 5 C70 20 70 30 50 50 C30 70 30 80 50 95', 'M5 50 C20 30 30 30 50 50 C70 70 80 70 95 50', 'M50 28 A22 22 0 1 1 49.9 28'] },
  { id: 'kompas-pramuka', label: 'Kompas pramuka', category: 'pramuka', viewBox: '0 0 100 100', paths: ['M50 5 L60 40 L95 50 L60 60 L50 95 L40 60 L5 50 L40 40 Z', 'M50 30 L54 46 L70 50 L54 54 L50 70 L46 54 L30 50 L46 46 Z'] },
  { id: 'tenda-pramuka', label: 'Tenda pramuka', category: 'pramuka', viewBox: '0 0 100 100', paths: ['M50 12 L92 84 H8 Z', 'M50 12 V84', 'M32 84 L50 40 L68 84'] },
  { id: 'garuda-sederhana', label: 'Sayap nasional', category: 'nasional', viewBox: '0 0 100 100', paths: ['M50 20 C38 28 20 30 8 24 C18 40 32 46 50 44 C68 46 82 40 92 24 C80 30 62 28 50 20 Z', 'M50 44 V70', 'M36 70 H64', 'M50 70 L40 90 H60 Z'] },
  { id: 'bendera', label: 'Bendera', category: 'nasional', viewBox: '0 0 100 100', paths: ['M22 10 V92', 'M22 12 H86 V50 H22 Z', 'M22 12 H86 V31 H22 Z'] },
  { id: 'mahkota', label: 'Mahkota', category: 'ornamen', viewBox: '0 0 100 100', paths: ['M18 72 L12 30 L32 46 L50 18 L68 46 L88 30 L82 72 Z', 'M18 80 H82'] },
  { id: 'tanda-centang', label: 'Tanda centang', category: 'ornamen', viewBox: '0 0 100 100', paths: ['M18 54 L40 78 L84 22'] }
];

export function certElementAsset(id: string): CertElementAsset | undefined {
  return CERT_ELEMENT_ASSETS.find((item) => item.id === id);
}
