import type { CardFont } from './cardTemplate';

/**
 * E-PRESENSI DESIGN STUDIO — pustaka template berbasis CSS.
 * Semua template adalah definisi data (bukan gambar), sehingga ukuran fisik
 * presisi mm dan hasil cetak identik dengan pratinjau.
 */

export type StudioCategory = 'label' | 'kartu' | 'sertifikat' | 'dokumen' | 'dashboard';
export type StudioLayout =
  | 'minimal'
  | 'band'
  | 'split'
  | 'centered'
  | 'classic'
  | 'modern'
  | 'label'
  | 'document'
  | 'dashboard';

export interface DesignTheme {
  id: string;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
  muted: string;
  border: string;
  radius: number;
  font: CardFont;
}

export const STUDIO_THEMES: Record<string, DesignTheme> = {
  cleanInstitutional: {
    id: 'cleanInstitutional',
    label: 'Clean Institutional',
    primary: '#1e4fd6',
    secondary: '#3b6ee8',
    accent: '#5cc8f2',
    background: '#ffffff',
    text: '#0f172a',
    muted: '#52607a',
    border: '#dbe4f5',
    radius: 10,
    font: 'dmSans'
  },
  modernMinimalist: {
    id: 'modernMinimalist',
    label: 'Modern Minimalist',
    primary: '#1e4fd6',
    secondary: '#3b6ee8',
    accent: '#5cc8f2',
    background: '#ffffff',
    text: '#0f172a',
    muted: '#64748b',
    border: '#e2e8f0',
    radius: 6,
    font: 'poppins'
  },
  elegantProfessional: {
    id: 'elegantProfessional',
    label: 'Elegant Professional',
    primary: '#101e46',
    secondary: '#1e4fd6',
    accent: '#d9a521',
    background: '#f8f7f4',
    text: '#1c2440',
    muted: '#6b7280',
    border: '#d9a521',
    radius: 8,
    font: 'playfair'
  },
  corporatePremium: {
    id: 'corporatePremium',
    label: 'Corporate Premium',
    primary: '#0f2a52',
    secondary: '#1d4ed8',
    accent: '#f59e42',
    background: '#ffffff',
    text: '#0f172a',
    muted: '#52607a',
    border: '#cbd5e1',
    radius: 4,
    font: 'roboto'
  },
  classicFormal: {
    id: 'classicFormal',
    label: 'Classic Formal',
    primary: '#7c2d12',
    secondary: '#92400e',
    accent: '#d9a521',
    background: '#fffdf5',
    text: '#292524',
    muted: '#78716c',
    border: '#a16207',
    radius: 2,
    font: 'lora'
  },
  academicExcellence: {
    id: 'academicExcellence',
    label: 'Academic Excellence',
    primary: '#14532d',
    secondary: '#166534',
    accent: '#d9a521',
    background: '#f7f3e8',
    text: '#14532d',
    muted: '#57534e',
    border: '#14532d',
    radius: 6,
    font: 'playfair'
  },
  islamicModern: {
    id: 'islamicModern',
    label: 'Islamic Modern',
    primary: '#065f46',
    secondary: '#10b981',
    accent: '#d4af37',
    background: '#f0fdf9',
    text: '#064e3b',
    muted: '#6b7280',
    border: '#065f46',
    radius: 14,
    font: 'merriweather'
  },
  geometricModern: {
    id: 'geometricModern',
    label: 'Geometric Modern',
    primary: '#1e4fd6',
    secondary: '#2563eb',
    accent: '#f59e42',
    background: '#ffffff',
    text: '#0f172a',
    muted: '#64748b',
    border: '#2563eb',
    radius: 0,
    font: 'montserrat'
  },
  glassmorphism: {
    id: 'glassmorphism',
    label: 'Glassmorphism',
    primary: '#2563eb',
    secondary: '#7dd3fc',
    accent: '#ffffff',
    background: '#2563eb',
    text: '#ffffff',
    muted: '#dbeafe',
    border: 'rgba(255,255,255,0.45)',
    radius: 16,
    font: 'poppins'
  },
  neumorphism: {
    id: 'neumorphism',
    label: 'Neumorphism',
    primary: '#334155',
    secondary: '#64748b',
    accent: '#1e4fd6',
    background: '#e8edf5',
    text: '#1e293b',
    muted: '#64748b',
    border: '#d5dce8',
    radius: 18,
    font: 'dmSans'
  },
  swissTypography: {
    id: 'swissTypography',
    label: 'Swiss Typography',
    primary: '#111827',
    secondary: '#111827',
    accent: '#e11d48',
    background: '#ffffff',
    text: '#111827',
    muted: '#6b7280',
    border: '#111827',
    radius: 0,
    font: 'roboto'
  },
  editorialDesign: {
    id: 'editorialDesign',
    label: 'Editorial Design',
    primary: '#7c2d12',
    secondary: '#111827',
    accent: '#ea580c',
    background: '#fff7ed',
    text: '#431407',
    muted: '#78716c',
    border: '#7c2d12',
    radius: 2,
    font: 'lora'
  },
  luxuryGold: {
    id: 'luxuryGold',
    label: 'Luxury Gold',
    primary: '#0a1533',
    secondary: '#16224a',
    accent: '#d4af37',
    background: '#0a1533',
    text: '#f8f3e3',
    muted: '#d6c491',
    border: '#d4af37',
    radius: 8,
    font: 'playfair'
  },
  monochrome: {
    id: 'monochrome',
    label: 'Monochrome',
    primary: '#111827',
    secondary: '#374151',
    accent: '#111827',
    background: '#ffffff',
    text: '#111827',
    muted: '#9ca3af',
    border: '#e5e7eb',
    radius: 4,
    font: 'roboto'
  },
  gradientModern: {
    id: 'gradientModern',
    label: 'Gradient Modern',
    primary: '#4f46e5',
    secondary: '#06b6d4',
    accent: '#ffffff',
    background: '#4f46e5',
    text: '#ffffff',
    muted: '#c7d2fe',
    border: 'rgba(255,255,255,0.5)',
    radius: 14,
    font: 'poppins'
  },
  futuristicDigital: {
    id: 'futuristicDigital',
    label: 'Futuristic Digital',
    primary: '#050816',
    secondary: '#101e46',
    accent: '#5cc8f2',
    background: '#050816',
    text: '#e2e8f0',
    muted: '#94a3b8',
    border: '#5cc8f2',
    radius: 10,
    font: 'montserrat'
  },
  colorfulEducation: {
    id: 'colorfulEducation',
    label: 'Colorful Education',
    primary: '#2563eb',
    secondary: '#38bdf8',
    accent: '#f59e42',
    background: '#eff6ff',
    text: '#0f172a',
    muted: '#475569',
    border: '#2563eb',
    radius: 14,
    font: 'nunito'
  },
  vintageClassic: {
    id: 'vintageClassic',
    label: 'Vintage Classic',
    primary: '#78350f',
    secondary: '#92400e',
    accent: '#a16207',
    background: '#f7f1e3',
    text: '#292524',
    muted: '#78716c',
    border: '#92400e',
    radius: 4,
    font: 'ebGaramond'
  },
  ornamentalCertificate: {
    id: 'ornamentalCertificate',
    label: 'Ornamental Certificate',
    primary: '#7f1d1d',
    secondary: '#991b1b',
    accent: '#d4af37',
    background: '#fffdf5',
    text: '#292524',
    muted: '#78716c',
    border: '#7f1d1d',
    radius: 6,
    font: 'cinzel'
  },
  contemporaryCreative: {
    id: 'contemporaryCreative',
    label: 'Contemporary Creative',
    primary: '#db2777',
    secondary: '#f59e42',
    accent: '#ffffff',
    background: '#db2777',
    text: '#ffffff',
    muted: '#fce7f3',
    border: 'rgba(255,255,255,0.5)',
    radius: 18,
    font: 'quicksand'
  },
  auroraNight: {
    id: 'auroraNight',
    label: 'Aurora Night',
    primary: '#7c3aed',
    secondary: '#0ea5b7',
    accent: '#ec4899',
    background: '#0b1026',
    text: '#f8fafc',
    muted: '#a5b4fc',
    border: '#312e81',
    radius: 14,
    font: 'poppins'
  },
  sunsetTropis: {
    id: 'sunsetTropis',
    label: 'Sunset Tropis',
    primary: '#ea580c',
    secondary: '#fbbf24',
    accent: '#f43f5e',
    background: '#fff7ed',
    text: '#431407',
    muted: '#9a3412',
    border: '#fed7aa',
    radius: 12,
    font: 'jakarta'
  },
  hutanZamrud: {
    id: 'hutanZamrud',
    label: 'Hutan Zamrud',
    primary: '#065f46',
    secondary: '#10b981',
    accent: '#d9a521',
    background: '#ecfdf5',
    text: '#022c22',
    muted: '#047857',
    border: '#a7f3d0',
    radius: 12,
    font: 'lora'
  },
  emasMawar: {
    id: 'emasMawar',
    label: 'Emas Mawar',
    primary: '#a21caf',
    secondary: '#fb7185',
    accent: '#d9a521',
    background: '#fdf4ff',
    text: '#4a044e',
    muted: '#a21caf',
    border: '#f5d0fe',
    radius: 14,
    font: 'playfair'
  },
  neonCyber: {
    id: 'neonCyber',
    label: 'Neon Cyber',
    primary: '#06b6d4',
    secondary: '#d946ef',
    accent: '#22d3ee',
    background: '#050816',
    text: '#ecfeff',
    muted: '#67e8f9',
    border: '#164e63',
    radius: 16,
    font: 'dmSans'
  },
  batikModen: {
    id: 'batikModen',
    label: 'Batik Modern',
    primary: '#0f766e',
    secondary: '#d9a521',
    accent: '#14b8a6',
    background: '#f0fdfa',
    text: '#042f2e',
    muted: '#0f766e',
    border: '#99f6e4',
    radius: 10,
    font: 'lora'
  },
  kopiSusu: {
    id: 'kopiSusu',
    label: 'Kopi Susu',
    primary: '#92400e',
    secondary: '#d97706',
    accent: '#f59e0b',
    background: '#fffbeb',
    text: '#451a03',
    muted: '#92400e',
    border: '#fde68a',
    radius: 10,
    font: 'merriweather'
  },
  pelangiPastel: {
    id: 'pelangiPastel',
    label: 'Pelangi Pastel',
    primary: '#ec4899',
    secondary: '#8b5cf6',
    accent: '#f59e0b',
    background: '#fdf2f8',
    text: '#500724',
    muted: '#9d174d',
    border: '#fbcfe8',
    radius: 16,
    font: 'poppins'
  }

};

