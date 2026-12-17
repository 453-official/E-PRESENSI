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
  bodyText: string;
}

/** Contoh kalimat isi piagam siap pakai (tetap dapat diedit). */
export const CERTIFICATE_TEXT_PRESETS: CertificateTextPreset[] = [
  { id: 'penghargaan', label: 'Penghargaan umum', category: 'penghargaan', bodyText: 'Diberikan sebagai bentuk penghargaan dan apresiasi atas dedikasi, partisipasi, serta kontribusi yang telah diberikan dalam kegiatan {achievement}.' },
  { id: 'akademik', label: 'Prestasi akademik', category: 'akademik', bodyText: 'Diberikan kepada yang bersangkutan atas prestasi dan pencapaian luar biasa dalam bidang akademik sebagai {achievement}.' },
  { id: 'nonakademik', label: 'Prestasi nonakademik', category: 'nonakademik', bodyText: 'Diberikan sebagai penghargaan atas prestasi dan kemampuan yang telah ditunjukkan dalam bidang {achievement}.' },
  { id: 'beasiswa', label: 'Penerima beasiswa', category: 'beasiswa', bodyText: 'Diberikan kepada yang bersangkutan sebagai penerima beasiswa {achievement} atas prestasi, dedikasi, dan/atau kriteria yang telah ditetapkan.' },
  { id: 'pengurus', label: 'Pengurus organisasi', category: 'organisasi', bodyText: 'Diberikan sebagai bentuk pengakuan atas kepercayaan dan tanggung jawab yang telah diemban sebagai pengurus {achievement}.' },
  { id: 'anggota', label: 'Anggota organisasi', category: 'organisasi', bodyText: 'Diberikan kepada yang bersangkutan sebagai anggota {achievement} yang telah berpartisipasi dan berkontribusi dalam kegiatan organisasi.' },
  { id: 'peserta', label: 'Peserta kegiatan', category: 'peserta', bodyText: 'Diberikan kepada yang bersangkutan atas partisipasi dan keikutsertaannya sebagai peserta dalam kegiatan {achievement}.' },
  { id: 'panitia', label: 'Kepanitiaan', category: 'kegiatan', bodyText: 'Diberikan kepada yang bersangkutan atas dedikasi dan tanggung jawab sebagai panitia dalam penyelenggaraan kegiatan {achievement}.' }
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