export interface StudioSizePreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const STUDIO_CARD_SIZES: StudioSizePreset[] = [
  { id: 'id-landscape', label: 'Kartu ID 85,6×54', widthMm: 85.6, heightMm: 53.98 },
  { id: 'id-portrait', label: 'Kartu ID potret 54×85,6', widthMm: 53.98, heightMm: 85.6 },
  { id: 'card-mini', label: 'Kartu mini 75×45', widthMm: 75, heightMm: 45 },
  { id: 'name-card', label: 'Kartu nama 90×55', widthMm: 90, heightMm: 55 }
];

export const STUDIO_LABEL_SIZES: StudioSizePreset[] = [
  { id: 'label-small', label: 'Label kecil 50×20', widthMm: 50, heightMm: 20 },
  { id: 'label-medium', label: 'Label sedang 70×30', widthMm: 70, heightMm: 30 },
  { id: 'label-large', label: 'Label besar 100×50', widthMm: 100, heightMm: 50 },
  { id: 'label-archive', label: 'Label arsip 100×30', widthMm: 100, heightMm: 30 },
  { id: 'label-square', label: 'Label QR 55×55', widthMm: 55, heightMm: 55 }
];

export const STUDIO_CERT_SIZES: StudioSizePreset[] = [
  { id: 'a4-landscape', label: 'A4 lanskap 297×210', widthMm: 297, heightMm: 210 },
  { id: 'a4-portrait', label: 'A4 potret 210×297', widthMm: 210, heightMm: 297 },
  { id: 'f4-landscape', label: 'F4 lanskap 330×215', widthMm: 330, heightMm: 215 },
  { id: 'f4-portrait', label: 'F4 potret 215×330', widthMm: 215, heightMm: 330 },
  { id: 'a5-portrait', label: 'A5 potret 148×210', widthMm: 148, heightMm: 210 }
];

export const STUDIO_PAPER_SIZES: StudioSizePreset[] = [
  { id: 'a3', label: 'A3 297×420', widthMm: 297, heightMm: 420 },
  { id: 'a4', label: 'A4 210×297', widthMm: 210, heightMm: 297 },
  { id: 'a5', label: 'A5 148×210', widthMm: 148, heightMm: 210 },
  { id: 'f4', label: 'F4/Folio 215×330', widthMm: 215, heightMm: 330 },
  { id: 'letter', label: 'Letter 216×279', widthMm: 216, heightMm: 279 },
  { id: 'legal', label: 'Legal 216×356', widthMm: 216, heightMm: 356 }
];

export interface StudioData {
  org: string;
  title: string;
  name: string;
  idLabel: string;
  idNumber: string;
  subInfo: string;
  footer: string;
  validUntil: string;
  number: string;
  photoUrl: string | null;
  qrValue: string;
  rows: string[][];
  stats: Array<{ label: string; value: string }>;
  signerName: string;
  signerTitle: string;
}

export const DEFAULT_STUDIO_DATA: StudioData = {
  org: 'SMP EMPAT LIMA 3 KEDUNGPRING',
  title: 'KARTU PRESENSI SISWA',
  name: 'Nama Siswa',
  idLabel: 'NISN',
  idNumber: '-',
  subInfo: '',
  footer: '',
  validUntil: '',
  number: '',
  photoUrl: null,
  qrValue: '',
  rows: [],
  stats: [],
  signerName: 'Kepala Sekolah',
  signerTitle: 'Kepala SMP Empat Lima 3 Kedungpring'
};

export interface StudioTemplateSpec {
  id: string;
  name: string;
  category: StudioCategory;
  themeId: string;
  widthMm: number;
  heightMm: number;
  layout: StudioLayout;
  description: string;
}

function t(
  id: string,
  name: string,
  category: StudioCategory,
  themeId: string,
  widthMm: number,
  heightMm: number,
  layout: StudioLayout,
  description = ''
): StudioTemplateSpec {
  return { id, name, category, themeId, widthMm, heightMm, layout, description };
}

export const STUDIO_CATEGORIES: Array<{ id: StudioCategory | 'semua'; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'label', label: 'Label' },
  { id: 'kartu', label: 'Kartu' },
  { id: 'sertifikat', label: 'Sertifikat' },
  { id: 'dokumen', label: 'Dokumen' },
  { id: 'dashboard', label: 'Dashboard' }
];

export const CATEGORY_LABELS: Record<StudioCategory, string> = {
  label: 'Label',
  kartu: 'Kartu',
  sertifikat: 'Sertifikat',
  dokumen: 'Dokumen',
  dashboard: 'Dashboard'
};

export const STUDIO_TEMPLATES: StudioTemplateSpec[] = [
  // A. Label & identitas
  t('label-nama-siswa', 'Label Nama Siswa', 'label', 'cleanInstitutional', 70, 30, 'minimal', 'Label nama siswa ukuran sedang, bersih dan resmi.'),
  t('label-nama-guru', 'Label Nama Guru', 'label', 'corporatePremium', 70, 30, 'band', 'Pita atas biru korporat dengan nama guru.'),
  t('label-pegawai', 'Label Identitas Pegawai', 'label', 'elegantProfessional', 100, 50, 'split', 'Panel samping navy elegan untuk identitas pegawai.'),
  t('label-inventaris', 'Label Inventaris', 'label', 'monochrome', 50, 20, 'label', 'Label inventaris kecil monokrom, hemat tinta.'),
  t('label-ruang-kelas', 'Label Ruang Kelas', 'label', 'academicExcellence', 100, 30, 'label', 'Label ruang dengan aksen akademik hijau-emas.'),
  t('label-buku-administrasi', 'Label Buku Administrasi', 'label', 'classicFormal', 100, 50, 'centered', 'Label buku administrasi klasik di tengah.'),
  t('label-arsip-dokumen', 'Label Arsip Dokumen', 'label', 'swissTypography', 100, 30, 'label', 'Tipografi Swiss tegas untuk arsip dokumen.'),
  t('label-qr-code', 'Label QR Code', 'label', 'futuristicDigital', 55, 55, 'centered', 'Label QR futuristik untuk pemindaian cepat.'),
  t('label-barcode', 'Label Barcode', 'label', 'geometricModern', 75, 35, 'minimal', 'Label kode minimalis dengan aksen geometris.'),
  t('label-nama-meja', 'Label Nama Meja', 'label', 'colorfulEducation', 70, 30, 'label', 'Label meja ceria untuk kelas.'),
  t('label-map-berkas', 'Label Map & Berkas', 'label', 'modernMinimalist', 100, 50, 'minimal', 'Label map berkas minimalis ukuran besar.'),
  t('label-kegiatan', 'Label Identitas Kegiatan', 'label', 'gradientModern', 100, 50, 'band', 'Label kegiatan gradasi modern.'),
  // B. Kartu identitas
  t('kartu-pelajar', 'Kartu Pelajar', 'kartu', 'cleanInstitutional', 85.6, 53.98, 'band', 'Kartu pelajar standar sekolah dengan pita biru.'),
  t('kartu-guru', 'Kartu Guru', 'kartu', 'elegantProfessional', 85.6, 53.98, 'split', 'Kartu guru panel navy elegan dengan foto.'),
  t('kartu-tendik', 'Kartu Tenaga Kependidikan', 'kartu', 'corporatePremium', 85.6, 53.98, 'minimal', 'Kartu tendik korporat minimalis.'),
  t('kartu-pegawai', 'Kartu Pegawai', 'kartu', 'corporatePremium', 85.6, 53.98, 'band', 'Kartu pegawai pita korporat premium.'),
  t('kartu-administrator', 'Kartu Administrator', 'kartu', 'luxuryGold', 85.6, 53.98, 'classic', 'Kartu administrator emas premium gelap.'),
  t('kartu-pengawas', 'Kartu Pengawas', 'kartu', 'gradientModern', 85.6, 53.98, 'modern', 'Kartu pengawas gradasi modern.'),
  t('kartu-panitia', 'Kartu Panitia', 'kartu', 'futuristicDigital', 85.6, 53.98, 'modern', 'Kartu panitia futuristik neon.'),
  t('kartu-tamu', 'Kartu Tamu', 'kartu', 'modernMinimalist', 90, 55, 'minimal', 'Kartu tamu sopan dan bersih.'),
  t('kartu-peserta', 'Kartu Peserta Kegiatan', 'kartu', 'colorfulEducation', 85.6, 53.98, 'split', 'Kartu peserta ceria dengan panel warna.'),
  t('kartu-alumni', 'Kartu Alumni', 'kartu', 'academicExcellence', 85.6, 53.98, 'classic', 'Kartu alumni klasik akademik.'),
  t('kartu-organisasi', 'Kartu Anggota Organisasi', 'kartu', 'geometricModern', 85.6, 53.98, 'modern', 'Kartu organisasi geometris tegas.'),
  t('kartu-akses', 'Kartu Akses Sekolah', 'kartu', 'glassmorphism', 85.6, 53.98, 'modern', 'Kartu akses kaca gradasi biru.'),
  // C. Kartu presensi
  t('presensi-siswa', 'Kartu Presensi Siswa', 'kartu', 'cleanInstitutional', 85.6, 53.98, 'band', 'Kartu presensi siswa resmi sekolah.'),
  t('presensi-guru-barcode', 'Kartu Presensi Guru (Kode)', 'kartu', 'swissTypography', 85.6, 53.98, 'minimal', 'Kartu kode guru tipografi Swiss.'),
  t('presensi-kegiatan', 'Kartu Presensi Kegiatan', 'kartu', 'islamicModern', 85.6, 53.98, 'modern', 'Kartu presensi kegiatan modern islami.'),
  t('kontrol-kehadiran', 'Kartu Kontrol Kehadiran', 'kartu', 'academicExcellence', 85.6, 53.98, 'split', 'Kartu kontrol dengan panel hijau akademik.'),
  // D. Sertifikat & penghargaan
  t('sertifikat-penghargaan', 'Sertifikat Penghargaan', 'sertifikat', 'ornamentalCertificate', 297, 210, 'classic', 'Lanskap formal ornamen merah-emas.'),
  t('piagam-potret', 'Piagam Penghargaan Potret', 'sertifikat', 'classicFormal', 210, 297, 'centered', 'Potret klasik krem serif.'),
  t('sertifikat-peserta', 'Sertifikat Peserta', 'sertifikat', 'academicExcellence', 297, 210, 'centered', 'Peserta lanskap akademik hijau.'),
  t('sertifikat-panitia', 'Sertifikat Panitia', 'sertifikat', 'geometricModern', 297, 210, 'centered', 'Panitia geometris tegas.'),
  t('sertifikat-narasumber', 'Sertifikat Narasumber', 'sertifikat', 'elegantProfessional', 297, 210, 'classic', 'Narasumber elegan profesional.'),
  t('sertifikat-akademik', 'Sertifikat Prestasi Akademik', 'sertifikat', 'academicExcellence', 210, 297, 'centered', 'Akademik potret hijau emas.'),
  t('sertifikat-nonakademik', 'Sertifikat Prestasi Nonakademik', 'sertifikat', 'colorfulEducation', 297, 210, 'modern', 'Nonakademik ceria gradasi.'),
  t('sertifikat-kegiatan', 'Sertifikat Kegiatan Sekolah', 'sertifikat', 'cleanInstitutional', 297, 210, 'centered', 'Kegiatan sekolah resmi biru.'),
  t('sertifikat-pelatihan', 'Sertifikat Pelatihan', 'sertifikat', 'gradientModern', 297, 210, 'modern', 'Pelatihan gradasi modern.'),
  t('sertifikat-keikutsertaan', 'Sertifikat Keikutsertaan', 'sertifikat', 'swissTypography', 210, 297, 'minimal', 'Keikutsertaan minimal Swiss potret.'),
  t('sertifikat-kelulusan', 'Sertifikat Kelulusan Kegiatan', 'sertifikat', 'luxuryGold', 210, 297, 'classic', 'Kelulusan emas premium potret.'),
  t('surat-keterangan-ikut', 'Surat Keterangan Keikutsertaan', 'sertifikat', 'cleanInstitutional', 210, 297, 'document', 'Surat keterangan dokumen resmi A4.'),
  t('piagam-a5', 'Piagam A5 Potret', 'sertifikat', 'vintageClassic', 148, 210, 'classic', 'Piagam vintage ukuran A5.'),
  // E. Dokumen & formulir
  t('dok-daftar-hadir', 'Daftar Hadir', 'dokumen', 'cleanInstitutional', 210, 297, 'document', 'Lembar daftar hadir A4 resmi.'),
  t('dok-rekap-presensi', 'Rekap Presensi', 'dokumen', 'corporatePremium', 210, 297, 'document', 'Rekap presensi korporat A4.'),
  t('dok-surat-izin', 'Surat Izin', 'dokumen', 'classicFormal', 210, 297, 'document', 'Surat izin klasik serif.'),
  t('dok-surat-keterangan', 'Surat Keterangan', 'dokumen', 'elegantProfessional', 210, 297, 'document', 'Surat keterangan elegan.'),
  t('dok-kartu-kontrol', 'Kartu Kontrol', 'dokumen', 'modernMinimalist', 210, 297, 'document', 'Kartu kontrol minimalis.'),
  t('dok-formulir-identitas', 'Formulir Identitas', 'dokumen', 'swissTypography', 210, 297, 'document', 'Formulir identitas tipografi Swiss.'),
  t('dok-formulir-pendaftaran', 'Formulir Pendaftaran', 'dokumen', 'colorfulEducation', 210, 297, 'document', 'Formulir pendaftaran ceria.'),
  t('dok-bukti-kehadiran', 'Bukti Kehadiran', 'dokumen', 'cleanInstitutional', 148, 210, 'centered', 'Bukti kehadiran A5 ringkas.'),
  t('dok-lembar-pengesahan', 'Lembar Pengesahan', 'dokumen', 'academicExcellence', 210, 297, 'document', 'Lembar pengesahan akademik.'),
  t('dok-berita-acara', 'Berita Acara', 'dokumen', 'corporatePremium', 210, 297, 'document', 'Berita acara korporat.'),
  t('dok-surat-tugas', 'Surat Tugas', 'dokumen', 'elegantProfessional', 210, 297, 'document', 'Surat tugas elegan resmi.'),
  t('dok-laporan-kegiatan', 'Laporan Kegiatan', 'dokumen', 'editorialDesign', 297, 210, 'document', 'Laporan kegiatan editorial lanskap.'),
  // F. Dashboard cards
  t('dash-stat-harian', 'Statistik Kehadiran Harian', 'dashboard', 'cleanInstitutional', 100, 70, 'dashboard', 'Kartu statistik harian.'),
  t('dash-rekap-siswa', 'Rekap Siswa', 'dashboard', 'modernMinimalist', 100, 70, 'dashboard', 'Ringkasan data siswa.'),
  t('dash-rekap-guru', 'Rekap Guru', 'dashboard', 'elegantProfessional', 100, 70, 'dashboard', 'Ringkasan data guru.'),
  t('dash-status-presensi', 'Status Presensi', 'dashboard', 'futuristicDigital', 100, 70, 'dashboard', 'Status presensi futuristik.'),
  t('dash-keterlambatan', 'Informasi Keterlambatan', 'dashboard', 'colorfulEducation', 100, 70, 'dashboard', 'Info keterlambatan ceria.'),
  t('dash-pengumuman', 'Kartu Pengumuman', 'dashboard', 'gradientModern', 100, 70, 'dashboard', 'Pengumuman gradasi modern.'),
  // Kartu presensi tambahan
  t('presensi-tendik', 'Kartu Presensi Tendik', 'kartu', 'corporatePremium', 85.6, 53.98, 'minimal', 'Presensi tenaga kependidikan korporat.'),
  t('presensi-scan', 'Kartu Scan QR Code', 'kartu', 'futuristicDigital', 85.6, 53.98, 'modern', 'Kartu scan QR futuristik untuk titik presensi.'),
  t('presensi-barcode', 'Kartu Barcode', 'kartu', 'swissTypography', 85.6, 53.98, 'minimal', 'Kartu barcode Swiss minimalis.'),
  // Dashboard tambahan
  t('dash-ringkasan-harian', 'Ringkasan Kehadiran Harian', 'dashboard', 'cleanInstitutional', 100, 70, 'dashboard', 'Ringkasan harian sekilas.'),
  t('dash-kalender', 'Kalender Kegiatan', 'dashboard', 'academicExcellence', 100, 70, 'dashboard', 'Kalender kegiatan akademik.'),
  t('dash-notifikasi', 'Kartu Notifikasi', 'dashboard', 'geometricModern', 100, 70, 'dashboard', 'Notifikasi ringkas berkartu.'),
  t('dash-info-pengguna', 'Informasi Pengguna', 'dashboard', 'elegantProfessional', 100, 70, 'dashboard', 'Profil pengguna elegan.'),
  // F. Koleksi gradasi & grafis baru
  t('kartu-siswa-aurora', 'Kartu Siswa Aurora', 'kartu', 'auroraNight', 54, 85.6, 'modern', 'Potret aurora malam berbintang untuk kartu siswa.'),
  t('kartu-guru-neon', 'Kartu Guru Neon', 'kartu', 'neonCyber', 85.6, 53.98, 'modern', 'Lanskap neon cyber untuk kartu guru.'),
  t('kartu-peserta-sunset', 'Kartu Peserta Sunset Tropis', 'kartu', 'sunsetTropis', 54, 85.6, 'centered', 'Potret senja tropis untuk peserta kegiatan.'),
  t('kartu-panitia-batik', 'Kartu Panitia Batik Modern', 'kartu', 'batikModen', 85.6, 53.98, 'band', 'Panitia dengan sentuhan batik modern toska-emas.'),
  t('kartu-tamu-kopi', 'Kartu Tamu Kopi Susu', 'kartu', 'kopiSusu', 90, 55, 'minimal', 'Kartu tamu hangat nuansa kopi susu.'),
  t('sertifikat-prestasi-emas', 'Sertifikat Prestasi Emas Mawar', 'sertifikat', 'emasMawar', 297, 210, 'classic', 'Lanskap mawar emas untuk sertifikat prestasi.'),
  t('sertifikat-pelatihan-aurora', 'Sertifikat Pelatihan Aurora', 'sertifikat', 'auroraNight', 210, 297, 'centered', 'Potret aurora untuk sertifikat pelatihan.'),
  t('sertifikat-kegiatan-senja', 'Sertifikat Kegiatan Senja', 'sertifikat', 'sunsetTropis', 210, 297, 'classic', 'Potret senja untuk sertifikat kegiatan.'),
  t('label-inventaris-zamrud', 'Label Inventaris Zamrud', 'label', 'hutanZamrud', 70, 30, 'minimal', 'Label inventaris hijau zamrud.'),
  t('label-buku-pastel', 'Label Buku Pelangi Pastel', 'label', 'pelangiPastel', 100, 50, 'label', 'Label buku pastel ceria.'),
  t('label-qr-aurora', 'Label QR Aurora', 'label', 'auroraNight', 55, 55, 'centered', 'Label QR aurora untuk pemindaian di kelas.'),
  t('dashboard-pantauan-neon', 'Dasbor Pantauan Neon', 'dashboard', 'neonCyber', 297, 210, 'dashboard', 'Dasbor pantauan gelap neon untuk layar ruang guru.'),
  // G. Koleksi sertifikat & piagam per kategori
  t('sertifikat-siswa-teladan', 'Sertifikat Siswa Teladan', 'sertifikat', 'academicExcellence', 297, 210, 'centered', 'Penghargaan siswa teladan hijau-emas.'),
  t('sertifikat-kedisiplinan', 'Sertifikat Kedisiplinan', 'sertifikat', 'geometricModern', 297, 210, 'classic', 'Bingkai geometris tegas untuk kedisiplinan.'),
  t('sertifikat-keteladanan', 'Sertifikat Keteladanan', 'sertifikat', 'elegantProfessional', 210, 297, 'classic', 'Potret elegan untuk penghargaan keteladanan.'),
  t('sertifikat-keaktifan', 'Sertifikat Keaktifan', 'sertifikat', 'colorfulEducation', 297, 210, 'modern', 'Ceria untuk penghargaan keaktifan.'),
  t('sertifikat-kreativitas', 'Sertifikat Kreativitas', 'sertifikat', 'contemporaryCreative', 297, 210, 'modern', 'Kontemporer kreatif untuk apresiasi karya.'),
  t('sertifikat-kepemimpinan', 'Sertifikat Kepemimpinan', 'sertifikat', 'futuristicDigital', 297, 210, 'centered', 'Digital futuristik untuk kepemimpinan.'),
  t('sertifikat-dedikasi-guru', 'Sertifikat Dedikasi Guru', 'sertifikat', 'luxuryGold', 297, 210, 'classic', 'Emas premium untuk dedikasi guru.'),
  t('sertifikat-loyalitas', 'Sertifikat Loyalitas', 'sertifikat', 'corporatePremium', 210, 297, 'centered', 'Potret korporat untuk loyalitas pegawai.'),
  t('sertifikat-kontribusi-sekolah', 'Sertifikat Kontribusi Sekolah', 'sertifikat', 'cleanInstitutional', 297, 210, 'centered', 'Resmi institusional untuk kontribusi sekolah.'),
  t('sertifikat-alumni', 'Sertifikat Alumni', 'sertifikat', 'vintageClassic', 210, 297, 'classic', 'Potret vintage untuk alumni.'),
  t('sertifikat-juara-kelas', 'Sertifikat Juara Kelas', 'sertifikat', 'academicExcellence', 297, 210, 'classic', 'Juara kelas bernuansa akademik.'),
  t('sertifikat-juara-umum', 'Sertifikat Juara Umum', 'sertifikat', 'luxuryGold', 210, 297, 'classic', 'Potret emas untuk juara umum.'),
  t('sertifikat-olimpiade', 'Sertifikat Olimpiade', 'sertifikat', 'swissTypography', 297, 210, 'minimal', 'Swiss minimalis untuk olimpiade.'),
  t('sertifikat-literasi', 'Sertifikat Literasi', 'sertifikat', 'editorialDesign', 297, 210, 'centered', 'Editorial untuk lomba literasi.'),
  t('sertifikat-numerasi', 'Sertifikat Numerasi', 'sertifikat', 'geometricModern', 210, 297, 'centered', 'Potret geometris untuk numerasi.'),
  t('sertifikat-pidato', 'Sertifikat Pidato', 'sertifikat', 'elegantProfessional', 297, 210, 'centered', 'Elegan untuk lomba pidato.'),
  t('sertifikat-bahasa', 'Sertifikat Bahasa', 'sertifikat', 'modernMinimalist', 297, 210, 'minimal', 'Minimalis untuk lomba bahasa.'),
  t('sertifikat-olahraga', 'Sertifikat Olahraga', 'sertifikat', 'gradientModern', 297, 210, 'modern', 'Gradasi energik untuk olahraga.'),
  t('sertifikat-seni-budaya', 'Sertifikat Seni & Budaya', 'sertifikat', 'batikModen', 297, 210, 'classic', 'Sentuhan batik untuk seni budaya.'),
  t('sertifikat-keagamaan', 'Sertifikat Keagamaan', 'sertifikat', 'islamicModern', 297, 210, 'centered', 'Nuansa islami untuk kegiatan keagamaan.'),
  t('sertifikat-kepramukaan', 'Sertifikat Kepramukaan', 'sertifikat', 'hutanZamrud', 297, 210, 'classic', 'Hijau alam untuk kepramukaan.'),
  t('sertifikat-beasiswa-prestasi', 'Sertifikat Beasiswa Prestasi', 'sertifikat', 'emasMawar', 297, 210, 'classic', 'Emas mawar untuk beasiswa prestasi.'),
  t('sertifikat-beasiswa-yayasan', 'Sertifikat Beasiswa Yayasan', 'sertifikat', 'kopiSusu', 210, 297, 'centered', 'Hangat kopi susu untuk beasiswa yayasan.'),
  t('sertifikat-osis', 'Sertifikat Pengurus OSIS', 'sertifikat', 'cleanInstitutional', 297, 210, 'band', 'Pita institusional untuk pengurus OSIS.'),
  t('sertifikat-dewan-penggalang', 'Sertifikat Dewan Penggalang', 'sertifikat', 'hutanZamrud', 297, 210, 'centered', 'Dewan Penggalang hijau alam.'),
  t('sertifikat-ldks', 'Sertifikat LDKS', 'sertifikat', 'auroraNight', 297, 210, 'centered', 'Aurora malam untuk peserta LDKS.'),
  t('sertifikat-orpram', 'Sertifikat ORPRAM', 'sertifikat', 'sunsetTropis', 297, 210, 'centered', 'Senja tropis untuk orientasi pramuka.'),
  t('sertifikat-phbn', 'Sertifikat PHBN', 'sertifikat', 'colorfulEducation', 297, 210, 'classic', 'Meriah untuk hari besar nasional.'),
  t('sertifikat-phbi', 'Sertifikat PHBI', 'sertifikat', 'islamicModern', 297, 210, 'classic', 'Islami untuk hari besar Islam.'),
  t('sertifikat-kokurikuler', 'Sertifikat Kokurikuler', 'sertifikat', 'pelangiPastel', 297, 210, 'modern', 'Pastel ceria untuk kegiatan kokurikuler.')
];

export function studioTemplateById(id: string): StudioTemplateSpec | undefined {
  return STUDIO_TEMPLATES.find((template) => template.id === id);
}

export function studioTheme(spec: StudioTemplateSpec): DesignTheme {
  return STUDIO_THEMES[spec.themeId] ?? STUDIO_THEMES.cleanInstitutional;
}
