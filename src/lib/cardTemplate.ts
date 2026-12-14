import { todayInJakarta } from './time';
import type { Student } from './types';
import { boolOr, colorOr, numberIn, oneOf, textOr } from './templateUtils';
import { readText, STORAGE_KEYS, writeText } from './storage';

export type CardSizePreset =
  | 'id-card'
  | 'card-small'
  | 'card-large'
  | 'card-mini'
  | 'name-tag'
  | 'square'
  | 'a6'
  | 'custom';
export type CardOrientation = 'landscape' | 'portrait';
export type CardBackgroundStyle = 'solid' | 'gradient' | 'radial' | 'image';

/** Pola latar kartu (di atas warna/gradasi, di bawah konten). */
export type CardBackgroundPattern =
  | 'none'
  | 'dots'
  | 'stripes'
  | 'checker'
  | 'grid'
  | 'waves'
  | 'diamonds'
  | 'sparkles'
  | 'rings'
  | 'triangles'
  | 'hexagons'
  | 'crosses'
  | 'chevrons'
  | 'leaves'
  | 'hearts'
  | 'clouds'
  | 'confetti'
  | 'halftone';

export const CARD_BACKGROUND_PATTERNS: Record<Exclude<CardBackgroundPattern, 'none'>, string> = {
  dots: 'Titik-titik',
  stripes: 'Garis miring',
  checker: 'Kotak-kotak',
  grid: 'Kisi-kisi',
  waves: 'Gelombang',
  diamonds: 'Belah ketupat',
  sparkles: 'Bintang berkilau',
  rings: 'Lingkaran gelembung',
  triangles: 'Segitiga geometri',
  hexagons: 'Sarang segi enam',
  crosses: 'Tanda tambah',
  chevrons: 'Zigzag panah',
  leaves: 'Daun tropis',
  hearts: 'Hati kecil',
  clouds: 'Awan lembut',
  confetti: 'Confetti pesta',
  halftone: 'Titik halftone'
};
export type BackgroundImageFit = 'cover' | 'contain' | 'stretch';
export type CardCodeType = 'qr' | 'barcode';
export type CodeSizing = 'auto' | 'fixed';
export type CodePosition = 'auto' | 'left' | 'right' | 'top' | 'bottom';
export type ResolvedCodePosition = Exclude<CodePosition, 'auto'>;
export type CardDateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'DD MMM YYYY' | 'MMMM YYYY' | 'long';
export type FontGroup = 'Sans-serif' | 'Serif' | 'Monospace' | 'Display' | 'Khusus';
export type CardFont =
  | 'sans'
  | 'system'
  | 'segoe'
  | 'verdana'
  | 'tahoma'
  | 'calibri'
  | 'century'
  | 'arial'
  | 'arialBlack'
  | 'trebuchet'
  | 'franklin'
  | 'cambria'
  | 'serif'
  | 'georgia'
  | 'times'
  | 'garamond'
  | 'palatino'
  | 'bookman'
  | 'mono'
  | 'consolas'
  | 'courier'
  | 'rounded'
  | 'comic'
  | 'impact'
  | 'lucidaHand'
  | 'cursive'
  | 'poppins'
  | 'montserrat'
  | 'roboto'
  | 'nunito'
  | 'quicksand'
  | 'dmSans'
  | 'playfair'
  | 'lora'
  | 'oswald'
  | 'bebas'
  | 'pacifico'
  | 'caveat'
  | 'lato'
  | 'raleway'
  | 'libreBaskerville'
  | 'cormorant'
  | 'ebGaramond'
  | 'cinzel'
  | 'abril'
  | 'robotoMono'
  | 'ibmPlexMono'
  | 'merriweather'
  | 'inter'
  | 'openSans'
  | 'jakarta'
  | 'nunitoSans'
  | 'custom';
export type PageFormat = 'A3' | 'A4' | 'A5' | 'A6' | 'B4' | 'B5' | 'F4' | 'Letter' | 'Legal';

export type PaperType = 'hvs' | 'art_paper' | 'glossy' | 'sticker' | 'karton' | 'lainnya';

export const PAPER_TYPES: Record<PaperType, string> = {
  hvs: 'HVS',
  art_paper: 'Art Paper',
  glossy: 'Glossy',
  sticker: 'Stiker',
  karton: 'Karton',
  lainnya: 'Lainnya'
};
export type PageOrientation = 'portrait' | 'landscape';
export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H';
export type PhotoShape = 'rounded' | 'circle' | 'square' | 'arch' | 'hexagon' | 'diamond';
export type PrintMode = 'front' | 'back' | 'front-back';

export type CardShapeType =
  | 'rect' | 'circle' | 'ellipse' | 'line' | 'arrow' | 'triangle' | 'diamond' | 'heart' | 'hexagon' | 'octagon' | 'polygon' | 'star' | 'callout'
  | 'blob' | 'wave' | 'arc' | 'ribbon' | 'burst' | 'cloud' | 'leaf' | 'flower' | 'shield' | 'moon' | 'lightning' | 'crown'
  | 'cube' | 'sphere' | 'pyramid';

/** Efek visual objek (bayangan jatuh & pendaran) — dipakai bentuk dan gambar. */
export interface ObjectFxFields {
  fxShadowBlur?: number;
  fxShadowColor?: string;
  fxShadowOffsetX?: number;
  fxShadowOffsetY?: number;
  fxGlowBlur?: number;
  fxGlowColor?: string;
  blendMode?: BlendMode;
}

/** Mode campuran (blend) objek ala Photopea/Figma: bagaimana objek menyatu dengan latar di bawahnya. */
export type BlendMode =
  | 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten'
  | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light'
  | 'difference' | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity';

export const BLEND_MODES: Record<BlendMode, string> = {
  normal: 'Normal',
  multiply: 'Multiply (gelapkan)',
  screen: 'Screen (terangkan)',
  overlay: 'Overlay',
  darken: 'Darken',
  lighten: 'Lighten',
  'color-dodge': 'Color Dodge',
  'color-burn': 'Color Burn',
  'hard-light': 'Hard Light',
  'soft-light': 'Soft Light',
  difference: 'Difference',
  exclusion: 'Exclusion',
  hue: 'Hue',
  saturation: 'Saturation',
  color: 'Color',
  luminosity: 'Luminosity'
};

const BLEND_MODE_VALUES: BlendMode[] = [
  'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
  'color-dodge', 'color-burn', 'hard-light', 'soft-light',
  'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'
];

/** Objek bentuk bebas yang bisa digeser, diubah ukuran, dan diputar di editor visual. */
export type BarcodeFormat = 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8' | 'UPC' | 'CODE93' | 'CODABAR';

export interface LinkedAsset {
  id: string;
  label: string;
  dataUrl: string;
}

export interface CardPathPoint {
  x: number;
  y: number;
  c1x?: number;
  c1y?: number;
  c2x?: number;
  c2y?: number;
}

export interface CardPathItem extends ObjectFxFields {
  id: string;
  points: CardPathPoint[];
  closed?: boolean;
  smooth?: boolean;
  bezier?: boolean;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  visible: boolean;
  z?: number;
  groupId?: string;
}

export interface CardShapeItem extends ObjectFxFields {
  id: string;
  type: CardShapeType;
  x: number;
  y: number;
  widthMm: number;
  heightMm: number;
  rotation: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  visible: boolean;
  flipX?: boolean;
  flipY?: boolean;
  z?: number;
  groupId?: string;
  sides?: number;
}

/** Objek gambar yang bisa digeser, diubah ukuran, dan diputar di editor visual. */
export interface CardImageItem extends ObjectFxFields {
  id: string;
  dataUrl: string;
  x: number;
  y: number;
  widthMm: number;
  heightMm: number;
  rotation: number;
  opacity: number;
  border: boolean;
  visible: boolean;
  flipX?: boolean;
  flipY?: boolean;
  z?: number;
  groupId?: string;
  assetId?: string;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  grayscale?: number;
  sepia?: number;
  blur?: number;
  invert?: number;
  hueRotate?: number;
  imageEffect?: 'posterize' | 'threshold';
  maskDataUrl?: string;
  maskEnabled?: boolean;
  cropX: number;
  cropY: number;
}

/** Satu goresan bebas (brush) pada kartu. */
export interface CardStroke {
  id: string;
  points: Array<{ x: number; y: number }>;
  color: string;
  widthMm: number;
  opacity: number;
  visible: boolean;
  z?: number;
  groupId?: string;
}

/** Font khusus yang diunggah admin (disimpan sebagai data URL di template). */
export interface CustomFontFace {
  family: 'KartuCustom';
  format: 'woff2' | 'woff' | 'truetype' | 'opentype';
  dataUrl: string;
}

/** Seluruh pengaturan tampilan kartu. Disimpan lokal di perangkat (localStorage). */
export interface CardTemplate {
  version: 1;
  sizePreset: CardSizePreset;
  widthMm: number;
  heightMm: number;
  orientation: CardOrientation;
  backgroundStyle: CardBackgroundStyle;
  backgroundColor: string;
  backgroundGradientTo: string;
  backgroundGradientAngle?: number;
  /** Hentian gradasi multi-warna (3+ warna idealnya); kosong = gradasi dua warna lama. */
  backgroundGradientStops?: string[];
  backgroundPattern?: CardBackgroundPattern;
  backgroundPatternColor?: string;
  backgroundPatternOpacity?: number;
  backgroundImageDataUrl: string | null;
  backgroundImageOpacity: number;
  backgroundImageFit: BackgroundImageFit;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  fontFamily: CardFont;
  customFontStack: string;
  textFonts: Record<CardTextElement, CardFont>;
  textCustomFonts: Record<CardTextElement, string>;
  textColors: Record<CardTextElement, string>;
  titleFontSize: number;
  nameFontSize: number;
  detailFontSize: number;
  showLogo: boolean;
  logoWidthMm: number;
  logoOffsetXmm: number;
  logoOffsetYmm: number;
  logoRotation: number;
  showSchoolName: boolean;
  showTitle: boolean;
  showName: boolean;
  showNis: boolean;
  showNisn: boolean;
  showClass: boolean;
  showGroup: boolean;
  showQrLabel: boolean;
  showPayload: boolean;
  showCode: boolean;
  codePosition: CodePosition;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  dateFormat: CardDateFormat;
  schoolNameText: string;
  titleText: string;
  footerText: string;
  qrLabelText: string;
  extraText1: string;
  extraText2: string;
  extraText3: string;
  showExtra1: boolean;
  showExtra2: boolean;
  showExtra3: boolean;
  qrSize: number;
  qrBackgroundColor: string;
  qrColor: string;
  qrErrorCorrection: QrErrorCorrection;
  codeType: CardCodeType;
  barcodeFormat?: BarcodeFormat;
  qrLogoEnabled?: boolean;
  codeSizing: CodeSizing;
  pageFormat: PageFormat;
  paperType?: PaperType;
  pageOrientation: PageOrientation;
  cardsPerPage: number;
  cardsPerPageAuto: boolean;
  gridColumns?: number;
  gridRows?: number;
  pageMarginMm: number;
  /** Margin per sisi (mm). Bila tidak diisi, memakai pageMarginMm seragam. */
  pageMarginTopMm?: number;
  pageMarginRightMm?: number;
  pageMarginBottomMm?: number;
  pageMarginLeftMm?: number;
  /** Ruang header di dalam area cetak (mm), di atas grid kartu. */
  pageHeaderMm?: number;
  /** Ruang footer di dalam area cetak (mm), di bawah grid kartu. */
  pageFooterMm?: number;
  /** Radius sudut area cetak (mm) untuk pratinjau dan PDF. */
  pageCornerRadiusMm?: number;
  /** Skala cetak dalam persen (50-200, bawaan 100 = ukuran asli kartu). */
  printScale?: number;
  /** Skala font khusus cetak dalam persen (50-150, bawaan 100). Hanya dialog
   * pratinjau cetak, lembar cetak, dan PDF; kanvas editor tidak ikut. */
  printFontScale?: number;
  /** Penyesuaian warna font khusus cetak: sesuai desain, semua putih, atau semua hitam. */
  printFontColor?: 'design' | 'white' | 'black';
  bleedMm?: number;
  safeAreaMm?: number;
  gapMm: number;
  cutMarks: boolean;
  textStyles: Record<CardTextElement, TextStyle>;
  customTexts: CustomTextItem[];
  showPhoto: boolean;
  photoShape: PhotoShape;
  photoWidthMm: number;
  photoOffsetXmm: number;
  photoOffsetYmm: number;
  photoBorder: boolean;
  photoRotation: number;
  photoFlipX?: boolean;
  photoBlendMode?: BlendMode;
  photoFlipY?: boolean;
  printMode: PrintMode;
  backBackgroundStyle: CardBackgroundStyle;
  backBackgroundColor: string;
  backBackgroundGradientTo: string;
  backBackgroundGradientAngle?: number;
  backBackgroundGradientStops?: string[];
  backBackgroundImageDataUrl: string | null;
  backBackgroundImageOpacity: number;
  backBackgroundImageFit: BackgroundImageFit;
  backTitleText: string;
  backBodyText: string;
  showBackLogo: boolean;
  showBackSchoolName: boolean;
  showBackIdentity: boolean;
  showBackCode: boolean;
  backCodeSizeMm: number;
  customFontFace: CustomFontFace | null;
  shapes: CardShapeItem[];
  photoBrightness: number;
  photoContrast: number;
  photoSaturation: number;
  photoBlur: number;
  photoGrayscale: number;
  photoOpacity: number;
  photoCropX: number;
  photoCropY: number;
  images: CardImageItem[];
  strokes: CardStroke[];
  paths?: CardPathItem[];
  linkedAssets?: LinkedAsset[];
}

export const CARD_TEMPLATE_STORAGE_KEY = STORAGE_KEYS.cardTemplate;

export const CARD_SIZE_PRESETS: Record<
  Exclude<CardSizePreset, 'custom'>,
  { label: string; widthMm: number; heightMm: number }
> = {
  'id-card': { label: 'Kartu ID · 85,6 × 54 mm (kartu ATM)', widthMm: 85.6, heightMm: 54 },
  'card-small': { label: 'Kartu kecil · 70 × 45 mm', widthMm: 70, heightMm: 45 },
  'card-large': { label: 'Kartu besar · 100 × 65 mm', widthMm: 100, heightMm: 65 },
  'card-mini': { label: 'Kartu mini · 60 × 40 mm (gantungan)', widthMm: 60, heightMm: 40 },
  'name-tag': { label: 'Name tag · 100 × 70 mm', widthMm: 100, heightMm: 70 },
  'square': { label: 'Persegi · 75 × 75 mm', widthMm: 75, heightMm: 75 },
  'a6': { label: 'Kartu A6 · 148 × 105 mm', widthMm: 148, heightMm: 105 }
};

/**
 * Font sistem selalu tersedia offline. Font Google (Poppins, Montserrat, dst.) dimuat
 * dari index.html saat daring dan otomatis turun ke font sistem bila offline.
 */
export const CARD_FONTS: Record<CardFont, { label: string; stack: string; group: FontGroup }> = {
  sans: { label: 'Sans-serif modern', stack: 'ui-sans-serif, system-ui, Arial, sans-serif', group: 'Sans-serif' },
  system: { label: 'Sistem perangkat', stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', group: 'Sans-serif' },
  segoe: { label: 'Segoe UI', stack: '"Segoe UI", system-ui, Arial, sans-serif', group: 'Sans-serif' },
  arial: { label: 'Arial', stack: 'Arial, Helvetica, sans-serif', group: 'Sans-serif' },
  verdana: { label: 'Verdana', stack: 'Verdana, Geneva, Tahoma, sans-serif', group: 'Sans-serif' },
  tahoma: { label: 'Tahoma', stack: 'Tahoma, Geneva, Verdana, sans-serif', group: 'Sans-serif' },
  calibri: { label: 'Calibri', stack: 'Calibri, Carlito, Arial, sans-serif', group: 'Sans-serif' },
  century: { label: 'Century Gothic', stack: '"Century Gothic", "URW Gothic", "Tw Cen MT", sans-serif', group: 'Sans-serif' },
  trebuchet: { label: 'Trebuchet MS', stack: '"Trebuchet MS", "Segoe UI", sans-serif', group: 'Sans-serif' },
  franklin: { label: 'Franklin Gothic', stack: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif', group: 'Sans-serif' },
  arialBlack: { label: 'Arial Black', stack: '"Arial Black", "Arial Bold", Gadget, sans-serif', group: 'Sans-serif' },
  serif: { label: 'Serif umum', stack: 'Georgia, "Times New Roman", Times, serif', group: 'Serif' },
  georgia: { label: 'Georgia', stack: 'Georgia, "Times New Roman", serif', group: 'Serif' },
  times: { label: 'Times New Roman', stack: '"Times New Roman", Times, serif', group: 'Serif' },
  garamond: { label: 'Garamond', stack: 'Garamond, "Palatino Linotype", "Book Antiqua", serif', group: 'Serif' },
  palatino: { label: 'Palatino', stack: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif', group: 'Serif' },
  bookman: { label: 'Bookman', stack: '"Bookman Old Style", Bookman, "URW Bookman", serif', group: 'Serif' },
  cambria: { label: 'Cambria', stack: 'Cambria, Georgia, "Times New Roman", serif', group: 'Serif' },
  mono: { label: 'Courier / monospace', stack: '"Courier New", Courier, monospace', group: 'Monospace' },
  consolas: { label: 'Consolas', stack: 'Consolas, "Lucida Console", "Courier New", monospace', group: 'Monospace' },
  courier: { label: 'Courier New', stack: '"Courier New", Courier, monospace', group: 'Monospace' },
  rounded: { label: 'Trebuchet (lembut)', stack: '"Trebuchet MS", "Segoe UI", sans-serif', group: 'Display' },
  comic: { label: 'Comic Sans', stack: '"Comic Sans MS", "Chalkboard SE", cursive', group: 'Display' },
  impact: { label: 'Impact (tebal)', stack: 'Impact, "Arial Black", "Franklin Gothic Bold", sans-serif', group: 'Display' },
  lucidaHand: { label: 'Lucida Handwriting', stack: '"Lucida Handwriting", "Apple Chancery", cursive', group: 'Display' },
  cursive: { label: 'Cursive / tulisan tangan', stack: '"Brush Script MT", "Segoe Script", cursive', group: 'Display' },
  poppins: { label: 'Poppins (Google)', stack: "'Poppins', ui-sans-serif, system-ui, sans-serif", group: 'Sans-serif' },
  montserrat: { label: 'Montserrat (Google)', stack: "'Montserrat', ui-sans-serif, system-ui, sans-serif", group: 'Sans-serif' },
  roboto: { label: 'Roboto (Google)', stack: "'Roboto', Arial, sans-serif", group: 'Sans-serif' },
  nunito: { label: 'Nunito (Google)', stack: "'Nunito', ui-sans-serif, sans-serif", group: 'Sans-serif' },
  quicksand: { label: 'Quicksand (Google)', stack: "'Quicksand', ui-sans-serif, sans-serif", group: 'Sans-serif' },
  dmSans: { label: 'DM Sans (Google)', stack: "'DM Sans', ui-sans-serif, sans-serif", group: 'Sans-serif' },
  playfair: { label: 'Playfair Display (Google)', stack: "'Playfair Display', Georgia, serif", group: 'Serif' },
  lora: { label: 'Lora (Google)', stack: "'Lora', Georgia, serif", group: 'Serif' },
  oswald: { label: 'Oswald (Google)', stack: "'Oswald', 'Arial Narrow', sans-serif", group: 'Display' },
  bebas: { label: 'Bebas Neue (Google)', stack: "'Bebas Neue', Impact, sans-serif", group: 'Display' },
  pacifico: { label: 'Pacifico (naskah)', stack: "'Pacifico', cursive", group: 'Display' },
  caveat: { label: 'Caveat (tulis tangan)', stack: "'Caveat', cursive", group: 'Display' },
  lato: { label: 'Lato (Google)', stack: "'Lato', Arial, sans-serif", group: 'Sans-serif' },
  raleway: { label: 'Raleway (Google)', stack: "'Raleway', Arial, sans-serif", group: 'Display' },
  libreBaskerville: { label: 'Libre Baskerville (Google)', stack: "'Libre Baskerville', Georgia, serif", group: 'Serif' },
  cormorant: { label: 'Cormorant Garamond (Google)', stack: "'Cormorant Garamond', Georgia, serif", group: 'Serif' },
  ebGaramond: { label: 'EB Garamond (Google)', stack: "'EB Garamond', Georgia, serif", group: 'Serif' },
  cinzel: { label: 'Cinzel (Google)', stack: "'Cinzel', Georgia, serif", group: 'Display' },
  abril: { label: 'Abril Fatface (Google)', stack: "'Abril Fatface', Georgia, serif", group: 'Display' },
  robotoMono: { label: 'Roboto Mono (Google)', stack: "'Roboto Mono', monospace", group: 'Monospace' },
  ibmPlexMono: { label: 'IBM Plex Mono (Google)', stack: "'IBM Plex Mono', monospace", group: 'Monospace' },
  merriweather: { label: 'Merriweather (Google)', stack: "'Merriweather', Georgia, serif", group: 'Serif' },
  inter: { label: 'Inter (Google)', stack: "'Inter', ui-sans-serif, system-ui, sans-serif", group: 'Sans-serif' },
  openSans: { label: 'Open Sans (Google)', stack: "'Open Sans', Arial, sans-serif", group: 'Sans-serif' },
  jakarta: { label: 'Plus Jakarta Sans (Google)', stack: "'Plus Jakarta Sans', 'Inter', ui-sans-serif, sans-serif", group: 'Sans-serif' },
  nunitoSans: { label: 'Nunito Sans (Google)', stack: "'Nunito Sans', 'Nunito', sans-serif", group: 'Sans-serif' },
  custom: { label: 'Font sendiri…', stack: 'Verdana, Geneva, sans-serif', group: 'Khusus' }
};

export const FONT_GROUPS: FontGroup[] = ['Sans-serif', 'Serif', 'Monospace', 'Display', 'Khusus'];

/** Elemen teks yang bisa memakai font berbeda-beda pada satu kartu. */
export type CardTextElement =
  | 'schoolName'
  | 'title'
  | 'name'
  | 'nis'
  | 'nisn'
  | 'className'
  | 'group'
  | 'codeLabel'
  | 'payload'
  | 'footer'
  | 'extra1'
  | 'extra2'
  | 'extra3';

export type TextAlign = 'left' | 'center' | 'right';

export interface TextStyle {
  fontSize: number;      // px, 0 = pakai bawaan
  rotation: number;      // derajat
  align: TextAlign;
  offsetX: number;       // mm
  offsetY: number;       // mm
  bold: boolean;
  italic: boolean;
  letterSpacing: number; // em
  lineHeight: number;
  uppercase: boolean;
  underline: boolean;
  /** Lebar area teks dalam mm; 0/tidak ada = selebar blok bawaannya. Teks mengecil/membungkus di dalamnya, kelebihan dipotong batas kartu. */
  widthMm?: number;
  /** Tinggi area teks dalam mm; 0/tidak ada = tinggi blok bawaannya. */
  heightMm?: number;
}

export interface CustomTextItem {
  id: string;
  text: string;
  font: CardFont;
  customFont: string;
  color: string;
  fontSize: number;
  rotation: number;
  align: TextAlign;
  x: number; // mm dari kiri
  y: number; // mm dari atas
  bold: boolean;
  italic: boolean;
  visible: boolean;
  flipX?: boolean;
  flipY?: boolean;
  z?: number;
  groupId?: string;
  strike?: boolean;
  vertical?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  outlineWidth?: number;
  outlineColor?: string;
  blendMode?: BlendMode;
  bgColor?: string;
  /** Lebar kotak teks bebas (mm); 0/tidak ada = sampai tepi kanan kartu. */
  widthMm?: number;
  /** Tinggi kotak teks bebas (mm); 0/tidak ada = tinggi isi teks. Kelebihan dipotong rapi. */
  heightMm?: number;
}

export const CARD_TEXT_ELEMENTS: { key: CardTextElement; label: string }[] = [
  { key: 'schoolName', label: 'Nama sekolah' },
  { key: 'title', label: 'Judul kartu' },
  { key: 'name', label: 'Nama siswa' },
  { key: 'nis', label: 'NIS' },
  { key: 'nisn', label: 'NISN' },
  { key: 'className', label: 'Kelas' },
  { key: 'group', label: 'Kelompok siswa' },
  { key: 'codeLabel', label: 'Label kode' },
  { key: 'payload', label: 'Isi payload / kode' },
  { key: 'footer', label: 'Teks bawah' },
  { key: 'extra1', label: 'Teks tambahan 1' },
  { key: 'extra2', label: 'Teks tambahan 2' },
  { key: 'extra3', label: 'Teks tambahan 3' }
];

export const CARD_DATE_FORMATS: { value: CardDateFormat; label: string; example: string }[] = [
  { value: 'YYYY-MM-DD', label: '2026-11-30', example: 'ISO' },
  { value: 'DD/MM/YYYY', label: '30/11/2026', example: 'Indonesia' },
  { value: 'MM/DD/YYYY', label: '11/30/2026', example: 'AS' },
  { value: 'DD MMM YYYY', label: '30 Nov 2026', example: 'Singkat' },
  { value: 'MMMM YYYY', label: 'November 2026', example: 'Bulan' },
  { value: 'long', label: '30 November 2026', example: 'Lengkap' }
];

export const PAGE_FORMATS: Record<PageFormat, { label: string; widthMm: number; heightMm: number }> = {
  A3: { label: 'A3 (297 × 420 mm)', widthMm: 297, heightMm: 420 },
  A4: { label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  A5: { label: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
  A6: { label: 'A6 (105 × 148 mm)', widthMm: 105, heightMm: 148 },
  B4: { label: 'B4 (257 × 364 mm)', widthMm: 257, heightMm: 364 },
  B5: { label: 'B5 (176 × 250 mm)', widthMm: 176, heightMm: 250 },
  F4: { label: 'F4 / Folio (216 × 330 mm)', widthMm: 216, heightMm: 330 },
  Letter: { label: 'Letter (216 × 279 mm)', widthMm: 216, heightMm: 279 },
  Legal: { label: 'Legal (216 × 356 mm)', widthMm: 216, heightMm: 356 }
};

export const CARD_PER_PAGE_OPTIONS = [1, 2, 3, 4, 6, 8, 9, 12, 16, 20, 24] as const;

const DEFAULT_CUSTOM_FONT_STACK = 'Verdana, Geneva, sans-serif';

export const DEFAULT_CARD_TEMPLATE: CardTemplate = {
  version: 1,
  sizePreset: 'id-card',
  widthMm: 85.6,
  heightMm: 54,
  orientation: 'landscape',
  backgroundStyle: 'gradient',
  backgroundColor: '#f0fdfa',
  backgroundGradientTo: '#ccfbf1',
  backgroundGradientAngle: 135,
  backgroundGradientStops: undefined,
  backgroundPattern: 'none',
  backgroundPatternColor: '#ffffff',
  backgroundPatternOpacity: 0.16,
  backgroundImageDataUrl: null,
  backgroundImageOpacity: 0.35,
  backgroundImageFit: 'cover',
  accentColor: '#1e4fd6',
  textColor: '#0f172a',
  mutedTextColor: '#475569',
  borderColor: '#3b6ee8',
  borderWidth: 1,
  borderRadius: 4,
  fontFamily: 'sans',
  customFontStack: DEFAULT_CUSTOM_FONT_STACK,
  textFonts: {
    schoolName: 'sans',
    title: 'sans',
    name: 'sans',
    nis: 'sans',
    nisn: 'sans',
    className: 'sans',
    group: 'sans',
    codeLabel: 'sans',
    payload: 'mono',
    footer: 'sans',
    extra1: 'sans',
    extra2: 'sans',
    extra3: 'sans'
  },
  textCustomFonts: {
    schoolName: DEFAULT_CUSTOM_FONT_STACK,
    title: DEFAULT_CUSTOM_FONT_STACK,
    name: DEFAULT_CUSTOM_FONT_STACK,
    nis: DEFAULT_CUSTOM_FONT_STACK,
    nisn: DEFAULT_CUSTOM_FONT_STACK,
    className: DEFAULT_CUSTOM_FONT_STACK,
    group: DEFAULT_CUSTOM_FONT_STACK,
    codeLabel: DEFAULT_CUSTOM_FONT_STACK,
    payload: DEFAULT_CUSTOM_FONT_STACK,
    footer: DEFAULT_CUSTOM_FONT_STACK,
    extra1: DEFAULT_CUSTOM_FONT_STACK,
    extra2: DEFAULT_CUSTOM_FONT_STACK,
    extra3: DEFAULT_CUSTOM_FONT_STACK
  },
  textColors: {
    schoolName: '#475569',
    title: '#1e4fd6',
    name: '#0f172a',
    nis: '#475569',
    nisn: '#475569',
    className: '#1e4fd6',
    group: '#475569',
    codeLabel: '#475569',
    payload: '#475569',
    footer: '#475569',
    extra1: '#475569',
    extra2: '#475569',
    extra3: '#475569'
  },
  textStyles: {
    schoolName: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    title: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: true, italic: false, letterSpacing: 0.04, lineHeight: 1.2, uppercase: false, underline: false },
    name: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: true, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    nis: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    nisn: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    className: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    group: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    codeLabel: { fontSize: 0, rotation: 0, align: 'center', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    payload: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    footer: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    extra1: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    extra2: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false },
    extra3: { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false }
  },
  customTexts: [],
  titleFontSize: 11,
  nameFontSize: 16,
  detailFontSize: 10,
  showLogo: true,
  logoWidthMm: 6,
  logoOffsetXmm: 0,
  logoOffsetYmm: 0,
  logoRotation: 0,
  showSchoolName: true,
  showTitle: true,
  showName: true,
  showNis: true,
  showNisn: false,
  showClass: true,
  showGroup: true,
  showQrLabel: true,
  showPayload: false,
  showCode: true,
  codePosition: 'auto',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  dateFormat: 'DD/MM/YYYY',
  schoolNameText: '{school}',
  titleText: 'KARTU PRESENSI SISWA',
  footerText: 'Tunjukkan kartu ini ke kamera saat presensi',
  qrLabelText: 'Scan saya',
  extraText1: '',
  extraText2: '',
  extraText3: '',
  showExtra1: false,
  showExtra2: false,
  showExtra3: false,
  qrSize: 92,
  qrBackgroundColor: '#ffffff',
  qrColor: '#000000',
  qrErrorCorrection: 'M',
  codeType: 'qr',
  barcodeFormat: 'CODE128',
  qrLogoEnabled: false,
  codeSizing: 'auto',
  pageFormat: 'A4',
  paperType: 'hvs',
  pageOrientation: 'portrait',
  cardsPerPage: 4,
  cardsPerPageAuto: true,
  pageMarginMm: 10,
  pageMarginTopMm: 10,
  pageMarginRightMm: 10,
  pageMarginBottomMm: 10,
  pageMarginLeftMm: 10,
  pageHeaderMm: 0,
  pageFooterMm: 0,
  pageCornerRadiusMm: 0,
  printScale: 100,
  printFontScale: 100,
  printFontColor: 'design',
  bleedMm: 0,
  safeAreaMm: 0,
  gapMm: 5,
  cutMarks: true,
  showPhoto: false,
  photoShape: 'rounded',
  photoWidthMm: 18,
  photoOffsetXmm: 4,
  photoOffsetYmm: 4,
  photoBorder: true,
  photoRotation: 0,
  photoFlipX: false,
  photoFlipY: false,
  printMode: 'front',
  backBackgroundStyle: 'gradient',
  backBackgroundColor: '#101e46',
  backBackgroundGradientTo: '#1e4fd6',
  backBackgroundGradientAngle: 135,
  backBackgroundImageDataUrl: null,
  backBackgroundImageOpacity: 0.35,
  backBackgroundImageFit: 'cover',
  backTitleText: 'TENTANG KARTU INI',
  backBodyText:
    'Kartu ini adalah identitas resmi presensi siswa {school}. Bawa dan tunjukkan kartu ini ke kamera saat presensi masuk dan pulang. Bila kartu hilang, segera laporkan ke wali kelas.',
  showBackLogo: true,
  showBackSchoolName: true,
  showBackIdentity: true,
  showBackCode: true,
  backCodeSizeMm: 16,
  customFontFace: null,
  shapes: [],
  photoBrightness: 100,
  photoContrast: 100,
  photoSaturation: 100,
  photoBlur: 0,
  photoGrayscale: 0,
  photoOpacity: 1,
  photoCropX: 50,
  photoCropY: 50,
  images: [],
  strokes: [],
  paths: [],
  linkedAssets: []
};

/** Batas aman data URL agar tidak melebihi kuota localStorage browser. */
export const MAX_BACKGROUND_DATA_URL = 2_500_000;
export const MAX_FONT_DATA_URL = 1_500_000;

/** Warna teks per elemen untuk preset model (judul, nama, pendukung). */
function presetTextColors(title: string, name: string, muted: string): Record<CardTextElement, string> {
  return {
    schoolName: muted,
    title,
    name,
    nis: muted,
    nisn: muted,
    className: title,
    group: muted,
    codeLabel: muted,
    payload: muted,
    footer: muted,
    extra1: muted,
    extra2: muted,
    extra3: muted
  };
}

export interface CardTemplatePreset {
  id: string;
  label: string;
  description: string;
  swatch: [string, string];
  patch: Partial<CardTemplate>;
}

/** Model kartu bawaan berbasis data (bukan gambar), sehingga ringan dan mudah diubah lagi. */
export const CARD_TEMPLATE_PRESETS: CardTemplatePreset[] = [
  {
    id: 'royal-sekolah',
    label: 'Royal Sekolah',
    description: 'Gradasi navy ke biru royal khas website sekolah, dengan pas foto.',
    swatch: ['#101e46', '#1e4fd6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#101e46',
      backgroundGradientTo: '#1e4fd6',
      accentColor: '#5cc8f2',
      textColor: '#ffffff',
      mutedTextColor: '#c3d9fc',
      borderColor: '#5cc8f2',
      qrColor: '#0a1533',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#5cc8f2', '#ffffff', '#c3d9fc')
    }
  },
  {
    id: 'terang-bersih',
    label: 'Terang Bersih',
    description: 'Latar putih bersih dan teks gelap, paling hemat tinta.',
    swatch: ['#ffffff', '#1e4fd6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#ffffff',
      accentColor: '#1e4fd6',
      textColor: '#0f172a',
      mutedTextColor: '#52607a',
      borderColor: '#dbe4f5',
      qrColor: '#0a1533',
      fontFamily: 'dmSans',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#1e4fd6', '#0f172a', '#52607a')
    }
  },
  {
    id: 'emas-premium',
    label: 'Emas Premium',
    description: 'Navy dalam dengan aksen emas, kesan resmi dan mewah.',
    swatch: ['#0a1533', '#d9a521'],
    patch: {
      sizePreset: 'card-large',
      orientation: 'landscape',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#0a1533',
      backgroundGradientTo: '#16224a',
      accentColor: '#d9a521',
      textColor: '#f8f3e3',
      mutedTextColor: '#d6c491',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#d9a521', '#f8f3e3', '#d6c491')
    }
  },
  {
    id: 'minimal-monokrom',
    label: 'Minimal Monokrom',
    description: 'Hitam-putih sederhana, cocok untuk fotokopi.',
    swatch: ['#ffffff', '#111827'],
    patch: {
      sizePreset: 'card-small',
      orientation: 'landscape',
      cardsPerPage: 12,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#ffffff',
      accentColor: '#111827',
      textColor: '#111827',
      mutedTextColor: '#6b7280',
      borderColor: '#e5e7eb',
      qrColor: '#000000',
      fontFamily: 'roboto',
      showPhoto: false,
      textColors: presetTextColors('#111827', '#111827', '#6b7280')
    }
  },
  {
    id: 'ceria-pastel',
    label: 'Ceria Pastel',
    description: 'Biru muda lembut dengan aksen oranye ceria.',
    swatch: ['#e0f2fe', '#f59e42'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#e0f2fe',
      backgroundGradientTo: '#dbeafe',
      accentColor: '#f59e42',
      textColor: '#0f172a',
      mutedTextColor: '#475569',
      borderColor: '#f59e42',
      qrColor: '#0a1533',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#c2660a', '#0f172a', '#475569')
    }
  },
  {
    id: 'klasik-serif',
    label: 'Klasik Serif',
    description: 'Kertas krem dengan font serif elegan.',
    swatch: ['#f7f1e3', '#92400e'],
    patch: {
      sizePreset: 'card-large',
      orientation: 'landscape',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#f7f1e3',
      backgroundGradientTo: '#f7f1e3',
      accentColor: '#92400e',
      textColor: '#292524',
      mutedTextColor: '#78716c',
      borderColor: '#a16207',
      qrColor: '#1c1917',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#92400e', '#292524', '#78716c')
    }
  },
  {
    id: 'neon-gelap',
    label: 'Neon Gelap',
    description: 'Latar sangat gelap beraksen cyan. Kode tetap hitam di atas putih agar mudah dipindai.',
    swatch: ['#050816', '#5cc8f2'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#050816',
      backgroundGradientTo: '#050816',
      accentColor: '#5cc8f2',
      textColor: '#e2e8f0',
      mutedTextColor: '#94a3b8',
      borderColor: '#1e4fd6',
      qrBackgroundColor: '#ffffff',
      qrColor: '#050816',
      fontFamily: 'montserrat',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#5cc8f2', '#e2e8f0', '#94a3b8')
    }
  },
  {
    id: 'potret-elegan',
    label: 'Potret Elegan',
    description: 'Ukuran potret besar, judul display, pas foto lingkaran.',
    swatch: ['#1e4fd6', '#d9a521'],
    patch: {
      sizePreset: 'card-large',
      orientation: 'portrait',
      cardsPerPage: 4,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#1e4fd6',
      backgroundGradientTo: '#5cc8f2',
      accentColor: '#ffffff',
      textColor: '#ffffff',
      mutedTextColor: '#e0eaff',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'bebas',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#e0eaff')
    }
  },
  {
    id: 'batik-nusantara',
    label: 'Batik Nusantara',
    description: 'Gradasi tanah batik dengan aksen emas.',
    swatch: ['#7c2d12', '#ea580c'],
    patch: {
      sizePreset: 'card-large',
      orientation: 'landscape',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#7c2d12',
      backgroundGradientTo: '#ea580c',
      accentColor: '#fbbf24',
      textColor: '#fff7ed',
      mutedTextColor: '#fed7aa',
      borderColor: '#f59e0b',
      qrColor: '#431407',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#fbbf24', '#fff7ed', '#fed7aa')
    }
  },
  {
    id: 'hutan-segar',
    label: 'Hutan Segar',
    description: 'Gradasi hijau segar yang menenangkan.',
    swatch: ['#14532d', '#16a34a'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#14532d',
      backgroundGradientTo: '#16a34a',
      accentColor: '#bbf7d0',
      textColor: '#f0fdf4',
      mutedTextColor: '#a7f3d0',
      borderColor: '#4ade80',
      qrColor: '#052e16',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#bbf7d0', '#f0fdf4', '#a7f3d0')
    }
  },
  {
    id: 'senja',
    label: 'Senja',
    description: 'Gradasi senja oranye yang hangat.',
    swatch: ['#7c2d12', '#f59e42'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#7c2d12',
      backgroundGradientTo: '#f59e42',
      accentColor: '#ffffff',
      textColor: '#fff7ed',
      mutedTextColor: '#ffedd5',
      borderColor: '#ffffff',
      qrColor: '#431407',
      fontFamily: 'montserrat',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#fff7ed', '#ffedd5')
    }
  },
  {
    id: 'monokrom-terbalik',
    label: 'Monokrom Terbalik',
    description: 'Hitam elegan dengan teks terang. Kode tetap hitam di atas putih agar terbaca.',
    swatch: ['#111827', '#f9fafb'],
    patch: {
      sizePreset: 'card-small',
      orientation: 'landscape',
      cardsPerPage: 12,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#111827',
      backgroundGradientTo: '#111827',
      accentColor: '#ffffff',
      textColor: '#f9fafb',
      mutedTextColor: '#9ca3af',
      borderColor: '#374151',
      qrBackgroundColor: '#ffffff',
      qrColor: '#111827',
      fontFamily: 'roboto',
      showPhoto: true,
      photoShape: 'square',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#f9fafb', '#9ca3af')
    }
  },
  {
    id: 'ungu-royal',
    label: 'Ungu Royal',
    description: 'Ungu royal bergradasi biru yang modern.',
    swatch: ['#4c1d95', '#1e4fd6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#4c1d95',
      backgroundGradientTo: '#1e4fd6',
      accentColor: '#5cc8f2',
      textColor: '#ffffff',
      mutedTextColor: '#ddd6fe',
      borderColor: '#8b5cf6',
      qrColor: '#2e1065',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#5cc8f2', '#ffffff', '#ddd6fe')
    }
  },
  {
    id: 'potret-ceria',
    label: 'Potret Ceria',
    description: 'Potret biru muda ke royal dengan pas foto lingkaran.',
    swatch: ['#5cc8f2', '#1e4fd6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#5cc8f2',
      backgroundGradientTo: '#1e4fd6',
      accentColor: '#ffffff',
      textColor: '#ffffff',
      mutedTextColor: '#e0eaff',
      borderColor: '#ffffff',
      qrColor: '#0a1533',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#e0eaff')
    }
  },
  {
    id: 'minimal-auto',
    label: 'Minimal Auto',
    description: 'Kartu mini terang dan hemat dengan jumlah per halaman otomatis penuh.',
    swatch: ['#ffffff', '#1e4fd6'],
    patch: {
      sizePreset: 'card-mini',
      orientation: 'landscape',
      cardsPerPage: 12,
      cardsPerPageAuto: true,
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#ffffff',
      accentColor: '#1e4fd6',
      textColor: '#0f172a',
      mutedTextColor: '#52607a',
      borderColor: '#dbe4f5',
      qrColor: '#0a1533',
      fontFamily: 'dmSans',
      showPhoto: false,
      textColors: presetTextColors('#1e4fd6', '#0f172a', '#52607a')
    }
  },
  {
    id: 'persegi-identitas',
    label: 'Persegi Identitas',
    description: 'Kartu persegi dengan judul display dan aksen emas.',
    swatch: ['#1e4fd6', '#d9a521'],
    patch: {
      sizePreset: 'square',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#1e4fd6',
      backgroundGradientTo: '#5cc8f2',
      accentColor: '#d9a521',
      textColor: '#ffffff',
      mutedTextColor: '#dbeafe',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'bebas',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#dbeafe')
    }
  },
  {
    id: 'potret-royal',
    label: 'Potret Royal',
    description: 'Potret 54 × 85,6 mm gradasi navy ke biru royal, pas foto membulat.',
    swatch: ['#101e46', '#1e4fd6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#101e46',
      backgroundGradientTo: '#1e4fd6',
      backgroundGradientAngle: 135,
      accentColor: '#5cc8f2',
      textColor: '#ffffff',
      mutedTextColor: '#c3d9fc',
      borderColor: '#5cc8f2',
      qrColor: '#0a1533',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#5cc8f2', '#ffffff', '#c3d9fc')
    }
  },
  {
    id: 'potret-putih-bersih',
    label: 'Potret Putih Bersih',
    description: 'Potret 54 × 85,6 mm latar putih bersih, hemat tinta, halaman otomatis penuh.',
    swatch: ['#ffffff', '#1e4fd6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 9,
      cardsPerPageAuto: true,
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#ffffff',
      backgroundGradientAngle: 135,
      accentColor: '#1e4fd6',
      textColor: '#0f172a',
      mutedTextColor: '#52607a',
      borderColor: '#dbe4f5',
      qrColor: '#0a1533',
      fontFamily: 'inter',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#1e4fd6', '#0f172a', '#52607a')
    }
  },
  {
    id: 'potret-emas',
    label: 'Potret Emas',
    description: 'Potret 54 × 85,6 mm navy gelap beraksen emas, pas foto lingkaran.',
    swatch: ['#0a1533', '#d9a521'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#0a1533',
      backgroundGradientTo: '#1f2937',
      backgroundGradientAngle: 135,
      accentColor: '#d9a521',
      textColor: '#f8f3e3',
      mutedTextColor: '#d6c491',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#d9a521', '#f8f3e3', '#d6c491')
    }
  },
  {
    id: 'potret-hijau',
    label: 'Potret Hijau Segar',
    description: 'Potret 54 × 85,6 mm gradasi hijau, pas foto bentuk arch.',
    swatch: ['#14532d', '#16a34a'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#14532d',
      backgroundGradientTo: '#16a34a',
      backgroundGradientAngle: 135,
      accentColor: '#bbf7d0',
      textColor: '#f0fdf4',
      mutedTextColor: '#a7f3d0',
      borderColor: '#4ade80',
      qrColor: '#052e16',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#bbf7d0', '#f0fdf4', '#a7f3d0')
    }
  },
  {
    id: 'potret-senja',
    label: 'Potret Senja',
    description: 'Potret 54 × 85,6 mm gradasi senja oranye hangat.',
    swatch: ['#7c2d12', '#f59e42'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#7c2d12',
      backgroundGradientTo: '#f59e42',
      backgroundGradientAngle: 135,
      accentColor: '#ffffff',
      textColor: '#fff7ed',
      mutedTextColor: '#ffedd5',
      borderColor: '#ffffff',
      qrColor: '#431407',
      fontFamily: 'montserrat',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#fff7ed', '#ffedd5')
    }
  },
  {
    id: 'potret-ungu',
    label: 'Potret Ungu Modern',
    description: 'Potret 54 × 85,6 mm ungu modern, pas foto segi enam.',
    swatch: ['#4c1d95', '#7c3aed'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#4c1d95',
      backgroundGradientTo: '#7c3aed',
      backgroundGradientAngle: 135,
      accentColor: '#ddd6fe',
      textColor: '#ffffff',
      mutedTextColor: '#e9d5ff',
      borderColor: '#a78bfa',
      qrColor: '#2e1065',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#ddd6fe', '#ffffff', '#e9d5ff')
    }
  },
  {
    id: 'potret-batik',
    label: 'Potret Batik',
    description: 'Potret 54 × 85,6 mm gradasi tanah batik beraksen emas, pas foto berlian.',
    swatch: ['#7c2d12', '#9a3412'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#7c2d12',
      backgroundGradientTo: '#9a3412',
      backgroundGradientAngle: 135,
      accentColor: '#fbbf24',
      textColor: '#fff7ed',
      mutedTextColor: '#fed7aa',
      borderColor: '#f59e0b',
      qrColor: '#431407',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'diamond',
      photoBorder: true,
      textColors: presetTextColors('#fbbf24', '#fff7ed', '#fed7aa')
    }
  },
  {
    id: 'potret-monokrom',
    label: 'Potret Monokrom',
    description: 'Potret 54 × 85,6 mm hitam-putih hemat dan jelas, halaman otomatis penuh.',
    swatch: ['#ffffff', '#111827'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 9,
      cardsPerPageAuto: true,
      backgroundStyle: 'solid',
      backgroundColor: '#ffffff',
      backgroundGradientTo: '#ffffff',
      backgroundGradientAngle: 135,
      accentColor: '#111827',
      textColor: '#111827',
      mutedTextColor: '#6b7280',
      borderColor: '#111827',
      qrColor: '#000000',
      fontFamily: 'roboto',
      showPhoto: true,
      photoShape: 'square',
      photoBorder: true,
      textColors: presetTextColors('#111827', '#111827', '#6b7280')
    }
  },
  {
    id: 'potret-pastel',
    label: 'Potret Pastel Pink',
    description: 'Potret 54 × 85,6 mm pastel pink lembut, pas foto lingkaran.',
    swatch: ['#fce7f3', '#fbcfe8'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#fce7f3',
      backgroundGradientTo: '#fbcfe8',
      backgroundGradientAngle: 180,
      accentColor: '#ec4899',
      textColor: '#831843',
      mutedTextColor: '#a05a7a',
      borderColor: '#f9a8d4',
      qrColor: '#500724',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#ec4899', '#831843', '#a05a7a')
    }
  },
  {
    id: 'potret-toska',
    label: 'Potret Toska',
    description: 'Potret 54 × 85,6 mm gradasi toska segar, pas foto arch.',
    swatch: ['#134e4a', '#0d9488'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#134e4a',
      backgroundGradientTo: '#0d9488',
      backgroundGradientAngle: 135,
      accentColor: '#5eead4',
      textColor: '#f0fdfa',
      mutedTextColor: '#99f6e4',
      borderColor: '#2dd4bf',
      qrColor: '#042f2e',
      fontFamily: 'dmSans',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#5eead4', '#f0fdfa', '#99f6e4')
    }
  },
  {
    id: 'potret-merah',
    label: 'Potret Merah Putih',
    description: 'Potret 54 × 85,6 mm merah resmi beraksen putih.',
    swatch: ['#7f1d1d', '#b91c1c'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#7f1d1d',
      backgroundGradientTo: '#b91c1c',
      backgroundGradientAngle: 135,
      accentColor: '#ffffff',
      textColor: '#ffffff',
      mutedTextColor: '#fecaca',
      borderColor: '#fca5a5',
      qrColor: '#450a0a',
      fontFamily: 'bebas',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#fecaca')
    }
  },
  {
    id: 'potret-langit',
    label: 'Potret Langit',
    description: 'Potret 54 × 85,6 mm biru langit terang, pas foto segi enam.',
    swatch: ['#e0f2fe', '#bae6fd'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#e0f2fe',
      backgroundGradientTo: '#bae6fd',
      backgroundGradientAngle: 180,
      accentColor: '#0284c7',
      textColor: '#082f49',
      mutedTextColor: '#3a6ea5',
      borderColor: '#7dd3fc',
      qrColor: '#0c2a4a',
      fontFamily: 'quicksand',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#0284c7', '#082f49', '#3a6ea5')
    }
  },
  {
    id: 'potret-kopi',
    label: 'Potret Kopi',
    description: 'Potret 54 × 85,6 mm gradasi cokelat kopi yang hangat.',
    swatch: ['#3f2a1d', '#8b5a2b'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#3f2a1d',
      backgroundGradientTo: '#8b5a2b',
      backgroundGradientAngle: 135,
      accentColor: '#d6a35c',
      textColor: '#fdf6ec',
      mutedTextColor: '#e7c9a9',
      borderColor: '#b07d4f',
      qrColor: '#2b1a10',
      fontFamily: 'lora',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#d6a35c', '#fdf6ec', '#e7c9a9')
    }
  },
  {
    id: 'potret-samudra',
    label: 'Potret Samudra',
    description: 'Potret 54 × 85,6 mm biru laut dalam, pas foto arch.',
    swatch: ['#082f49', '#0369a1'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#082f49',
      backgroundGradientTo: '#0369a1',
      backgroundGradientAngle: 135,
      accentColor: '#7dd3fc',
      textColor: '#f0f9ff',
      mutedTextColor: '#bae6fd',
      borderColor: '#38bdf8',
      qrColor: '#082f49',
      fontFamily: 'inter',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#7dd3fc', '#f0f9ff', '#bae6fd')
    }
  },
  {
    id: 'potret-sakura',
    label: 'Potret Sakura',
    description: 'Potret 54 × 85,6 mm merah muda sakura yang lembut, pas foto lingkaran.',
    swatch: ['#fff1f2', '#ffe4e6'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#fff1f2',
      backgroundGradientTo: '#ffe4e6',
      backgroundGradientAngle: 180,
      accentColor: '#e11d48',
      textColor: '#881337',
      mutedTextColor: '#b4536b',
      borderColor: '#fda4af',
      qrColor: '#881337',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#e11d48', '#881337', '#b4536b')
    }
  },
  {
    id: 'potret-lavender',
    label: 'Potret Lavender',
    description: 'Potret 54 × 85,6 mm lavender lembut, pas foto segi enam.',
    swatch: ['#ede9fe', '#ddd6fe'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#ede9fe',
      backgroundGradientTo: '#ddd6fe',
      backgroundGradientAngle: 180,
      accentColor: '#8b5cf6',
      textColor: '#4c1d95',
      mutedTextColor: '#7c5cbf',
      borderColor: '#c4b5fd',
      qrColor: '#4c1d95',
      fontFamily: 'quicksand',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#8b5cf6', '#4c1d95', '#7c5cbf')
    }
  },
  {
    id: 'potret-zamrud',
    label: 'Potret Zamrud',
    description: 'Potret 54 × 85,6 mm zamrud mewah beraksen emas, pas foto lingkaran.',
    swatch: ['#064e3b', '#059669'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#064e3b',
      backgroundGradientTo: '#059669',
      backgroundGradientAngle: 135,
      accentColor: '#fbbf24',
      textColor: '#ecfdf5',
      mutedTextColor: '#a7f3d0',
      borderColor: '#d9a521',
      qrColor: '#022c22',
      fontFamily: 'cormorant',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#fbbf24', '#ecfdf5', '#a7f3d0')
    }
  },
  {
    id: 'potret-krem-klasik',
    label: 'Potret Krem Klasik',
    description: 'Potret 54 × 85,6 mm krem klasik serif yang elegan.',
    swatch: ['#faf6ee', '#92400e'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#faf6ee',
      backgroundGradientTo: '#faf6ee',
      backgroundGradientAngle: 135,
      accentColor: '#92400e',
      textColor: '#292524',
      mutedTextColor: '#78716c',
      borderColor: '#a16207',
      qrColor: '#292524',
      fontFamily: 'libreBaskerville',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#92400e', '#292524', '#78716c')
    }
  },
  {
    id: 'potret-charcoal',
    label: 'Potret Charcoal',
    description: 'Potret 54 × 85,6 mm abu arang tegas, pas foto kotak.',
    swatch: ['#111827', '#f9fafb'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#111827',
      backgroundGradientTo: '#111827',
      backgroundGradientAngle: 135,
      accentColor: '#f9fafb',
      textColor: '#f9fafb',
      mutedTextColor: '#9ca3af',
      borderColor: '#374151',
      qrColor: '#111827',
      fontFamily: 'montserrat',
      showPhoto: true,
      photoShape: 'square',
      photoBorder: true,
      textColors: presetTextColors('#f9fafb', '#f9fafb', '#9ca3af')
    }
  },
  {
    id: 'potret-pelangi-pastel',
    label: 'Potret Pelangi Pastel',
    description: 'Potret 54 × 85,6 mm pastel biru ke pink, pas foto arch.',
    swatch: ['#e0e7ff', '#fce7f3'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#e0e7ff',
      backgroundGradientTo: '#fce7f3',
      backgroundGradientAngle: 160,
      accentColor: '#db2777',
      textColor: '#312e81',
      mutedTextColor: '#7a6fb0',
      borderColor: '#f9a8d4',
      qrColor: '#312e81',
      fontFamily: 'nunitoSans',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#db2777', '#312e81', '#7a6fb0')
    }
  },
  {
    id: 'potret-burgundy',
    label: 'Potret Burgundy',
    description: 'Potret 54 × 85,6 mm burgundy mewah beraksen emas, pas foto berlian.',
    swatch: ['#4a0e12', '#881337'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#4a0e12',
      backgroundGradientTo: '#881337',
      backgroundGradientAngle: 135,
      accentColor: '#fbbf24',
      textColor: '#fdf2f8',
      mutedTextColor: '#fbcfe8',
      borderColor: '#d9a521',
      qrColor: '#2b0507',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'diamond',
      photoBorder: true,
      textColors: presetTextColors('#fbbf24', '#fdf2f8', '#fbcfe8')
    }
  },
  {
    id: 'potret-olive',
    label: 'Potret Olive',
    description: 'Potret 54 × 85,6 mm hijau olive segar.',
    swatch: ['#365314', '#65a30d'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#365314',
      backgroundGradientTo: '#65a30d',
      backgroundGradientAngle: 135,
      accentColor: '#bef264',
      textColor: '#f7fee7',
      mutedTextColor: '#d9f99d',
      borderColor: '#84cc16',
      qrColor: '#1a2e05',
      fontFamily: 'lato',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#bef264', '#f7fee7', '#d9f99d')
    }
  },
  {
    id: 'potret-abu-biru',
    label: 'Potret Abu Biru',
    description: 'Potret 54 × 85,6 mm slate biru modern, pas foto segi enam.',
    swatch: ['#0f172a', '#334155'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#0f172a',
      backgroundGradientTo: '#334155',
      backgroundGradientAngle: 135,
      accentColor: '#38bdf8',
      textColor: '#f1f5f9',
      mutedTextColor: '#94a3b8',
      borderColor: '#475569',
      qrColor: '#020617',
      fontFamily: 'inter',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#38bdf8', '#f1f5f9', '#94a3b8')
    }
  },
  {
    id: 'potret-kuning-ceria',
    label: 'Potret Kuning Ceria',
    description: 'Potret 54 × 85,6 mm kuning ceria, pas foto lingkaran.',
    swatch: ['#fef9c3', '#fef08a'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#fef9c3',
      backgroundGradientTo: '#fef08a',
      backgroundGradientAngle: 180,
      accentColor: '#ca8a04',
      textColor: '#713f12',
      mutedTextColor: '#a16207',
      borderColor: '#facc15',
      qrColor: '#713f12',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#ca8a04', '#713f12', '#a16207')
    }
  },
  {
    id: 'potret-mint',
    label: 'Potret Mint',
    description: 'Potret 54 × 85,6 mm mint segar terang, pas foto arch.',
    swatch: ['#ecfdf5', '#d1fae5'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 9,
      cardsPerPageAuto: true,
      backgroundStyle: 'gradient',
      backgroundColor: '#ecfdf5',
      backgroundGradientTo: '#d1fae5',
      backgroundGradientAngle: 180,
      accentColor: '#10b981',
      textColor: '#064e3b',
      mutedTextColor: '#3f8a6d',
      borderColor: '#6ee7b7',
      qrColor: '#064e3b',
      fontFamily: 'quicksand',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#10b981', '#064e3b', '#3f8a6d')
    }
  },
  {
    id: 'potret-koral',
    label: 'Potret Koral',
    description: 'Potret 54 × 85,6 mm gradasi koral ke pink yang berani.',
    swatch: ['#881337', '#fb7185'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#881337',
      backgroundGradientTo: '#fb7185',
      backgroundGradientAngle: 135,
      accentColor: '#ffe4e6',
      textColor: '#ffffff',
      mutedTextColor: '#fecdd3',
      borderColor: '#fda4af',
      qrColor: '#500724',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffe4e6', '#ffffff', '#fecdd3')
    }
  },
  {
    id: 'potret-noir',
    label: 'Potret Noir',
    description: 'Potret 54 × 85,6 mm hitam pekat beraksen emas, pas foto berlian.',
    swatch: ['#000000', '#d4af37'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#000000',
      backgroundGradientTo: '#000000',
      backgroundGradientAngle: 135,
      accentColor: '#d4af37',
      textColor: '#f5f5f5',
      mutedTextColor: '#a3a3a3',
      borderColor: '#404040',
      qrColor: '#000000',
      fontFamily: 'cinzel',
      showPhoto: true,
      photoShape: 'diamond',
      photoBorder: true,
      textColors: presetTextColors('#d4af37', '#f5f5f5', '#a3a3a3')
    }
  },
  {
    id: 'potret-royal-terang',
    label: 'Potret Royal Terang',
    description: 'Potret 54 × 85,6 mm biru royal terang, pas foto segi enam.',
    swatch: ['#1d4ed8', '#bfdbfe'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#1d4ed8',
      backgroundGradientTo: '#2563eb',
      backgroundGradientAngle: 135,
      accentColor: '#bfdbfe',
      textColor: '#ffffff',
      mutedTextColor: '#dbeafe',
      borderColor: '#60a5fa',
      qrColor: '#172554',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#bfdbfe', '#ffffff', '#dbeafe')
    }
  },
  {
    id: 'potret-pelangi-gradasi',
    label: 'Potret Pelangi Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna biru–toska–hijau–emas, pola titik.',
    swatch: ['#1e4fd6', '#f59e0b'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#1e4fd6',
      backgroundGradientTo: '#f59e0b',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#1e4fd6', '#0ea5b7', '#22c55e', '#f59e0b'],
      backgroundPattern: 'dots',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.16,
      accentColor: '#ffffff',
      textColor: '#ffffff',
      mutedTextColor: '#e0f2fe',
      borderColor: '#ffffff',
      qrColor: '#0a1533',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#e0f2fe')
    }
  },
  {
    id: 'potret-sunset-gradasi',
    label: 'Potret Sunset Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna senja, pola gelombang.',
    swatch: ['#500724', '#fbbf24'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#500724',
      backgroundGradientTo: '#fbbf24',
      backgroundGradientAngle: 180,
      backgroundGradientStops: ['#500724', '#be185d', '#f97316', '#fbbf24'],
      backgroundPattern: 'waves',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.16,
      accentColor: '#ffe4e6',
      textColor: '#ffffff',
      mutedTextColor: '#fecdd3',
      borderColor: '#ffffff',
      qrColor: '#500724',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#ffe4e6', '#ffffff', '#fecdd3')
    }
  },
  {
    id: 'potret-samudra-gradasi',
    label: 'Potret Samudra Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 3 warna laut dalam, pola garis miring.',
    swatch: ['#082f49', '#2dd4bf'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#082f49',
      backgroundGradientTo: '#2dd4bf',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#082f49', '#0369a1', '#2dd4bf'],
      backgroundPattern: 'stripes',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.14,
      accentColor: '#7dd3fc',
      textColor: '#f0f9ff',
      mutedTextColor: '#bae6fd',
      borderColor: '#38bdf8',
      qrColor: '#082f49',
      fontFamily: 'inter',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#7dd3fc', '#f0f9ff', '#bae6fd')
    }
  },
  {
    id: 'potret-hutan-gradasi',
    label: 'Potret Hutan Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 3 warna hutan, pola belah ketupat.',
    swatch: ['#052e16', '#84cc16'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#052e16',
      backgroundGradientTo: '#84cc16',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#052e16', '#166534', '#84cc16'],
      backgroundPattern: 'diamonds',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.15,
      accentColor: '#bef264',
      textColor: '#f0fdf4',
      mutedTextColor: '#bbf7d0',
      borderColor: '#4ade80',
      qrColor: '#052e16',
      fontFamily: 'lora',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#bef264', '#f0fdf4', '#bbf7d0')
    }
  },
  {
    id: 'potret-ungu-gradasi',
    label: 'Potret Ungu Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 3 warna ungu ke pink, pola titik.',
    swatch: ['#2e1065', '#db2777'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#2e1065',
      backgroundGradientTo: '#db2777',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#2e1065', '#6d28d9', '#db2777'],
      backgroundPattern: 'dots',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.18,
      accentColor: '#fbcfe8',
      textColor: '#ffffff',
      mutedTextColor: '#f5d0fe',
      borderColor: '#a78bfa',
      qrColor: '#2e1065',
      fontFamily: 'montserrat',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#fbcfe8', '#ffffff', '#f5d0fe')
    }
  },
  {
    id: 'potret-emas-gradasi',
    label: 'Potret Emas Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna emas, pola kisi-kisi.',
    swatch: ['#451a03', '#d97706'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#451a03',
      backgroundGradientTo: '#f59e0b',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#451a03', '#92400e', '#d97706', '#f59e0b'],
      backgroundPattern: 'grid',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.15,
      accentColor: '#fde68a',
      textColor: '#fff7ed',
      mutedTextColor: '#fde68a',
      borderColor: '#f59e0b',
      qrColor: '#451a03',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'diamond',
      photoBorder: true,
      textColors: presetTextColors('#fde68a', '#fff7ed', '#fde68a')
    }
  },
  {
    id: 'potret-pastel-gradasi',
    label: 'Potret Pastel Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna pastel terang, pola titik.',
    swatch: ['#dbeafe', '#fef3c7'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#dbeafe',
      backgroundGradientTo: '#fef3c7',
      backgroundGradientAngle: 160,
      backgroundGradientStops: ['#dbeafe', '#e9d5ff', '#fbcfe8', '#fef3c7'],
      backgroundPattern: 'dots',
      backgroundPatternColor: '#9333ea',
      backgroundPatternOpacity: 0.16,
      accentColor: '#9333ea',
      textColor: '#312e81',
      mutedTextColor: '#6b5b95',
      borderColor: '#c4b5fd',
      qrColor: '#312e81',
      fontFamily: 'quicksand',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#9333ea', '#312e81', '#6b5b95')
    }
  },
  {
    id: 'potret-bumi-gradasi',
    label: 'Potret Bumi Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna bumi, pola gelombang.',
    swatch: ['#422006', '#b45309'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#422006',
      backgroundGradientTo: '#d6a35c',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#422006', '#854d0e', '#b45309', '#d6a35c'],
      backgroundPattern: 'waves',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.16,
      accentColor: '#fde68a',
      textColor: '#fff7ed',
      mutedTextColor: '#f5e6c8',
      borderColor: '#d6a35c',
      qrColor: '#422006',
      fontFamily: 'lora',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#fde68a', '#fff7ed', '#f5e6c8')
    }
  },
  {
    id: 'potret-malam-gradasi',
    label: 'Potret Malam Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna malam berbintang, pola belah ketupat.',
    swatch: ['#020617', '#94a3b8'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#020617',
      backgroundGradientTo: '#64748b',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#020617', '#1e293b', '#475569', '#64748b'],
      backgroundPattern: 'diamonds',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.18,
      accentColor: '#e2e8f0',
      textColor: '#f1f5f9',
      mutedTextColor: '#cbd5e1',
      borderColor: '#94a3b8',
      qrColor: '#020617',
      fontFamily: 'cinzel',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#e2e8f0', '#f1f5f9', '#cbd5e1')
    }
  },
  {
    id: 'potret-permen-gradasi',
    label: 'Potret Permen Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna permen ceria, pola kotak-kotak.',
    swatch: ['#06b6d4', '#f59e0b'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#06b6d4',
      backgroundGradientTo: '#f59e0b',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b'],
      backgroundPattern: 'checker',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.12,
      accentColor: '#ffffff',
      textColor: '#ffffff',
      mutedTextColor: '#fce7f3',
      borderColor: '#ffffff',
      qrColor: '#500724',
      fontFamily: 'nunito',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#fce7f3')
    }
  },
  {
    id: 'potret-daun-gradasi',
    label: 'Potret Daun Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 3 warna daun, pola gelombang.',
    swatch: ['#064e3b', '#10b981'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#064e3b',
      backgroundGradientTo: '#10b981',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#064e3b', '#059669', '#10b981'],
      backgroundPattern: 'waves',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.16,
      accentColor: '#a7f3d0',
      textColor: '#ecfdf5',
      mutedTextColor: '#bbf7d0',
      borderColor: '#34d399',
      qrColor: '#022c22',
      fontFamily: 'dmSans',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#a7f3d0', '#ecfdf5', '#bbf7d0')
    }
  },
  {
    id: 'potret-api-gradasi',
    label: 'Potret Api Gradasi',
    description: 'Potret 54 × 85,6 mm gradasi 4 warna api, pola garis miring.',
    swatch: ['#450a0a', '#fbbf24'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#450a0a',
      backgroundGradientTo: '#fbbf24',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#450a0a', '#b91c1c', '#f97316', '#fbbf24'],
      backgroundPattern: 'stripes',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.14,
      accentColor: '#ffffff',
      textColor: '#ffffff',
      mutedTextColor: '#ffedd5',
      borderColor: '#ffffff',
      qrColor: '#450a0a',
      fontFamily: 'bebas',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#ffffff', '#ffffff', '#ffedd5')
    }
  },
  {
    id: 'aurora-potret',
    label: 'Aurora Potret',
    description: 'Potret 54 × 85,6 mm gradasi radial aurora 5 warna dengan pola bintang berkilau.',
    swatch: ['#0b1026', '#0ea5b7'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'radial',
      backgroundColor: '#0b1026',
      backgroundGradientTo: '#ec4899',
      backgroundGradientStops: ['#0b1026', '#134e4a', '#0ea5b7', '#7c3aed', '#ec4899'],
      backgroundPattern: 'sparkles',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.22,
      accentColor: '#5eead4',
      textColor: '#ffffff',
      mutedTextColor: '#a5f3fc',
      borderColor: '#5eead4',
      qrColor: '#0a1533',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#5eead4', '#ffffff', '#a5f3fc')
    }
  },
  {
    id: 'neon-kota',
    label: 'Neon Kota',
    description: 'Lanskap gelap neon biru–cyan–magenta dengan pola kisi teknologi.',
    swatch: ['#050816', '#06b6d4'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#050816',
      backgroundGradientTo: '#d946ef',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#050816', '#1d4ed8', '#06b6d4', '#d946ef'],
      backgroundPattern: 'grid',
      backgroundPatternColor: '#67e8f9',
      backgroundPatternOpacity: 0.18,
      accentColor: '#22d3ee',
      textColor: '#ecfeff',
      mutedTextColor: '#67e8f9',
      borderColor: '#d946ef',
      qrColor: '#0a1533',
      fontFamily: 'dmSans',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#22d3ee', '#ffffff', '#a5f3fc')
    }
  },
  {
    id: 'batik-floral-potret',
    label: 'Batik Floral Potret',
    description: 'Potret toska-emas berkesan batik dengan pola daun tropis.',
    swatch: ['#042f2e', '#d9a521'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#042f2e',
      backgroundGradientTo: '#d9a521',
      backgroundGradientAngle: 150,
      backgroundGradientStops: ['#042f2e', '#0f766e', '#14b8a6', '#d9a521'],
      backgroundPattern: 'leaves',
      backgroundPatternColor: '#fde68a',
      backgroundPatternOpacity: 0.16,
      accentColor: '#d9a521',
      textColor: '#ffffff',
      mutedTextColor: '#ccfbf1',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#fbbf24', '#ffffff', '#ccfbf1')
    }
  },
  {
    id: 'samudra-gelembung',
    label: 'Samudra Gelembung',
    description: 'Lanskap radial biru samudra dengan pola lingkaran gelembung.',
    swatch: ['#082f49', '#38bdf8'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'radial',
      backgroundColor: '#082f49',
      backgroundGradientTo: '#a5f3fc',
      backgroundGradientStops: ['#082f49', '#0369a1', '#38bdf8', '#a5f3fc'],
      backgroundPattern: 'rings',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.2,
      accentColor: '#38bdf8',
      textColor: '#ffffff',
      mutedTextColor: '#bae6fd',
      borderColor: '#7dd3fc',
      qrColor: '#0a1533',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#7dd3fc', '#ffffff', '#bae6fd')
    }
  },
  {
    id: 'retro-confetti-potret',
    label: 'Retro Confetti Potret',
    description: 'Potret krem ceria dengan pola confetti pesta warna-warni.',
    swatch: ['#fff7e6', '#e11d48'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'solid',
      backgroundColor: '#fff7e6',
      backgroundGradientTo: '#fff7e6',
      backgroundPattern: 'confetti',
      backgroundPatternColor: '#e11d48',
      backgroundPatternOpacity: 0.5,
      accentColor: '#e11d48',
      textColor: '#292524',
      mutedTextColor: '#78716c',
      borderColor: '#f59e0b',
      qrColor: '#0a1533',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#e11d48', '#292524', '#78716c')
    }
  },
  {
    id: 'islamic-geo-potret',
    label: 'Islamic Geo Potret',
    description: 'Potret navy-emas dengan pola sarang segi enam geometris.',
    swatch: ['#0a1533', '#d9a521'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#0a1533',
      backgroundGradientTo: '#1e3a5f',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#0a1533', '#16224a', '#1e3a5f'],
      backgroundPattern: 'hexagons',
      backgroundPatternColor: '#d9a521',
      backgroundPatternOpacity: 0.16,
      accentColor: '#d9a521',
      textColor: '#f8f3e3',
      mutedTextColor: '#d6c491',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      textColors: presetTextColors('#d9a521', '#f8f3e3', '#d6c491')
    }
  },
  {
    id: 'senja-awan-potret',
    label: 'Senja Awan Potret',
    description: 'Potret radial senja dengan pola awan lembut putih.',
    swatch: ['#7f1d1d', '#fbbf24'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'radial',
      backgroundColor: '#7f1d1d',
      backgroundGradientTo: '#fbbf24',
      backgroundGradientStops: ['#7f1d1d', '#be123c', '#f97316', '#fbbf24'],
      backgroundPattern: 'clouds',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.3,
      accentColor: '#fbbf24',
      textColor: '#ffffff',
      mutedTextColor: '#ffe4e6',
      borderColor: '#fbbf24',
      qrColor: '#0a1533',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#fde68a', '#ffffff', '#ffe4e6')
    }
  },
  {
    id: 'permen-sparkle-potret',
    label: 'Permen Sparkle Potret',
    description: 'Potret pastel permen dengan pola bintang berkilau putih.',
    swatch: ['#fbcfe8', '#c4b5fd'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#fbcfe8',
      backgroundGradientTo: '#93c5fd',
      backgroundGradientAngle: 120,
      backgroundGradientStops: ['#fbcfe8', '#f9a8d4', '#c4b5fd', '#93c5fd'],
      backgroundPattern: 'sparkles',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.3,
      accentColor: '#db2777',
      textColor: '#831843',
      mutedTextColor: '#9d174d',
      borderColor: '#f472b6',
      qrColor: '#831843',
      fontFamily: 'poppins',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      textColors: presetTextColors('#db2777', '#831843', '#9d174d')
    }
  },
  {
    id: 'hutan-daun',
    label: 'Hutan Daun',
    description: 'Lanskap gradasi hutan segar dengan pola daun tropis.',
    swatch: ['#052e16', '#22c55e'],
    patch: {
      sizePreset: 'card-large',
      orientation: 'landscape',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#052e16',
      backgroundGradientTo: '#bef264',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#052e16', '#166534', '#22c55e', '#bef264'],
      backgroundPattern: 'leaves',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.14,
      accentColor: '#84cc16',
      textColor: '#ffffff',
      mutedTextColor: '#d9f99d',
      borderColor: '#84cc16',
      qrColor: '#052e16',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#bef264', '#ffffff', '#d9f99d')
    }
  },
  {
    id: 'emas-3d-potret',
    label: 'Emas 3D Potret',
    description: 'Potret charcoal-emas dengan dekorasi grafis kubus, bola, dan piramida 3D.',
    swatch: ['#111827', '#d9a521'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#111827',
      backgroundGradientTo: '#374151',
      backgroundGradientAngle: 135,
      backgroundGradientStops: ['#111827', '#1f2937', '#374151'],
      backgroundPattern: 'diamonds',
      backgroundPatternColor: '#d9a521',
      backgroundPatternOpacity: 0.18,
      accentColor: '#d9a521',
      textColor: '#f8f3e3',
      mutedTextColor: '#d6c491',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      shapes: [
        { id: 'preset-emas3d-bola', type: 'sphere', x: 39, y: 3, widthMm: 12, heightMm: 12, rotation: 0, fill: '#d9a521', stroke: '#d9a521', strokeWidth: 0, opacity: 0.95, visible: true, z: 0 },
        { id: 'preset-emas3d-kubus', type: 'cube', x: 3, y: 63, widthMm: 11, heightMm: 11, rotation: 0, fill: '#c9931b', stroke: '#92400e', strokeWidth: 0.4, opacity: 0.95, visible: true, z: 0 },
        { id: 'preset-emas3d-piramida', type: 'pyramid', x: 41, y: 67, widthMm: 10, heightMm: 10, rotation: 0, fill: '#b45309', stroke: '#92400e', strokeWidth: 0.4, opacity: 0.95, visible: true, z: 0 }
      ],
      textColors: presetTextColors('#fbbf24', '#f8f3e3', '#d6c491')
    }
  },
  {
    id: 'paper-cut-anak',
    label: 'Paper Cut Anak',
    description: 'Lanskap pastel ceria dengan gumpal, bola, dan ombak ala potongan kertas.',
    swatch: ['#fef3c7', '#f9a8d4'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#fef3c7',
      backgroundGradientTo: '#bfdbfe',
      backgroundGradientAngle: 120,
      backgroundGradientStops: ['#fef3c7', '#fbcfe8', '#bfdbfe'],
      backgroundPattern: 'halftone',
      backgroundPatternColor: '#f472b6',
      backgroundPatternOpacity: 0.18,
      accentColor: '#e11d48',
      textColor: '#1c1917',
      mutedTextColor: '#57534e',
      borderColor: '#f59e0b',
      qrColor: '#1c1917',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'rounded',
      photoBorder: true,
      shapes: [
        { id: 'preset-anak-gumpal', type: 'blob', x: 1, y: 1, widthMm: 17, heightMm: 13, rotation: 0, fill: '#f9a8d4', stroke: '#ec4899', strokeWidth: 0, opacity: 0.85, visible: true, z: 0 },
        { id: 'preset-anak-bola', type: 'sphere', x: 70, y: 2, widthMm: 13, heightMm: 13, rotation: 0, fill: '#f59e0b', stroke: '#f59e0b', strokeWidth: 0, opacity: 0.95, visible: true, z: 0 },
        { id: 'preset-anak-ombak', type: 'wave', x: 0, y: 43, widthMm: 85.6, heightMm: 11, rotation: 0, fill: '#6ee7b7', stroke: '#34d399', strokeWidth: 0, opacity: 0.8, visible: true, z: 0 }
      ],
      textColors: presetTextColors('#e11d48', '#1c1917', '#57534e')
    }
  },
  {
    id: 'lava-ember-potret',
    label: 'Lava Ember Potret',
    description: 'Potret hitam-merah lava dengan pola segitiga bara api.',
    swatch: ['#450a0a', '#f59e0b'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#450a0a',
      backgroundGradientTo: '#fbbf24',
      backgroundGradientAngle: 160,
      backgroundGradientStops: ['#450a0a', '#991b1b', '#ea580c', '#fbbf24'],
      backgroundPattern: 'triangles',
      backgroundPatternColor: '#fdba74',
      backgroundPatternOpacity: 0.16,
      accentColor: '#fbbf24',
      textColor: '#fff7ed',
      mutedTextColor: '#fed7aa',
      borderColor: '#f97316',
      qrColor: '#450a0a',
      fontFamily: 'dmSans',
      showPhoto: true,
      photoShape: 'hexagon',
      photoBorder: true,
      textColors: presetTextColors('#fbbf24', '#fff7ed', '#fed7aa')
    }
  },
  {
    id: 'royal-pita-potret',
    label: 'Royal Pita Potret',
    description: 'Potret navy-emas dengan pita dan segel bintang dekoratif.',
    swatch: ['#0a1533', '#d9a521'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'portrait',
      cardsPerPage: 6,
      cardsPerPageAuto: false,
      backgroundStyle: 'gradient',
      backgroundColor: '#0a1533',
      backgroundGradientTo: '#713f12',
      backgroundGradientAngle: 150,
      backgroundGradientStops: ['#0a1533', '#16224a', '#713f12'],
      backgroundPattern: 'sparkles',
      backgroundPatternColor: '#d9a521',
      backgroundPatternOpacity: 0.18,
      accentColor: '#d9a521',
      textColor: '#f8f3e3',
      mutedTextColor: '#d6c491',
      borderColor: '#d9a521',
      qrColor: '#0a1533',
      fontFamily: 'playfair',
      showPhoto: true,
      photoShape: 'arch',
      photoBorder: true,
      shapes: [
        { id: 'preset-pita', type: 'ribbon', x: 9, y: 4, widthMm: 36, heightMm: 10, rotation: 0, fill: '#d9a521', stroke: '#92400e', strokeWidth: 0.4, opacity: 0.95, visible: true, z: 0 },
        { id: 'preset-segel', type: 'burst', x: 41, y: 60, widthMm: 12, heightMm: 12, rotation: 12, fill: '#f59e0b', stroke: '#b45309', strokeWidth: 0.4, opacity: 0.9, visible: true, z: 0 }
      ],
      textColors: presetTextColors('#fbbf24', '#f8f3e3', '#d6c491')
    }
  },
  {
    id: 'mint-gelembung',
    label: 'Mint Gelembung',
    description: 'Lanskap radial hijau mint dengan pola lingkaran gelembung.',
    swatch: ['#022c22', '#2dd4bf'],
    patch: {
      sizePreset: 'id-card',
      orientation: 'landscape',
      cardsPerPage: 8,
      cardsPerPageAuto: false,
      backgroundStyle: 'radial',
      backgroundColor: '#022c22',
      backgroundGradientTo: '#99f6e4',
      backgroundGradientStops: ['#022c22', '#0f766e', '#2dd4bf', '#99f6e4'],
      backgroundPattern: 'rings',
      backgroundPatternColor: '#ffffff',
      backgroundPatternOpacity: 0.18,
      accentColor: '#2dd4bf',
      textColor: '#ffffff',
      mutedTextColor: '#ccfbf1',
      borderColor: '#5eead4',
      qrColor: '#022c22',
      fontFamily: 'jakarta',
      showPhoto: true,
      photoShape: 'circle',
      photoBorder: true,
      textColors: presetTextColors('#5eead4', '#ffffff', '#ccfbf1')
    }
  }

];

/** Mencegah karakter yang bisa menyuntik CSS saat pengguna menulis font sendiri. */
function fontStackOr(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const clean = value
    .replace(/[;{}<>\\]/g, '')
    .replace(/[\r\n]/g, ' ')
    .trim()
    .slice(0, 200);
  return clean || fallback;
}

/** Hanya menerima tanggal ISO YYYY-MM-DD agar input tanggal perangkat aman. */
function isoDateOr(value: unknown): string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

/** Format tanggal kartu tanpa bergantung pada timezone lokal perangkat. */
export function formatCardDate(value: string, format: CardDateFormat = 'DD/MM/YYYY'): string {
  if (!isoDateOr(value)) return value.trim() || '-';
  const [year, month, day] = value.split('-');
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11) return value;
  switch (format) {
    case 'YYYY-MM-DD':
      return value;
    case 'MM/DD/YYYY':
      return `${month}/${day}/${year}`;
    case 'DD MMM YYYY':
      return `${day} ${MONTHS_SHORT[monthIndex]} ${year}`;
    case 'MMMM YYYY':
      return `${MONTHS_LONG[monthIndex]} ${year}`;
    case 'long':
      return `${day} ${MONTHS_LONG[monthIndex]} ${year}`;
    default:
      return `${day}/${month}/${year}`;
  }
}

/** Posisi kode final: auto mengikuti orientasi kartu (lanskap = kanan, potret = bawah). */
export function resolveCodePosition(template: CardTemplate): ResolvedCodePosition {
  if (template.codePosition !== 'auto') return template.codePosition;
  const { widthMm, heightMm } = cardDimensions(template);
  return widthMm >= heightMm ? 'right' : 'bottom';
}

export function isHorizontalCodePosition(position: ResolvedCodePosition): boolean {
  return position === 'left' || position === 'right';
}

/** Memvalidasi daftar warna hentian gradasi; hanya warna hex valid, maksimal 6. */
export function gradientStopsOr(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const stops = value
    .filter((item): item is string => typeof item === 'string' && /^#[0-9a-f]{6}$/i.test(item.trim()))
    .map((item) => item.trim().toLowerCase())
    .slice(0, 6);
  return stops.length >= 2 ? stops : undefined;
}

/** CSS linear-gradient multi-warna dengan posisi hentian merata. */
export function linearGradientCss(angle: number, stops: readonly string[]): string {
  if (stops.length < 2) return stops[0] ?? 'transparent';
  if (stops.length === 2) return `linear-gradient(${angle}deg, ${stops[0]} 0%, ${stops[1]} 100%)`;
  const parts = stops.map((color, index) => `${color} ${Math.round((index / (stops.length - 1)) * 100)}%`);
  return `linear-gradient(${angle}deg, ${parts.join(', ')})`;
}

/** Hentian gradasi efektif: multi-warna bila ada, selain itu pasangan lama. */
export function radialGradientCss(stops: readonly string[]): string {
  if (stops.length < 2) return stops[0] ?? 'transparent';
  const parts = stops.map((color, index) => `${color} ${Math.round((index / (stops.length - 1)) * 100)}%`);
  return `radial-gradient(circle at 30% 28%, ${parts.join(', ')})`;
}

/** Terangkan (positif) atau gelapkan (negatif) warna hex sebesar persen; untuk grafis 3D (fase kubus/bola/piramida). */
export function shadeColor(hex: string, percent: number): string {
  const m = hex.trim().match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return hex;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const p = Math.max(-100, Math.min(100, percent));
  const channel = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16);
    const target = p >= 0 ? 255 : 0;
    return Math.round(v + ((target - v) * Math.abs(p)) / 100);
  };
  const rgb = (n: number) => n.toString(16).padStart(2, '0');
  return `#${rgb(channel(0))}${rgb(channel(2))}${rgb(channel(4))}`;
}

export function frontGradientStops(template: CardTemplate): string[] {
  return template.backgroundGradientStops && template.backgroundGradientStops.length >= 2
    ? template.backgroundGradientStops
    : [template.backgroundColor, template.backgroundGradientTo];
}

export function backGradientStops(template: CardTemplate): string[] {
  return template.backBackgroundGradientStops && template.backBackgroundGradientStops.length >= 2
    ? template.backBackgroundGradientStops
    : [template.backBackgroundColor, template.backBackgroundGradientTo];
}

/** Menggabungkan pengaturan tersimpan dengan bawaan, sekaligus membatasi nilai berbahaya. */
export function normalizeCardTemplate(input: Partial<CardTemplate> | null | undefined): CardTemplate {
  const value = input ?? {};
  const sizes = oneOf(
    value.sizePreset,
    ['id-card', 'card-small', 'card-large', 'card-mini', 'name-tag', 'square', 'a6', 'custom'] as const,
    'id-card'
  );
  const preset = sizes === 'custom' ? null : CARD_SIZE_PRESETS[sizes];
  const pageSize = oneOf(value.pageFormat, Object.keys(PAGE_FORMATS) as PageFormat[], 'A4');
  const globalFont = oneOf(value.fontFamily, Object.keys(CARD_FONTS) as CardFont[], 'sans');
  const globalCustom = fontStackOr(value.customFontStack, DEFAULT_CUSTOM_FONT_STACK);
  const globalAccent = colorOr(value.accentColor, DEFAULT_CARD_TEMPLATE.accentColor);
  const globalText = colorOr(value.textColor, DEFAULT_CARD_TEMPLATE.textColor);
  const globalMuted = colorOr(value.mutedTextColor, DEFAULT_CARD_TEMPLATE.mutedTextColor);
  const textFonts = {} as Record<CardTextElement, CardFont>;
  const textCustomFonts = {} as Record<CardTextElement, string>;
  const textColors = {} as Record<CardTextElement, string>;
  const textStyles = {} as Record<CardTextElement, TextStyle>;
  const baseStyles = DEFAULT_CARD_TEMPLATE.textStyles;

  for (const { key } of CARD_TEXT_ELEMENTS) {
    // Template lama belum punya font per elemen: pakai font global, kecuali payload yang memang monospace.
    textFonts[key] = oneOf(
      value.textFonts?.[key],
      Object.keys(CARD_FONTS) as CardFont[],
      key === 'payload' ? 'mono' : globalFont
    );
    textCustomFonts[key] = fontStackOr(
      value.textCustomFonts?.[key],
      key === 'payload' ? DEFAULT_CUSTOM_FONT_STACK : globalCustom
    );
    const inheritedColor =
      key === 'title' || key === 'className' ? globalAccent : key === 'name' ? globalText : globalMuted;
    textColors[key] = colorOr(value.textColors?.[key], inheritedColor);
    const sv = (value.textStyles as any)?.[key] ?? {};
    const sb = baseStyles[key];
    textStyles[key] = {
      fontSize: numberIn(sv.fontSize, 0, 72, sb.fontSize),
      rotation: numberIn(sv.rotation, -180, 180, sb.rotation),
      align: oneOf(sv.align, ['left','center','right'] as const, sb.align),
      offsetX: numberIn(sv.offsetX, -80, 80, sb.offsetX),
      offsetY: numberIn(sv.offsetY, -80, 80, sb.offsetY),
      bold: boolOr(sv.bold, sb.bold),
      italic: boolOr(sv.italic, sb.italic),
      letterSpacing: numberIn(sv.letterSpacing, 0, 0.5, sb.letterSpacing),
      lineHeight: numberIn(sv.lineHeight, 0.8, 2.5, sb.lineHeight),
      widthMm: numberIn(sv.widthMm, 0, 180, sb.widthMm ?? 0),
      heightMm: numberIn(sv.heightMm, 0, 180, sb.heightMm ?? 0),
      uppercase: boolOr(sv.uppercase, sb.uppercase),
      underline: boolOr(sv.underline, sb.underline),
    };
  }

  // Perbaikan data lama: tinggi area teks yang lebih kecil dari satu baris
  // hurufnya membuat huruf terpotong; naikkan ke minimum satu baris penuh.
  {
    const baseTitle = numberIn(value.titleFontSize, 7, 22, DEFAULT_CARD_TEMPLATE.titleFontSize);
    const baseName = numberIn(value.nameFontSize, 9, 28, DEFAULT_CARD_TEMPLATE.nameFontSize);
    const baseDetail = numberIn(value.detailFontSize, 7, 18, DEFAULT_CARD_TEMPLATE.detailFontSize);
    const baseByElement: Record<CardTextElement, number> = {
      schoolName: baseDetail,
      title: baseTitle,
      name: baseName,
      nis: baseDetail,
      nisn: baseDetail,
      className: baseDetail,
      group: baseDetail,
      codeLabel: Math.max(7, baseDetail - 1),
      payload: Math.max(6, baseDetail - 3),
      footer: Math.max(7, baseDetail - 1),
      extra1: baseDetail,
      extra2: baseDetail,
      extra3: baseDetail
    };
    for (const { key } of CARD_TEXT_ELEMENTS) {
      const st = textStyles[key];
      if (st.heightMm && st.heightMm > 0) {
        const fontPx = st.fontSize > 0 ? st.fontSize : baseByElement[key];
        const minHeightMm = (fontPx * st.lineHeight) / 3.779527559;
        if (st.heightMm < minHeightMm) st.heightMm = Math.round(minHeightMm * 10) / 10;
      }
    }
  }

  const rawCustom = Array.isArray((value as any).customTexts) ? ((value as any).customTexts as any[]) : [];
  const customTexts: CustomTextItem[] = rawCustom.slice(0, 30).map((c, i) => ({
    id: typeof c?.id === 'string' && c.id ? c.id.slice(0, 60) : `ct-${i}-${Date.now()}`,
    text: textOr(c?.text, 'Teks'),
    font: oneOf(c?.font, Object.keys(CARD_FONTS) as CardFont[], 'sans'),
    customFont: fontStackOr(c?.customFont, DEFAULT_CUSTOM_FONT_STACK),
    color: colorOr(c?.color, globalMuted),
    fontSize: numberIn(c?.fontSize, 6, 72, 10),
    rotation: numberIn(c?.rotation, -180, 180, 0),
    align: oneOf(c?.align, ['left','center','right'] as const, 'left'),
    x: numberIn(c?.x, 0, 150, 4),
    y: numberIn(c?.y, 0, 150, 4),
    bold: boolOr(c?.bold, false),
    italic: boolOr(c?.italic, false),
    visible: boolOr(c?.visible, true),
    flipX: boolOr(c?.flipX, false),
    flipY: boolOr(c?.flipY, false),
    strike: boolOr(c?.strike, false),
    vertical: boolOr(c?.vertical, false),
    shadowColor: colorOr(c?.shadowColor, '#000000'),
    shadowBlur: numberIn(c?.shadowBlur, 0, 30, 0),
    shadowOffsetX: numberIn(c?.shadowOffsetX, -20, 20, 2),
    shadowOffsetY: numberIn(c?.shadowOffsetY, -20, 20, 2),
    outlineWidth: numberIn(c?.outlineWidth, 0, 6, 0),
    outlineColor: colorOr(c?.outlineColor, '#000000'),
    blendMode: oneOf(c?.blendMode, BLEND_MODE_VALUES, 'normal'),
    bgColor: typeof c?.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(c.bgColor) ? c.bgColor : undefined,
    widthMm: numberIn(c?.widthMm, 0, 180, 0),
    heightMm: numberIn(c?.heightMm, 0, 180, 0),
    z: numberIn(c?.z, -1000, 1000, 50),
    groupId: typeof c?.groupId === 'string' && c.groupId ? c.groupId.slice(0, 60) : undefined,
  }));
  for (const ct of customTexts) {
    if (ct.heightMm && ct.heightMm > 0) {
      const minHeightMm = (ct.fontSize * 1.2) / 3.779527559;
      if (ct.heightMm < minHeightMm) ct.heightMm = Math.round(minHeightMm * 10) / 10;
    }
  }

  return {
    version: 1,
    sizePreset: sizes,
    widthMm: preset?.widthMm ?? numberIn(value.widthMm, 30, 150, DEFAULT_CARD_TEMPLATE.widthMm),
    heightMm: preset?.heightMm ?? numberIn(value.heightMm, 25, 150, DEFAULT_CARD_TEMPLATE.heightMm),
    orientation: oneOf(value.orientation, ['landscape', 'portrait'] as const, 'landscape'),
    backgroundStyle: oneOf(value.backgroundStyle, ['solid', 'gradient', 'radial', 'image'] as const, 'gradient'),
    backgroundColor: colorOr(value.backgroundColor, DEFAULT_CARD_TEMPLATE.backgroundColor),
    backgroundGradientTo: colorOr(value.backgroundGradientTo, DEFAULT_CARD_TEMPLATE.backgroundGradientTo),
    backgroundGradientAngle: numberIn(value.backgroundGradientAngle, 0, 360, 135),
    backgroundGradientStops: gradientStopsOr(value.backgroundGradientStops),
    backgroundPattern: oneOf(value.backgroundPattern, ['none', 'dots', 'stripes', 'checker', 'grid', 'waves', 'diamonds', 'sparkles', 'rings', 'triangles', 'hexagons', 'crosses', 'chevrons', 'leaves', 'hearts', 'clouds', 'confetti', 'halftone'] as const, 'none'),
    backgroundPatternColor: colorOr(value.backgroundPatternColor, '#ffffff'),
    backgroundPatternOpacity: numberIn(value.backgroundPatternOpacity, 0.03, 1, 0.16),
    backgroundImageDataUrl:
      typeof value.backgroundImageDataUrl === 'string' &&
      value.backgroundImageDataUrl.startsWith('data:image/') &&
      value.backgroundImageDataUrl.length <= MAX_BACKGROUND_DATA_URL
        ? value.backgroundImageDataUrl
        : null,
    backgroundImageOpacity: numberIn(value.backgroundImageOpacity, 0.05, 1, DEFAULT_CARD_TEMPLATE.backgroundImageOpacity),
    backgroundImageFit: oneOf(value.backgroundImageFit, ['cover', 'contain', 'stretch'] as const, 'cover'),
    accentColor: globalAccent,
    textColor: globalText,
    mutedTextColor: globalMuted,
    borderColor: colorOr(value.borderColor, DEFAULT_CARD_TEMPLATE.borderColor),
    borderWidth: numberIn(value.borderWidth, 0, 8, DEFAULT_CARD_TEMPLATE.borderWidth),
    borderRadius: numberIn(value.borderRadius, 0, 30, DEFAULT_CARD_TEMPLATE.borderRadius),
    fontFamily: globalFont,
    customFontStack: globalCustom,
    textFonts,
    textCustomFonts,
    textColors,
    titleFontSize: numberIn(value.titleFontSize, 7, 22, DEFAULT_CARD_TEMPLATE.titleFontSize),
    nameFontSize: numberIn(value.nameFontSize, 9, 28, DEFAULT_CARD_TEMPLATE.nameFontSize),
    detailFontSize: numberIn(value.detailFontSize, 7, 18, DEFAULT_CARD_TEMPLATE.detailFontSize),
    showLogo: boolOr(value.showLogo, DEFAULT_CARD_TEMPLATE.showLogo),
    logoWidthMm: numberIn(value.logoWidthMm, 3, 25, DEFAULT_CARD_TEMPLATE.logoWidthMm),
    logoOffsetXmm: numberIn(value.logoOffsetXmm, -15, 15, 0),
    logoOffsetYmm: numberIn(value.logoOffsetYmm, -15, 15, 0),
    logoRotation: numberIn(value.logoRotation, -180, 180, 0),
    showSchoolName: boolOr(value.showSchoolName, DEFAULT_CARD_TEMPLATE.showSchoolName),
    showTitle: boolOr(value.showTitle, DEFAULT_CARD_TEMPLATE.showTitle),
    showName: boolOr(value.showName, DEFAULT_CARD_TEMPLATE.showName),
    showNis: boolOr(value.showNis, DEFAULT_CARD_TEMPLATE.showNis),
    showNisn: boolOr(value.showNisn, DEFAULT_CARD_TEMPLATE.showNisn),
    showClass: boolOr(value.showClass, DEFAULT_CARD_TEMPLATE.showClass),
    showGroup: boolOr(value.showGroup, DEFAULT_CARD_TEMPLATE.showGroup),
    showQrLabel: boolOr(value.showQrLabel, DEFAULT_CARD_TEMPLATE.showQrLabel),
    showPayload: boolOr(value.showPayload, DEFAULT_CARD_TEMPLATE.showPayload),
    showCode: boolOr(value.showCode, DEFAULT_CARD_TEMPLATE.showCode),
    codePosition: oneOf(value.codePosition, ['auto', 'left', 'right', 'top', 'bottom'] as const, 'auto'),
    startDate: isoDateOr(value.startDate),
    endDate: isoDateOr(value.endDate),
    startTime: typeof value.startTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.startTime) ? value.startTime : '',
    endTime: typeof value.endTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.endTime) ? value.endTime : '',
    dateFormat: oneOf(
      value.dateFormat,
      CARD_DATE_FORMATS.map((option) => option.value),
      DEFAULT_CARD_TEMPLATE.dateFormat
    ),
    schoolNameText: textOr(value.schoolNameText, DEFAULT_CARD_TEMPLATE.schoolNameText),
    titleText: textOr(value.titleText, DEFAULT_CARD_TEMPLATE.titleText),
    footerText: textOr(value.footerText, DEFAULT_CARD_TEMPLATE.footerText),
    qrLabelText: textOr(value.qrLabelText, DEFAULT_CARD_TEMPLATE.qrLabelText),
    extraText1: textOr(value.extraText1, DEFAULT_CARD_TEMPLATE.extraText1),
    extraText2: textOr(value.extraText2, DEFAULT_CARD_TEMPLATE.extraText2),
    extraText3: textOr(value.extraText3, DEFAULT_CARD_TEMPLATE.extraText3),
    showExtra1: boolOr(value.showExtra1, DEFAULT_CARD_TEMPLATE.showExtra1),
    showExtra2: boolOr(value.showExtra2, DEFAULT_CARD_TEMPLATE.showExtra2),
    showExtra3: boolOr(value.showExtra3, DEFAULT_CARD_TEMPLATE.showExtra3),
    qrSize: numberIn(value.qrSize, 16, 300, DEFAULT_CARD_TEMPLATE.qrSize),
    qrBackgroundColor: colorOr(value.qrBackgroundColor, DEFAULT_CARD_TEMPLATE.qrBackgroundColor),
    qrColor: colorOr(value.qrColor, DEFAULT_CARD_TEMPLATE.qrColor),
    qrErrorCorrection: oneOf(value.qrErrorCorrection, ['L', 'M', 'Q', 'H'] as const, 'M'),
    codeType: oneOf(value.codeType, ['qr', 'barcode'] as const, 'qr'),
    barcodeFormat: oneOf(value.barcodeFormat, ['CODE128', 'CODE39', 'EAN13', 'EAN8', 'UPC', 'CODE93', 'CODABAR'] as const, 'CODE128'),
    qrLogoEnabled: boolOr(value.qrLogoEnabled, false),
    codeSizing: oneOf(value.codeSizing, ['auto', 'fixed'] as const, 'auto'),
    pageFormat: pageSize,
    paperType: oneOf(value.paperType, ['hvs', 'art_paper', 'glossy', 'sticker', 'karton', 'lainnya'] as const, 'hvs'),
    pageOrientation: oneOf(value.pageOrientation, ['portrait', 'landscape'] as const, 'portrait'),
    cardsPerPage: numberIn(value.cardsPerPage, 1, 24, DEFAULT_CARD_TEMPLATE.cardsPerPage),
    cardsPerPageAuto:
      typeof value.cardsPerPageAuto === 'boolean'
        ? value.cardsPerPageAuto || value.cardsPerPage === 4
        : true,
    gridColumns: numberIn(value.gridColumns, 0, 12, 0),
    gridRows: numberIn(value.gridRows, 0, 24, 0),
    pageMarginMm: numberIn(value.pageMarginMm, 0, 25, DEFAULT_CARD_TEMPLATE.pageMarginMm),
    pageMarginTopMm: numberIn(value.pageMarginTopMm, 0, 60, numberIn(value.pageMarginMm, 0, 25, DEFAULT_CARD_TEMPLATE.pageMarginMm)),
    pageMarginRightMm: numberIn(value.pageMarginRightMm, 0, 60, numberIn(value.pageMarginMm, 0, 25, DEFAULT_CARD_TEMPLATE.pageMarginMm)),
    pageMarginBottomMm: numberIn(value.pageMarginBottomMm, 0, 60, numberIn(value.pageMarginMm, 0, 25, DEFAULT_CARD_TEMPLATE.pageMarginMm)),
    pageMarginLeftMm: numberIn(value.pageMarginLeftMm, 0, 60, numberIn(value.pageMarginMm, 0, 25, DEFAULT_CARD_TEMPLATE.pageMarginMm)),
    pageHeaderMm: numberIn(value.pageHeaderMm, 0, 100, 0),
    pageFooterMm: numberIn(value.pageFooterMm, 0, 100, 0),
    pageCornerRadiusMm: numberIn(value.pageCornerRadiusMm, 0, 40, 0),
    printScale: numberIn(value.printScale, 50, 200, 100),
    printFontScale: numberIn(value.printFontScale, 50, 150, 100),
    printFontColor: oneOf(value.printFontColor, ['design', 'white', 'black'] as const, 'design'),
    bleedMm: numberIn(value.bleedMm, 0, 10, 0),
    safeAreaMm: numberIn(value.safeAreaMm, 0, 15, 0),
    gapMm: numberIn(value.gapMm, 0, 20, DEFAULT_CARD_TEMPLATE.gapMm),
    cutMarks: boolOr(value.cutMarks, DEFAULT_CARD_TEMPLATE.cutMarks),
    textStyles,
    customTexts,
    showPhoto: boolOr(value.showPhoto, DEFAULT_CARD_TEMPLATE.showPhoto),
    photoShape: oneOf(
      value.photoShape,
      ['rounded', 'circle', 'square', 'arch', 'hexagon', 'diamond'] as const,
      DEFAULT_CARD_TEMPLATE.photoShape
    ),
    photoWidthMm: numberIn(value.photoWidthMm, 8, 60, DEFAULT_CARD_TEMPLATE.photoWidthMm),
    photoOffsetXmm: numberIn(value.photoOffsetXmm, 0, 160, DEFAULT_CARD_TEMPLATE.photoOffsetXmm),
    photoOffsetYmm: numberIn(value.photoOffsetYmm, 0, 160, DEFAULT_CARD_TEMPLATE.photoOffsetYmm),
    photoBorder: boolOr(value.photoBorder, DEFAULT_CARD_TEMPLATE.photoBorder),
    photoRotation: numberIn(value.photoRotation, -180, 180, DEFAULT_CARD_TEMPLATE.photoRotation),
    photoFlipX: boolOr(value.photoFlipX, false),
    photoBlendMode: oneOf(value.photoBlendMode, BLEND_MODE_VALUES, 'normal'),
    photoFlipY: boolOr(value.photoFlipY, false),
    printMode: oneOf(value.printMode, ['front', 'back', 'front-back'] as const, DEFAULT_CARD_TEMPLATE.printMode),
    backBackgroundStyle: oneOf(
      value.backBackgroundStyle,
      ['solid', 'gradient', 'radial', 'image'] as const,
      DEFAULT_CARD_TEMPLATE.backBackgroundStyle
    ),
    backBackgroundColor: colorOr(value.backBackgroundColor, DEFAULT_CARD_TEMPLATE.backBackgroundColor),
    backBackgroundGradientTo: colorOr(value.backBackgroundGradientTo, DEFAULT_CARD_TEMPLATE.backBackgroundGradientTo),
    backBackgroundGradientAngle: numberIn(value.backBackgroundGradientAngle, 0, 360, 135),
    backBackgroundGradientStops: gradientStopsOr(value.backBackgroundGradientStops),
    backBackgroundImageDataUrl:
      typeof value.backBackgroundImageDataUrl === 'string' &&
      value.backBackgroundImageDataUrl.startsWith('data:image/') &&
      value.backBackgroundImageDataUrl.length <= MAX_BACKGROUND_DATA_URL
        ? value.backBackgroundImageDataUrl
        : null,
    backBackgroundImageOpacity: numberIn(
      value.backBackgroundImageOpacity,
      0.05,
      1,
      DEFAULT_CARD_TEMPLATE.backBackgroundImageOpacity
    ),
    backBackgroundImageFit: oneOf(
      value.backBackgroundImageFit,
      ['cover', 'contain', 'stretch'] as const,
      DEFAULT_CARD_TEMPLATE.backBackgroundImageFit
    ),
    backTitleText: textOr(value.backTitleText, DEFAULT_CARD_TEMPLATE.backTitleText),
    backBodyText:
      typeof value.backBodyText === 'string' ? value.backBodyText.slice(0, 600) : DEFAULT_CARD_TEMPLATE.backBodyText,
    showBackLogo: boolOr(value.showBackLogo, DEFAULT_CARD_TEMPLATE.showBackLogo),
    showBackSchoolName: boolOr(value.showBackSchoolName, DEFAULT_CARD_TEMPLATE.showBackSchoolName),
    showBackIdentity: boolOr(value.showBackIdentity, DEFAULT_CARD_TEMPLATE.showBackIdentity),
    showBackCode: boolOr(value.showBackCode, DEFAULT_CARD_TEMPLATE.showBackCode),
    backCodeSizeMm: numberIn(value.backCodeSizeMm, 8, 60, DEFAULT_CARD_TEMPLATE.backCodeSizeMm),
    shapes: (() => {
      const rawShapes = Array.isArray((value as any).shapes) ? ((value as any).shapes as any[]) : [];
      return rawShapes.slice(0, 30).map((shape, i) => ({
        id: typeof shape?.id === 'string' && shape.id ? shape.id.slice(0, 60) : `shape-${i}`,
        type: oneOf(shape?.type, ['rect', 'circle', 'ellipse', 'line', 'arrow', 'triangle', 'diamond', 'heart', 'hexagon', 'octagon', 'polygon', 'star', 'callout', 'blob', 'wave', 'arc', 'ribbon', 'burst', 'cloud', 'leaf', 'flower', 'shield', 'moon', 'lightning', 'crown', 'cube', 'sphere', 'pyramid'] as const, 'rect'),
        sides: numberIn(shape?.sides, 3, 12, 5),
        x: numberIn(shape?.x, 0, 300, 10),
        y: numberIn(shape?.y, 0, 300, 10),
        widthMm: numberIn(shape?.widthMm, 2, 200, 30),
        heightMm: numberIn(shape?.heightMm, 2, 200, 20),
        rotation: numberIn(shape?.rotation, -180, 180, 0),
        fill: colorOr(shape?.fill, '#1e4fd6'),
        stroke: colorOr(shape?.stroke, '#101e46'),
        strokeWidth: numberIn(shape?.strokeWidth, 0, 12, 1),
        opacity: numberIn(shape?.opacity, 0.05, 1, 1),
        visible: boolOr(shape?.visible, true),
        flipX: boolOr(shape?.flipX, false),
        flipY: boolOr(shape?.flipY, false),
        fxShadowBlur: numberIn(shape?.fxShadowBlur, 0, 10, 0),
        blendMode: oneOf(shape?.blendMode, BLEND_MODE_VALUES, 'normal'),
        fxShadowColor: colorOr(shape?.fxShadowColor, '#000000'),
        fxShadowOffsetX: numberIn(shape?.fxShadowOffsetX, -10, 10, 0),
        fxShadowOffsetY: numberIn(shape?.fxShadowOffsetY, -10, 10, 0),
        fxGlowBlur: numberIn(shape?.fxGlowBlur, 0, 15, 0),
        fxGlowColor: colorOr(shape?.fxGlowColor, '#2563eb'),
        z: numberIn(shape?.z, -1000, 1000, 30),
        groupId: typeof shape?.groupId === 'string' && shape.groupId ? shape.groupId.slice(0, 60) : undefined
      }));
    })(),
    photoBrightness: numberIn(value.photoBrightness, 50, 200, DEFAULT_CARD_TEMPLATE.photoBrightness),
    photoContrast: numberIn(value.photoContrast, 50, 200, DEFAULT_CARD_TEMPLATE.photoContrast),
    photoSaturation: numberIn(value.photoSaturation, 0, 200, DEFAULT_CARD_TEMPLATE.photoSaturation),
    photoBlur: numberIn(value.photoBlur, 0, 20, DEFAULT_CARD_TEMPLATE.photoBlur),
    photoGrayscale: numberIn(value.photoGrayscale, 0, 100, DEFAULT_CARD_TEMPLATE.photoGrayscale),
    photoOpacity: numberIn(value.photoOpacity, 0.05, 1, DEFAULT_CARD_TEMPLATE.photoOpacity),
    photoCropX: numberIn(value.photoCropX, 0, 100, DEFAULT_CARD_TEMPLATE.photoCropX),
    photoCropY: numberIn(value.photoCropY, 0, 100, DEFAULT_CARD_TEMPLATE.photoCropY),
    images: (() => {
      const rawImages = Array.isArray((value as any).images) ? ((value as any).images as any[]) : [];
      return rawImages
        .slice(0, 20)
        .map((image, i) => ({
          id: typeof image?.id === 'string' && image.id ? image.id.slice(0, 60) : `img-${i}`,
          dataUrl:
            typeof image?.dataUrl === 'string' &&
            image.dataUrl.startsWith('data:image/') &&
            image.dataUrl.length <= MAX_BACKGROUND_DATA_URL
              ? image.dataUrl
              : '',
          x: numberIn(image?.x, 0, 300, 10),
          y: numberIn(image?.y, 0, 300, 10),
          widthMm: numberIn(image?.widthMm, 2, 200, 40),
          heightMm: numberIn(image?.heightMm, 2, 200, 30),
          brightness: numberIn(image?.brightness, 50, 200, 100),
          contrast: numberIn(image?.contrast, 50, 200, 100),
          saturation: numberIn(image?.saturation, 0, 200, 100),
          grayscale: numberIn(image?.grayscale, 0, 100, 0),
          sepia: numberIn(image?.sepia, 0, 100, 0),
          blur: numberIn(image?.blur, 0, 20, 0),
          invert: numberIn(image?.invert, 0, 100, 0),
          hueRotate: numberIn(image?.hueRotate, -180, 180, 0),
          imageEffect: image?.imageEffect === 'posterize' || image?.imageEffect === 'threshold' ? image.imageEffect : undefined,
          maskDataUrl:
            typeof image?.maskDataUrl === 'string' &&
            image.maskDataUrl.startsWith('data:image/') &&
            image.maskDataUrl.length <= 1500000
              ? image.maskDataUrl
              : undefined,
          maskEnabled: boolOr(image?.maskEnabled, false),
          cropX: numberIn(image?.cropX, 0, 100, 50),
          cropY: numberIn(image?.cropY, 0, 100, 50),
          rotation: numberIn(image?.rotation, -180, 180, 0),
          opacity: numberIn(image?.opacity, 0.05, 1, 1),
          border: boolOr(image?.border, false),
          visible: boolOr(image?.visible, true),
          flipX: boolOr(image?.flipX, false),
          flipY: boolOr(image?.flipY, false),
          fxShadowBlur: numberIn(image?.fxShadowBlur, 0, 10, 0),
          blendMode: oneOf(image?.blendMode, BLEND_MODE_VALUES, 'normal'),
          fxShadowColor: colorOr(image?.fxShadowColor, '#000000'),
          fxShadowOffsetX: numberIn(image?.fxShadowOffsetX, -10, 10, 0),
          fxShadowOffsetY: numberIn(image?.fxShadowOffsetY, -10, 10, 0),
          fxGlowBlur: numberIn(image?.fxGlowBlur, 0, 15, 0),
          fxGlowColor: colorOr(image?.fxGlowColor, '#2563eb'),
          z: numberIn(image?.z, -1000, 1000, 30),
          groupId: typeof image?.groupId === 'string' && image.groupId ? image.groupId.slice(0, 60) : undefined,
          assetId: typeof image?.assetId === 'string' && image.assetId ? image.assetId.slice(0, 60) : undefined
        }))
        .filter((image) => image.dataUrl.length > 0);
    })(),
    strokes: (() => {
      const rawStrokes = Array.isArray((value as any).strokes) ? ((value as any).strokes as any[]) : [];
      return rawStrokes
        .slice(0, 50)
        .map((stroke, i) => ({
          id: typeof stroke?.id === 'string' && stroke.id ? stroke.id.slice(0, 60) : `stroke-${i}`,
          points: (Array.isArray(stroke?.points) ? stroke.points : [])
            .slice(0, 500)
            .map((p: any) => ({
              x: numberIn(p?.x, 0, 300, 0),
              y: numberIn(p?.y, 0, 300, 0)
            }))
            .filter((p: { x: number; y: number }) => Number.isFinite(p.x) && Number.isFinite(p.y)),
          color: colorOr(stroke?.color, '#1e4fd6'),
          widthMm: numberIn(stroke?.widthMm, 0.3, 12, 1.5),
          opacity: numberIn(stroke?.opacity, 0.05, 1, 1),
          visible: boolOr(stroke?.visible, true),
          z: numberIn(stroke?.z, -1000, 1000, 60),
          groupId: typeof stroke?.groupId === 'string' && stroke.groupId ? stroke.groupId.slice(0, 60) : undefined
        }))
        .filter((stroke) => stroke.points.length >= 2);
    })(),
    paths: (() => {
      const rawPaths = Array.isArray((value as any).paths) ? ((value as any).paths as any[]) : [];
      return rawPaths
        .slice(0, 30)
        .map((path, i) => {
          const points = (Array.isArray(path?.points) ? path.points : [])
            .slice(0, 500)
            .map((pt: any) => {
              const px = numberIn(pt?.x, 0, 300, 0);
              const py = numberIn(pt?.y, 0, 300, 0);
              return {
                x: px,
                y: py,
                c1x: numberIn(pt?.c1x, -50, 350, px),
                c1y: numberIn(pt?.c1y, -50, 350, py),
                c2x: numberIn(pt?.c2x, -50, 350, px),
                c2y: numberIn(pt?.c2y, -50, 350, py)
              };
            })
            .filter((pt: { x: number; y: number }) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
          return {
            id: typeof path?.id === 'string' && path.id ? path.id.slice(0, 60) : `path-${i}`,
            points,
            closed: boolOr(path?.closed, false),
            smooth: boolOr(path?.smooth, true),
            bezier: boolOr(path?.bezier, false),
            fill: colorOr(path?.fill, '#1e4fd6'),
            stroke: colorOr(path?.stroke, '#101e46'),
            strokeWidth: numberIn(path?.strokeWidth, 0, 12, 1.5),
            opacity: numberIn(path?.opacity, 0.05, 1, 1),
            visible: boolOr(path?.visible, true),
            z: numberIn(path?.z, -1000, 1000, 60),
            groupId: typeof path?.groupId === 'string' && path.groupId ? path.groupId.slice(0, 60) : undefined,
            fxShadowBlur: numberIn(path?.fxShadowBlur, 0, 10, 0),
            blendMode: oneOf(path?.blendMode, BLEND_MODE_VALUES, 'normal'),
            fxShadowColor: colorOr(path?.fxShadowColor, '#000000'),
            fxShadowOffsetX: numberIn(path?.fxShadowOffsetX, -10, 10, 0),
            fxShadowOffsetY: numberIn(path?.fxShadowOffsetY, -10, 10, 0),
            fxGlowBlur: numberIn(path?.fxGlowBlur, 0, 15, 0),
            fxGlowColor: colorOr(path?.fxGlowColor, '#2563eb')
          };
        })
        .filter((path) => path.points.length >= 2);
    })(),
    linkedAssets: (() => {
      const rawAssets = Array.isArray((value as any).linkedAssets) ? ((value as any).linkedAssets as any[]) : [];
      return rawAssets
        .slice(0, 20)
        .map((asset, i) => ({
          id: typeof asset?.id === 'string' && asset.id ? asset.id.slice(0, 60) : `asset-${i}`,
          label: typeof asset?.label === 'string' && asset.label ? asset.label.slice(0, 60) : 'Aset gambar',
          dataUrl:
            typeof asset?.dataUrl === 'string' &&
            asset.dataUrl.startsWith('data:image/') &&
            asset.dataUrl.length <= MAX_BACKGROUND_DATA_URL
              ? asset.dataUrl
              : ''
        }))
        .filter((asset) => asset.dataUrl.length > 0);
    })(),
    customFontFace: (() => {
      const face = value.customFontFace;
      if (
        face &&
        typeof face.dataUrl === 'string' &&
        face.dataUrl.startsWith('data:') &&
        face.dataUrl.length <= MAX_FONT_DATA_URL &&
        (face.format === 'woff2' || face.format === 'woff' || face.format === 'truetype' || face.format === 'opentype')
      ) {
        return { family: 'KartuCustom' as const, format: face.format, dataUrl: face.dataUrl };
      }
      return null;
    })()
  };
}

/** Urutan tumpuk bawaan objek bebas (dipakai bila z belum diatur pengguna). */
export const FREE_OBJECT_DEFAULT_Z = { shape: 30, image: 30, custom: 50, stroke: 60 } as const;

export function freeObjectZ(z: number | undefined, fallback: number): number {
  return typeof z === 'number' && Number.isFinite(z) ? z : fallback;
}

/** Kelompokkan objek bebas terpilih (minimal 2) di bawah satu groupId baru. */
export function groupTemplateObjects(
  template: CardTemplate,
  ids: readonly string[]
): { patch: Partial<CardTemplate>; groupId: string } | null {
  const has = (prefix: string, id: string) => ids.includes(`${prefix}:${id}`);
  const count =
    (template.customTexts ?? []).filter((i) => has('custom', i.id)).length +
    (template.shapes ?? []).filter((i) => has('shape', i.id)).length +
    (template.images ?? []).filter((i) => has('image', i.id)).length +
    (template.strokes ?? []).filter((i) => has('stroke', i.id)).length +
    (template.paths ?? []).filter((i) => has('path', i.id)).length;
  if (count < 2) return null;
  const groupId = `grp-${Date.now()}`;
  const tag = <T extends { id: string }>(items: T[] | undefined, prefix: string) =>
    (items ?? []).map((item) => (has(prefix, item.id) ? { ...item, groupId } : item));
  return {
    groupId,
    patch: {
      customTexts: tag(template.customTexts, 'custom') as CustomTextItem[],
      shapes: tag(template.shapes, 'shape') as CardShapeItem[],
      images: tag(template.images, 'image') as CardImageItem[],
      strokes: tag(template.strokes, 'stroke') as CardStroke[],
      paths: tag(template.paths, 'path') as CardPathItem[]
    }
  };
}

/** Lepaskan grup dari objek terpilih beserta seluruh anggota grupnya. */
export function ungroupTemplateObjects(template: CardTemplate, ids: readonly string[]): Partial<CardTemplate> {
  const has = (prefix: string, id: string) => ids.includes(`${prefix}:${id}`);
  const groupIds = new Set<string>();
  const collect = <T extends { id: string; groupId?: string }>(items: T[] | undefined, prefix: string) => {
    for (const item of items ?? []) {
      if (has(prefix, item.id) && item.groupId) groupIds.add(item.groupId);
    }
  };
  collect(template.customTexts, 'custom');
  collect(template.shapes, 'shape');
  collect(template.images, 'image');
  collect(template.strokes, 'stroke');
  collect(template.paths, 'path');
  const clear = <T extends { groupId?: string }>(items: T[] | undefined) =>
    (items ?? []).map((item) => (item.groupId && groupIds.has(item.groupId) ? { ...item, groupId: undefined } : item));
  return {
    customTexts: clear(template.customTexts) as CustomTextItem[],
    shapes: clear(template.shapes) as CardShapeItem[],
    images: clear(template.images) as CardImageItem[],
    strokes: clear(template.strokes) as CardStroke[],
    paths: clear(template.paths) as CardPathItem[]
  };
}

export interface CardImageFilterPreset {
  id: string;
  label: string;
  patch: Partial<CardImageItem>;
}

const IMAGE_FILTER_NORMAL: Partial<CardImageItem> = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  invert: 0,
  hueRotate: 0,
  imageEffect: undefined
};

export const CARD_IMAGE_FILTER_PRESETS: CardImageFilterPreset[] = [
  { id: 'normal', label: 'Normal', patch: { ...IMAGE_FILTER_NORMAL } },
  { id: 'grayscale', label: 'Abu-abu', patch: { ...IMAGE_FILTER_NORMAL, grayscale: 100 } },
  { id: 'sepia', label: 'Sepia', patch: { ...IMAGE_FILTER_NORMAL, sepia: 80, brightness: 105 } },
  { id: 'vintage', label: 'Vintage', patch: { ...IMAGE_FILTER_NORMAL, sepia: 45, contrast: 92, brightness: 106, saturation: 88 } },
  { id: 'warm', label: 'Hangat', patch: { ...IMAGE_FILTER_NORMAL, sepia: 22, saturation: 125 } },
  { id: 'cool', label: 'Dingin', patch: { ...IMAGE_FILTER_NORMAL, hueRotate: -12, brightness: 104, saturation: 95 } },
  { id: 'cinematic', label: 'Sinematik', patch: { ...IMAGE_FILTER_NORMAL, contrast: 118, saturation: 85, brightness: 96 } },
  { id: 'bw', label: 'Hitam-putih', patch: { ...IMAGE_FILTER_NORMAL, grayscale: 100, contrast: 125, brightness: 105 } },
  { id: 'posterize', label: 'Posterize', patch: { ...IMAGE_FILTER_NORMAL, imageEffect: 'posterize' } },
  { id: 'threshold', label: 'Threshold', patch: { ...IMAGE_FILTER_NORMAL, imageEffect: 'threshold' } },
  { id: 'invert', label: 'Balik warna', patch: { ...IMAGE_FILTER_NORMAL, invert: 100 } }
];

/** Rangkaian filter CSS objek gambar; 'none' bila semua nilai bawaan. */
export function cardImageFilter(item: CardImageItem): string {
  const parts: string[] = [];
  if (item.imageEffect === 'posterize') parts.push('url(#ep-posterize)');
  else if (item.imageEffect === 'threshold') parts.push('url(#ep-threshold)');
  const brightness = item.brightness ?? 100;
  if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
  const contrast = item.contrast ?? 100;
  if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  const saturation = item.saturation ?? 100;
  if (saturation !== 100) parts.push(`saturate(${saturation}%)`);
  if ((item.grayscale ?? 0) > 0) parts.push(`grayscale(${item.grayscale}%)`);
  if ((item.sepia ?? 0) > 0) parts.push(`sepia(${item.sepia}%)`);
  if ((item.hueRotate ?? 0) !== 0) parts.push(`hue-rotate(${item.hueRotate}deg)`);
  if ((item.blur ?? 0) > 0) parts.push(`blur(${item.blur}px)`);
  if ((item.invert ?? 0) > 0) parts.push(`invert(${item.invert}%)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

/** Titik-titik poligon untuk bentuk vektor pada kotak 100x100 (preserveAspectRatio none). */
export function shapePoints(type: CardShapeType, sides?: number): string {
  const regular = (count: number, rOuter: number, rInner?: number) => {
    const total = rInner ? count * 2 : count;
    const pts: string[] = [];
    for (let i = 0; i < total; i += 1) {
      const r = rInner && i % 2 === 1 ? rInner : rOuter;
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / total;
      pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  switch (type) {
    case 'triangle':
      return '50,3 97,97 3,97';
    case 'diamond':
      return '50,3 97,50 50,97 3,50';
    case 'hexagon':
      return regular(6, 47);
    case 'octagon':
      return regular(8, 47);
    case 'star':
      return regular(Math.max(3, Math.min(12, Math.round(sides ?? 5))), 47, 19);
    case 'burst':
      return regular(12, 47, 30);
    case 'polygon':
    default:
      return regular(Math.max(3, Math.min(12, Math.round(sides ?? 5))), 47);
  }
}

export const HEART_PATH =
  'M50 88 C22 64 4 46 4 29 C4 13 16 4 29 4 C41 4 48 12 50 21 C52 12 59 4 71 4 C84 4 96 13 96 29 C96 46 78 64 50 88 Z';

export const CALLOUT_PATH =
  'M14 6 H86 Q94 6 94 14 V62 Q94 70 86 70 H42 L24 90 L28 70 H14 Q6 70 6 62 V14 Q6 6 14 6 Z';

export const BLOB_PATH =
  'M56 5 C80 9 95 29 93 53 C91 79 69 96 44 94 C19 92 4 71 7 46 C10 21 31 1 56 5 Z';
export const WAVE_PATH = 'M0 58 C16 34 34 34 50 58 C66 82 84 82 100 58 L100 100 L0 100 Z';
export const ARC_PATH = 'M4 96 A46 46 0 0 1 96 96 L74 96 A24 24 0 0 0 26 96 Z';
export const RIBBON_PATH = 'M12 22 H88 V78 H12 L26 50 Z';
export const CLOUD_PATH =
  'M18 82 C8 82 4 70 10 62 C4 50 14 38 26 40 C30 26 48 18 60 26 C72 16 88 26 86 40 C96 44 98 58 90 66 C88 76 78 82 68 80 Z';
export const LEAF_PATH = 'M86 12 C48 16 20 44 14 86 C56 80 82 52 86 12 Z';
export const FLOWER_PATH =
  'M50 50 C66.0 26.0 63.0 10.0 50.0 3.0 C37.0 10.0 34.0 26.0 50 50 Z M50 50 C77.8 57.8 92.1 50.0 94.7 35.5 C84.0 25.3 67.9 27.4 50 50 Z M50 50 C51.2 78.8 63.0 90.0 77.6 88.0 C84.0 74.7 77.1 60.0 50 50 Z M50 50 C22.9 60.0 16.0 74.7 22.4 88.0 C37.0 90.0 48.8 78.8 50 50 Z M50 50 C32.1 27.4 16.0 25.3 5.3 35.5 C7.9 50.0 22.2 57.8 50 50 Z';
export const SHIELD_PATH = 'M50 4 L88 16 V46 C88 70 70 88 50 97 C30 88 12 70 12 46 V16 Z';
export const MOON_PATH = 'M66 6 C38 14 20 30 20 50 C20 72 38 88 66 94 C50 80 42 66 42 50 C42 34 50 20 66 6 Z';
export const LIGHTNING_PATH = 'M56 3 L16 57 H41 L33 97 L85 41 H55 Z';
export const CROWN_PATH = 'M10 74 L18 34 L36 56 L50 26 L64 56 L82 34 L90 74 Z M10 80 H90 V90 H10 Z';

/** Jalur SVG (viewBox 100x100) untuk bentuk-bentuk berbasis path. */
export const SHAPE_PATHS: Partial<Record<CardShapeType, string>> = {
  heart: HEART_PATH,
  callout: CALLOUT_PATH,
  blob: BLOB_PATH,
  wave: WAVE_PATH,
  arc: ARC_PATH,
  ribbon: RIBBON_PATH,
  cloud: CLOUD_PATH,
  leaf: LEAF_PATH,
  flower: FLOWER_PATH,
  shield: SHIELD_PATH,
  moon: MOON_PATH,
  lightning: LIGHTNING_PATH,
  crown: CROWN_PATH
};

/** Gaya efek teks bebas: bayangan, outline, coret, vertikal (latar diatur terpisah di elemen dalam). */
export function customTextEffectsStyle(item: CustomTextItem): Record<string, string> {
  const style: Record<string, string> = {};
  const blur = item.shadowBlur ?? 0;
  if (blur > 0) {
    style.textShadow = `${item.shadowOffsetX ?? 2}px ${item.shadowOffsetY ?? 2}px ${blur}px ${item.shadowColor ?? '#000000'}`;
  }
  const outline = item.outlineWidth ?? 0;
  if (outline > 0) {
    style.WebkitTextStroke = `${outline}px ${item.outlineColor ?? '#000000'}`;
  }
  if (item.strike) style.textDecoration = 'line-through';
  if (item.vertical) style.writingMode = 'vertical-rl';
  if (item.blendMode && item.blendMode !== 'normal') style.mixBlendMode = item.blendMode;
  return style;
}

/** Gaya efek objek (drop-shadow mengikuti bentuk asli) — kosong bila semua efek mati. */
export function objectEffectsStyle(item: ObjectFxFields): { filter?: string; mixBlendMode?: BlendMode } {
  const parts: string[] = [];
  const shadowBlur = item.fxShadowBlur ?? 0;
  if (shadowBlur > 0) {
    parts.push(
      `drop-shadow(${item.fxShadowOffsetX ?? 0}mm ${item.fxShadowOffsetY ?? 0}mm ${shadowBlur}mm ${item.fxShadowColor ?? '#000000'})`
    );
  }
  const glowBlur = item.fxGlowBlur ?? 0;
  if (glowBlur > 0) {
    parts.push(`drop-shadow(0mm 0mm ${glowBlur}mm ${item.fxGlowColor ?? '#2563eb'})`);
  }
  const blend = item.blendMode && item.blendMode !== 'normal' ? { mixBlendMode: item.blendMode } : {};
  return parts.length > 0 ? { filter: parts.join(' '), ...blend } : { ...blend };
}

export interface CardGradientPreset {
  id: string;
  label: string;
  from: string;
  to: string;
  /** Hentian multi-warna (3+); bila ada, dipakai menggantikan pasangan from/to. */
  stops?: string[];
}

export const CARD_GRADIENT_PRESETS: CardGradientPreset[] = [
  { id: 'navy', label: 'Navy sekolah', from: '#16264d', to: '#1e4fd6' },
  { id: 'samudra', label: 'Samudra', from: '#0a1533', to: '#0ea5b7' },
  { id: 'zamrud', label: 'Zamrud', from: '#064e3b', to: '#10b981' },
  { id: 'ungu', label: 'Ungu', from: '#2e1065', to: '#7c3aed' },
  { id: 'senja', label: 'Senja', from: '#7f1d1d', to: '#f97316' },
  { id: 'emas', label: 'Emas', from: '#7c4a12', to: '#f5c542' },
  { id: 'mono', label: 'Mono', from: '#111827', to: '#4b5563' },
  { id: 'terang', label: 'Terang', from: '#f8fafc', to: '#dbeafe' },
  { id: 'pelangi', label: 'Pelangi 4 warna', from: '#1e4fd6', to: '#f59e0b', stops: ['#1e4fd6', '#0ea5b7', '#22c55e', '#f59e0b'] },
  { id: 'sunset', label: 'Sunset 4 warna', from: '#500724', to: '#fbbf24', stops: ['#500724', '#be185d', '#f97316', '#fbbf24'] },
  { id: 'samudra3', label: 'Samudra 3 warna', from: '#082f49', to: '#2dd4bf', stops: ['#082f49', '#0369a1', '#2dd4bf'] },
  { id: 'hutan3', label: 'Hutan 3 warna', from: '#052e16', to: '#84cc16', stops: ['#052e16', '#166534', '#84cc16'] },
  { id: 'ungu3', label: 'Ungu 3 warna', from: '#2e1065', to: '#db2777', stops: ['#2e1065', '#6d28d9', '#db2777'] },
  { id: 'permen', label: 'Permen 4 warna', from: '#06b6d4', to: '#f59e0b', stops: ['#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b'] },
  { id: 'aurora', label: 'Aurora 5 warna', from: '#0b1026', to: '#ec4899', stops: ['#0b1026', '#134e4a', '#0ea5b7', '#7c3aed', '#ec4899'] },
  { id: 'neoncyber', label: 'Neon cyber', from: '#050816', to: '#d946ef', stops: ['#050816', '#1d4ed8', '#06b6d4', '#d946ef'] },
  { id: 'lava', label: 'Lava berapi', from: '#450a0a', to: '#f59e0b', stops: ['#450a0a', '#991b1b', '#ea580c', '#fbbf24'] },
  { id: 'eskristal', label: 'Es kristal', from: '#082f49', to: '#a5f3fc', stops: ['#082f49', '#0284c7', '#38bdf8', '#a5f3fc'] },
  { id: 'mawaremas', label: 'Mawar emas', from: '#4a044e', to: '#fda4af', stops: ['#4a044e', '#a21caf', '#fb7185', '#fbbf24'] },
  { id: 'kopisusu', label: 'Kopi susu', from: '#451a03', to: '#fde68a', stops: ['#451a03', '#92400e', '#d97706', '#fde68a'] },
  { id: 'pelangipastel', label: 'Pelangi pastel', from: '#fda4af', to: '#6ee7b7', stops: ['#fda4af', '#fdba74', '#fde68a', '#86efac', '#6ee7b7'] },
  { id: 'samudadalam', label: 'Samudra dalam', from: '#020617', to: '#2dd4bf', stops: ['#020617', '#0c4a6e', '#0369a1', '#0d9488', '#2dd4bf'] },
  { id: 'nebula', label: 'Nebula ungu', from: '#150329', to: '#c026d3', stops: ['#150329', '#3b0764', '#7e22ce', '#c026d3', '#f0abfc'] },
  { id: 'toskaemas', label: 'Toska emas', from: '#042f2e', to: '#f59e0b', stops: ['#042f2e', '#0f766e', '#14b8a6', '#f59e0b'] }
];

/** Luminans relatif WCAG dari warna hex (#rgb/#rrggbb); warna tak valid dianggap 0. */
export function relativeLuminance(hex: string): number {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim());
  if (!m) return 0;
  let h = m[1];
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  const channel = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/** Rasio kontras WCAG antara dua warna (1 sampai 21). */
export function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

export interface CardBackgroundResolution {
  width: number;
  height: number;
}

/** Peringatan pra-cetak untuk template kartu (tampilan di pengaturan cetak). */
export function cardPrintWarnings(
  template: CardTemplate,
  background?: { front?: CardBackgroundResolution; back?: CardBackgroundResolution }
): string[] {
  const warnings: string[] = [];
  const dims = cardDimensions(template);

  if (template.fontFamily === 'custom' && !template.customFontFace) {
    warnings.push('Font khusus dipilih, tetapi berkas font belum diunggah.');
  }

  let outside = 0;
  for (const s of template.shapes ?? []) {
    if (s.visible && (s.x < 0 || s.y < 0 || s.x + s.widthMm > dims.widthMm + 0.01 || s.y + s.heightMm > dims.heightMm + 0.01)) outside += 1;
  }
  for (const im of template.images ?? []) {
    if (im.visible && (im.x < 0 || im.y < 0 || im.x + im.widthMm > dims.widthMm + 0.01 || im.y + im.heightMm > dims.heightMm + 0.01)) outside += 1;
  }
  for (const ct of template.customTexts ?? []) {
    if (ct.visible && ct.text.trim() && (ct.x > dims.widthMm || ct.y > dims.heightMm)) outside += 1;
  }
  for (const st of template.strokes ?? []) {
    if (st.visible && st.points.some((pt) => pt.x > dims.widthMm + 0.01 || pt.y > dims.heightMm + 0.01)) outside += 1;
  }
  if (template.showPhoto) {
    const photoW = template.photoWidthMm;
    const photoH = (photoW * 4) / 3;
    const left = dims.widthMm - template.photoOffsetXmm - photoW;
    const top = template.photoOffsetYmm;
    if (left < 0 || top < 0 || left + photoW > dims.widthMm + 0.01 || top + photoH > dims.heightMm + 0.01) outside += 1;
  }
  if (outside > 0) {
    warnings.push(`${outside} objek melewati batas kartu (${dims.widthMm}×${dims.heightMm} mm).`);
  }

  const codeSize = effectiveCodeSize(template);
  if (codeSize > 0 && codeSize < 12) {
    warnings.push('QR/barcode berukuran kecil (di bawah 12 mm) — berisiko sulit dipindai.');
  }
  if (template.showCode && contrastRatio(template.qrColor, template.qrBackgroundColor) < 3) {
    warnings.push('Kontras QR terhadap latarnya rendah (di bawah 3:1) — berisiko tidak terbaca pemindai.');
  }
  const marginsNow = printMargins(template);
  if (Math.min(marginsNow.topMm, marginsNow.rightMm, marginsNow.bottomMm, marginsNow.leftMm) < 4) {
    warnings.push('Margin halaman sangat kecil (di bawah 4 mm) — berisiko terpotong printer.');
  }
  const neededWidth = (dims.widthMm / 25.4) * 150;
  if (template.backgroundStyle === 'image' && background?.front && background.front.width < neededWidth * 0.75) {
    warnings.push('Gambar latar depan beresolusi rendah untuk ukuran kartu ini (disarankan minimal 150 DPI).');
  }
  if (template.backBackgroundStyle === 'image' && background?.back && background.back.width < neededWidth * 0.75) {
    warnings.push('Gambar latar belakang beresolusi rendah untuk ukuran kartu ini (disarankan minimal 150 DPI).');
  }
  return warnings;
}

/** Segmen kubik path: bezier memakai gagang per simpul, halus memakai Catmull-Rom. null = garis lurus. */
function pathCubics(item: Pick<CardPathItem, 'points' | 'closed' | 'smooth' | 'bezier'>) {
  const pts = item.points;
  if (pts.length < 2 || (!item.bezier && !item.smooth) || (!item.bezier && pts.length < 3)) return null;
  const get = (i: number) =>
    item.closed ? pts[((i % pts.length) + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))];
  const segs: Array<{ p1: CardPathPoint; c1: { x: number; y: number }; c2: { x: number; y: number }; p2: CardPathPoint }> = [];
  const segCount = item.closed ? pts.length : pts.length - 1;
  for (let i = 0; i < segCount; i += 1) {
    const p1 = get(i);
    const p2 = get(i + 1);
    let c1: { x: number; y: number };
    let c2: { x: number; y: number };
    if (item.bezier) {
      c1 = { x: p1.c2x ?? p1.x, y: p1.c2y ?? p1.y };
      c2 = { x: p2.c1x ?? p2.x, y: p2.c1y ?? p2.y };
    } else {
      const p0 = get(i - 1);
      const p3 = get(i + 2);
      c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
      c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    }
    segs.push({ p1, c1, c2, p2 });
  }
  return segs;
}

/** Bangun atribut `d` SVG dari titik path (bezier/halus menjadi kurva kubik). */
export function buildPathD(item: Pick<CardPathItem, 'points' | 'closed' | 'smooth' | 'bezier'>): string {
  const pts = item.points;
  if (pts.length === 0) return '';
  const f = (n: number) => Math.round(n * 100) / 100;
  const head = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  const cubics = pathCubics(item);
  if (!cubics) {
    return head + pts.slice(1).map((pt) => ` L${f(pt.x)} ${f(pt.y)}`).join('') + (item.closed ? ' Z' : '');
  }
  let d = head;
  for (const seg of cubics) {
    d += ` C${f(seg.c1.x)} ${f(seg.c1.y)}, ${f(seg.c2.x)} ${f(seg.c2.y)}, ${f(seg.p2.x)} ${f(seg.p2.y)}`;
  }
  return d + (item.closed ? ' Z' : '');
}

/** Ratakan path menjadi poligon titik (untuk operasi boolean). */
export function flattenPathPoints(
  item: Pick<CardPathItem, 'points' | 'closed' | 'smooth' | 'bezier'>,
  stepsPerSegment = 14
): Array<{ x: number; y: number }> {
  const pts = item.points;
  if (pts.length === 0) return [];
  const cubics = pathCubics(item);
  if (!cubics) return pts.map((pt) => ({ x: pt.x, y: pt.y }));
  const f = (n: number) => Math.round(n * 100) / 100;
  const out: Array<{ x: number; y: number }> = [{ x: pts[0].x, y: pts[0].y }];
  for (const seg of cubics) {
    for (let s = 1; s <= stepsPerSegment; s += 1) {
      const u = 1 - s / stepsPerSegment;
      const v = s / stepsPerSegment;
      const x = u * u * u * seg.p1.x + 3 * u * u * v * seg.c1.x + 3 * u * v * v * seg.c2.x + v * v * v * seg.p2.x;
      const y = u * u * u * seg.p1.y + 3 * u * u * v * seg.c1.y + 3 * u * v * v * seg.c2.y + v * v * v * seg.p2.y;
      out.push({ x: f(x), y: f(y) });
    }
  }
  if (item.closed && out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) < 0.01) out.pop();
  }
  return out;
}

/** Sederhanakan path: buang titik yang hampir segaris dengan tetangganya. */
export function simplifyPathPoints(points: CardPathItem['points'], tolerance = 1): CardPathItem['points'] {
  if (points.length <= 2) return [...points];
  const kept: CardPathItem['points'] = [points[0]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = kept[kept.length - 1];
    const cur = points[i];
    const next = points[i + 1];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);
    const dist = len === 0 ? Math.hypot(cur.x - prev.x, cur.y - prev.y) : Math.abs((cur.x - prev.x) * dy - (cur.y - prev.y) * dx) / len;
    if (dist > tolerance) kept.push(cur);
  }
  kept.push(points[points.length - 1]);
  return kept;
}

function parseHexTriplet(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim());
  if (!m) return { r: 0, g: 0, b: 0 };
  let h = m[1];
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function shiftHue(hex: string, degrees: number): string {
  const { r, g, b } = parseHexTriplet(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const light = (max + min) / 2;
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === rn) hue = ((gn - bn) / delta) % 6;
    else if (max === gn) hue = (bn - rn) / delta + 2;
    else hue = (rn - gn) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  const sat = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1));
  const h = (((hue + degrees) % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * light - 1)) * sat;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = light - chroma / 2;
  const [rr, gg, bb] =
    h < 60 ? [chroma, x, 0] : h < 120 ? [x, chroma, 0] : h < 180 ? [0, chroma, x] : h < 240 ? [0, x, chroma] : h < 300 ? [x, 0, chroma] : [chroma, 0, x];
  return rgbToHex((rr + m) * 255, (gg + m) * 255, (bb + m) * 255);
}

/** Warna harmoni dari satu warna dasar: komplementer, analog, dan triadik. */
export function harmonyColors(hex: string): { complementary: string; analogous: string[]; triadic: string[] } {
  return {
    complementary: shiftHue(hex, 180),
    analogous: [shiftHue(hex, -30), shiftHue(hex, 30)],
    triadic: [shiftHue(hex, 120), shiftHue(hex, 240)]
  };
}

/** Ekstrak palet warna dominan dari piksel gambar (bucket kuantisasi 32 tingkat). */
export function extractPalette(pixels: ArrayLike<number>, count = 6): string[] {
  const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i + 2 < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const key = `${r >> 5},${g >> 5},${b >> 5}`;
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.n += 1;
    buckets.set(key, bucket);
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const chosen: Array<{ r: number; g: number; b: number }> = [];
  for (const bucket of sorted) {
    if (chosen.length >= count) break;
    const avg = { r: bucket.r / bucket.n, g: bucket.g / bucket.n, b: bucket.b / bucket.n };
    if (chosen.some((c) => Math.hypot(c.r - avg.r, c.g - avg.g, c.b - avg.b) < 40)) continue;
    chosen.push(avg);
  }
  return chosen.map((c) => rgbToHex(c.r, c.g, c.b));
}

/** Filter CSS pas foto dari pengaturan editor (brightness/contrast/dll). */
export function cardPhotoFilter(template: CardTemplate): string {
  return [
    `brightness(${template.photoBrightness / 100})`,
    `contrast(${template.photoContrast / 100})`,
    `saturate(${template.photoSaturation / 100})`,
    template.photoBlur > 0 ? `blur(${template.photoBlur}px)` : '',
    template.photoGrayscale > 0 ? `grayscale(${template.photoGrayscale / 100})` : ''
  ]
    .filter(Boolean)
    .join(' ');
}

/** Stack font global (bawaan) kartu, termasuk stack buatan pengguna. */
export function cardFontStack(template: CardTemplate): string {
  return template.fontFamily === 'custom' ? template.customFontStack : CARD_FONTS[template.fontFamily].stack;
}

/** Stack font untuk satu elemen teks. Bisa berbeda dari font global. */
export function cardTextFontStack(template: CardTemplate, element: CardTextElement): string {
  const family = template.textFonts[element] ?? template.fontFamily;
  const custom = template.textCustomFonts[element] ?? template.customFontStack;
  return family === 'custom' ? custom : CARD_FONTS[family].stack;
}

/** Warna teks untuk satu elemen. Bisa berbeda dari warna global kartu. */
export function cardTextColor(template: CardTemplate, element: CardTextElement): string {
  return template.textColors[element] ?? template.textColor;
}

/** Gaya posisi/rotasi/ukuran per elemen teks. */
export function cardTextStyle(template: CardTemplate, element: CardTextElement): TextStyle {
  return template.textStyles?.[element] ?? { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false, letterSpacing: 0, lineHeight: 1.2, uppercase: false, underline: false };
}

export function customTextFontStack(item: CustomTextItem): string {
  return item.font === 'custom' ? item.customFont : CARD_FONTS[item.font].stack;
}

/** Ukuran akhir kartu dalam milimeter, setelah preset dan orientasi diterapkan. */
export function cardDimensions(template: CardTemplate): { widthMm: number; heightMm: number } {
  const short = Math.min(template.widthMm, template.heightMm);
  const long = Math.max(template.widthMm, template.heightMm);
  return template.orientation === 'portrait' ? { widthMm: short, heightMm: long } : { widthMm: long, heightMm: short };
}

/**
 * Faktor skala font relatif terhadap luas kartu referensi 85,6 × 54 mm.
 * Ukuran font tersimpan dalam px pada referensi itu; pada kartu lebih besar
 * font ikut membesar proporsional, pada kartu lebih kecil ikut mengecil,
 * sehingga tampilan tetap konsisten saat ukuran kartu diganti.
 */
export function cardFontScale(template: CardTemplate): number {
  const { widthMm, heightMm } = cardDimensions(template);
  const ratio = Math.sqrt((widthMm * heightMm) / (85.6 * 54));
  return Math.min(2.5, Math.max(0.5, ratio));
}

export type CardQuarterTurns = 1 | 2 | 3;

/** Putar sudut ke rentang yang sama dengan editor visual (-180 hingga 180 derajat). */
function normalizeCardAngle(degrees: number): number {
  return ((degrees + 180) % 360 + 360) % 360 - 180;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Memutar seluruh kartu seperempat putaran searah jarum jam (1 = 90 derajat, 2 = 180, 3 = 270).
 * Semua koordinat objek ikut ditransformasi mengelilingi pusat kartu: titik pusat untuk
 * shape/gambar/foto (rotasi CSS mengelilingi pusat), titik asal kiri-atas untuk teks bebas,
 * titik-titik goresan, dan vektor offset teks bawaan. Putaran 90/270 menukar lebar/tinggi
 * efektif dan menjadikan ukuran custom agar tidak ditimpa preset saat normalisasi; sisi
 * belakang ikut berputar lewat dimensi yang sama karena layoutnya tetap.
 */
export function rotateCardTemplate(template: CardTemplate, quarterTurns: CardQuarterTurns): CardTemplate {
  const { widthMm: W, heightMm: H } = cardDimensions(template);
  const swap = quarterTurns % 2 === 1;
  const newW = swap ? H : W;
  const newH = swap ? W : H;
  const add = quarterTurns * 90;

  const rotatePoint = (x: number, y: number) => {
    if (quarterTurns === 1) return { x: H - y, y: x };
    if (quarterTurns === 2) return { x: W - x, y: H - y };
    return { x: y, y: W - x };
  };
  const rotateBox = (x: number, y: number, w: number, h: number) => {
    const c = rotatePoint(x + w / 2, y + h / 2);
    return { x: round2(c.x - w / 2), y: round2(c.y - h / 2) };
  };
  const rotateVector = (dx: number, dy: number) => {
    if (quarterTurns === 1) return { x: -dy, y: dx };
    if (quarterTurns === 2) return { x: -dx, y: -dy };
    return { x: dy, y: -dx };
  };

  const logoVector = rotateVector(template.logoOffsetXmm, template.logoOffsetYmm);
  const photoW = template.photoWidthMm;
  const photoH = (photoW * 4) / 3;
  const photoCenter = rotatePoint(W - template.photoOffsetXmm - photoW / 2, template.photoOffsetYmm + photoH / 2);
  const photoOffsetYmm = Math.max(0, round2(photoCenter.y - photoH / 2));
  const photoOffsetXmm = Math.max(0, round2(newW - (photoCenter.x + photoW / 2)));

  const textStyles = Object.fromEntries(
    Object.entries(template.textStyles ?? {}).map(([key, style]) => {
      const v = rotateVector(style.offsetX, style.offsetY);
      return [
        key,
        {
          ...style,
          offsetX: round2(v.x),
          offsetY: round2(v.y),
          rotation: normalizeCardAngle(style.rotation + add)
        }
      ];
    })
  ) as CardTemplate['textStyles'];

  return {
    ...template,
    ...(swap && W !== H
      ? {
          sizePreset: 'custom' as const,
          widthMm: round2(newW),
          heightMm: round2(newH),
          orientation: (newW >= newH ? 'landscape' : 'portrait') as CardOrientation
        }
      : {}),
    textStyles,
    customTexts: (template.customTexts ?? []).map((ct) => {
      const pt = rotatePoint(ct.x, ct.y);
      return { ...ct, x: round2(pt.x), y: round2(pt.y), rotation: normalizeCardAngle(ct.rotation + add) };
    }),
    shapes: (template.shapes ?? []).map((shape) => {
      const b = rotateBox(shape.x, shape.y, shape.widthMm, shape.heightMm);
      return { ...shape, x: b.x, y: b.y, rotation: normalizeCardAngle(shape.rotation + add) };
    }),
    images: (template.images ?? []).map((image) => {
      const b = rotateBox(image.x, image.y, image.widthMm, image.heightMm);
      return { ...image, x: b.x, y: b.y, rotation: normalizeCardAngle(image.rotation + add) };
    }),
    strokes: (template.strokes ?? []).map((stroke) => ({
      ...stroke,
      points: stroke.points.map((pt) => {
        const r = rotatePoint(pt.x, pt.y);
        return { x: round2(r.x), y: round2(r.y) };
      })
    })),
    photoOffsetXmm,
    photoOffsetYmm,
    photoRotation: normalizeCardAngle(template.photoRotation + add),
    logoOffsetXmm: round2(logoVector.x),
    logoOffsetYmm: round2(logoVector.y),
    logoRotation: normalizeCardAngle(template.logoRotation + add)
  };
}

export interface TemplateObjectClipboard {
  customTexts: CustomTextItem[];
  shapes: CardShapeItem[];
  images: CardImageItem[];
  strokes: CardStroke[];
  paths: CardPathItem[];
}

/** Salin objek terpilih (teks bebas, bentuk, gambar, goresan) untuk clipboard editor. */
export function collectTemplateObjects(template: CardTemplate, ids: readonly string[]): TemplateObjectClipboard {
  const has = (prefix: string, id: string) => ids.includes(`${prefix}:${id}`);
  const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
  return {
    customTexts: clone((template.customTexts ?? []).filter((item) => has('custom', item.id))),
    shapes: clone((template.shapes ?? []).filter((item) => has('shape', item.id))),
    images: clone((template.images ?? []).filter((item) => has('image', item.id))),
    strokes: clone((template.strokes ?? []).filter((item) => has('stroke', item.id))),
    paths: clone((template.paths ?? []).filter((item) => has('path', item.id)))
  };
}

/** Hapus objek terpilih dari keempat koleksi objek bebas. */
export function removeTemplateObjects(template: CardTemplate, ids: readonly string[]): Partial<CardTemplate> {
  const has = (prefix: string, id: string) => ids.includes(`${prefix}:${id}`);
  return {
    customTexts: (template.customTexts ?? []).filter((item) => !has('custom', item.id)),
    shapes: (template.shapes ?? []).filter((item) => !has('shape', item.id)),
    images: (template.images ?? []).filter((item) => !has('image', item.id)),
    strokes: (template.strokes ?? []).filter((item) => !has('stroke', item.id)),
    paths: (template.paths ?? []).filter((item) => !has('path', item.id))
  };
}

/** Tempel hasil salinan sebagai objek baru bergeser 4 mm; mengembalikan patch dan id objek baru. */
export function pasteTemplateObjects(
  template: CardTemplate,
  clipboard: TemplateObjectClipboard
): { patch: Partial<CardTemplate>; ids: string[] } {
  const stamp = Date.now();
  const add = (v: number) => Math.min(300, Math.round((v + 4) * 100) / 100);
  const customTexts = clipboard.customTexts.map((item, index) => ({
    ...item,
    groupId: undefined,
    id: `ct-${stamp}-${index}`,
    x: add(item.x),
    y: add(item.y)
  }));
  const shapes = clipboard.shapes.map((item, index) => ({
    ...item,
    groupId: undefined,
    id: `shape-${stamp}-${index}`,
    x: add(item.x),
    y: add(item.y)
  }));
  const images = clipboard.images.map((item, index) => ({
    ...item,
    groupId: undefined,
    id: `img-${stamp}-${index}`,
    x: add(item.x),
    y: add(item.y)
  }));
  const paths = clipboard.paths.map((item, index) => ({
    ...item,
    groupId: undefined,
    id: `path-${stamp}-${index}`,
    points: item.points.map((pt) => ({ x: add(pt.x), y: add(pt.y) }))
  }));
  const strokes = clipboard.strokes.map((item, index) => ({
    ...item,
    groupId: undefined,
    id: `stroke-${stamp}-${index}`,
    points: item.points.map((pt) => ({ x: add(pt.x), y: add(pt.y) }))
  }));
  return {
    patch: {
      customTexts: [...(template.customTexts ?? []), ...customTexts],
      shapes: [...(template.shapes ?? []), ...shapes],
      images: [...(template.images ?? []), ...images],
      strokes: [...(template.strokes ?? []), ...strokes],
      paths: [...(template.paths ?? []), ...paths]
    },
    ids: [
      ...customTexts.map((item) => `custom:${item.id}`),
      ...shapes.map((item) => `shape:${item.id}`),
      ...images.map((item) => `image:${item.id}`),
      ...strokes.map((item) => `stroke:${item.id}`),
      ...paths.map((item) => `path:${item.id}`)
    ]
  };
}

/** Margin halaman terurai per sisi; sisi yang kosong mewarisi margin seragam lama. */
export interface PrintMargins {
  topMm: number;
  rightMm: number;
  bottomMm: number;
  leftMm: number;
  headerMm: number;
  footerMm: number;
  cornerRadiusMm: number;
}

export function printMargins(template: CardTemplate): PrintMargins {
  const base = template.pageMarginMm;
  return {
    topMm: template.pageMarginTopMm ?? base,
    rightMm: template.pageMarginRightMm ?? base,
    bottomMm: template.pageMarginBottomMm ?? base,
    leftMm: template.pageMarginLeftMm ?? base,
    headerMm: template.pageHeaderMm ?? 0,
    footerMm: template.pageFooterMm ?? 0,
    cornerRadiusMm: template.pageCornerRadiusMm ?? 0
  };
}

/** Luas halaman yang benar-benar dipakai grid kartu setelah margin, header, dan footer. */
export function printUsableSize(template: CardTemplate): { widthMm: number; heightMm: number } {
  const page = pageDimensions(template);
  const margins = printMargins(template);
  return {
    widthMm: Math.max(10, page.widthMm - margins.leftMm - margins.rightMm),
    heightMm: Math.max(10, page.heightMm - margins.topMm - margins.bottomMm - margins.headerMm - margins.footerMm)
  };
}

/** Skala cetak efektif (rasio): 100% = 1. */
/**
 * Faktor piksel pratinjau cetak: kartu digambar pada lebar mm asli (96dpi),
 * sedangkan slot pratinjau mengikuti lebar container dalam piksel. Transform
 * kartu dikali faktor ini agar tampil persis selebar slotnya pada container
 * sebesar apa pun — zoom kanvas tidak ikut ke sini.
 */
export function previewPixelScale(containerWidthPx: number, pageWidthMm: number): number {
  if (!Number.isFinite(containerWidthPx) || containerWidthPx <= 0 || pageWidthMm <= 0) return 1;
  return containerWidthPx / (pageWidthMm * MM_TO_PX);
}

export function printFontScaleOf(template: CardTemplate): number {
  const percent = Math.min(150, Math.max(50, template.printFontScale ?? 100));
  return percent / 100;
}

/**
 * Template turunan khusus cetak: skala font dan/atau warna font ditimpa
 * sesuai pengaturan dialog cetak. Dipakai pratinjau dialog, lembar cetak,
 * dan PDF agar ketiganya selalu sama; template editor tidak diubah.
 */
export function withPrintFontSettings(template: CardTemplate): CardTemplate {
  const scale = printFontScaleOf(template);
  const colorMode = template.printFontColor ?? 'design';
  if (scale === 1 && colorMode === 'design') return template;
  const color = colorMode === 'white' ? '#ffffff' : colorMode === 'black' ? '#000000' : null;
  const scaled = (n: number) => Math.round(n * scale * 10) / 10;
  return {
    ...template,
    titleFontSize: scaled(template.titleFontSize),
    nameFontSize: scaled(template.nameFontSize),
    detailFontSize: scaled(template.detailFontSize),
    textColor: color ?? template.textColor,
    mutedTextColor: color ?? template.mutedTextColor,
    textColors: color
      ? (Object.fromEntries(Object.keys(template.textColors ?? {}).map((key) => [key, color])) as CardTemplate['textColors'])
      : template.textColors,
    textStyles: Object.fromEntries(
      Object.entries(template.textStyles ?? {}).map(([key, style]) => [
        key,
        { ...style, fontSize: style.fontSize > 0 ? scaled(style.fontSize) : style.fontSize }
      ])
    ) as CardTemplate['textStyles'],
    customTexts: (template.customTexts ?? []).map((item) => ({
      ...item,
      fontSize: scaled(item.fontSize),
      color: color ?? item.color
    }))
  };
}

export function printScaleOf(template: CardTemplate): number {
  const percent = Math.min(200, Math.max(50, template.printScale ?? 100));
  return percent / 100;
}

/** Ukuran kartu setelah skala cetak pengguna diterapkan (sebelum penyesuaian muat halaman). */
export function scaledCardDimensions(template: CardTemplate): { widthMm: number; heightMm: number } {
  const card = cardDimensions(template);
  const scale = printScaleOf(template);
  return { widthMm: card.widthMm * scale, heightMm: card.heightMm * scale };
}

/** Ukuran kertas cetak dalam milimeter, setelah orientasi halaman diterapkan. */
export function pageDimensions(template: CardTemplate): { widthMm: number; heightMm: number } {
  const base = PAGE_FORMATS[template.pageFormat];
  return template.pageOrientation === 'landscape'
    ? { widthMm: base.heightMm, heightMm: base.widthMm }
    : { widthMm: base.widthMm, heightMm: base.heightMm };
}

/** Ruang aman untuk kode (QR/barcode) di dalam kartu, dalam piksel. */
export interface CodeBox {
  maxWidth: number;
  maxHeight: number;
  preferredSize: number;
}

export const MM_TO_PX = 3.779527559;

/**
 * Menghitung ruang tersisa untuk kode setelah header, judul, data siswa, label, dan footer.
 * Dipakai supaya QR/barcode otomatis mengecil pada kartu kecil tanpa menimpa teks.
 */
export function calculateCodeBox(template: CardTemplate): CodeBox {
  const { widthMm, heightMm } = cardDimensions(template);
  const padXMm = Math.min(4, widthMm / 20);
  const padYMm = Math.min(4, heightMm / 12);
  const innerWidth = Math.max(40, (widthMm - 2 * padXMm) * MM_TO_PX - 12);
  const innerHeight = Math.max(30, (heightMm - 2 * padYMm) * MM_TO_PX - 12);
  const gapPx = 3 * MM_TO_PX;
  const horizontal = !template.showCode || isHorizontalCodePosition(resolveCodePosition(template));

  const fontScale = cardFontScale(template);
  let reservedHeight = gapPx;
  if (template.showLogo || template.showSchoolName) {
    reservedHeight += Math.max(6, template.showLogo ? template.logoWidthMm : 0) * MM_TO_PX;
  }
  if (template.showTitle) reservedHeight += template.titleFontSize * fontScale * 1.25;
  if (template.showPayload) reservedHeight += Math.max(6 * fontScale, (template.detailFontSize - 3) * fontScale) * 2.5;
  if (template.footerText.trim()) reservedHeight += Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale) * 1.25;
  if (template.showQrLabel) reservedHeight += Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale) * 1.25;
  const extraCount = [template.showExtra1, template.showExtra2, template.showExtra3].filter(Boolean).length;
  reservedHeight += extraCount * Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale) * 1.25;

  const hasText = template.showName || template.showNis || template.showNisn || template.showClass || template.showGroup;
  const textWidth = horizontal && hasText ? Math.min(innerWidth * 0.42, 110) + gapPx : 0;
  const heightLimit = horizontal ? innerHeight - reservedHeight : Math.min(innerHeight - reservedHeight, innerHeight * 0.55);

  return {
    maxWidth: Math.max(40, Math.floor(innerWidth - textWidth - 6)),
    maxHeight: Math.max(30, Math.floor(heightLimit)),
    preferredSize: template.qrSize
  };
}

/** Alokasi ruang teks di dalam kartu, dalam piksel, setelah area kode dihitung. */
export interface CardTextSpace {
  innerWidth: number;
  innerHeight: number;
  textWidth: number;
  headerHeight: number;
  titleHeight: number;
  middleHeight: number;
  payloadHeight: number;
  footerHeight: number;
  extraHeight: number;
  gapPx: number;
}

/**
 * Membagi tinggi kartu untuk tiap blok teks. Blok diberi tinggi maksimum, lalu teks
 * akan menyusut/membungkus di dalamnya sehingga tidak ada huruf yang terpotong.
 */
export function calculateTextSpace(template: CardTemplate, codeWidthPx = 0, codeHeightPx = 0): CardTextSpace {
  const { widthMm, heightMm } = cardDimensions(template);
  const padXMm = Math.min(4, widthMm / 20);
  const padYMm = Math.min(4, heightMm / 12);
  const gapPx = 0.6 * MM_TO_PX;
  const innerWidth = Math.max(40, (widthMm - 2 * padXMm) * MM_TO_PX - 4);
  const innerHeight = Math.max(30, (heightMm - 2 * padYMm) * MM_TO_PX - 4);
  const horizontal = !template.showCode || isHorizontalCodePosition(resolveCodePosition(template));
  const codeReserve = !horizontal && template.showCode ? Math.max(0, codeHeightPx) : 0;
  const hasHeader = template.showLogo || template.showSchoolName;
  const hasFooter = template.footerText.trim().length > 0;
  const extras = [template.showExtra1, template.showExtra2, template.showExtra3].filter(Boolean);
  const blocks = [
    hasHeader,
    template.showTitle,
    true,
    template.showPayload,
    hasFooter,
    ...extras
  ].filter(Boolean).length;
  const totalGap = gapPx * Math.max(0, blocks - 1);

  // Saat kode di atas/bawah, tingginya dipotong dari area tengah. Saat di samping,
  // area tengah tetap perlu ruang minimum agar kode dan label tidak keluar kartu.
  const minMiddleHeight = horizontal ? 30 + (template.showCode && template.showQrLabel ? 10 : 0) : 18;
  const shareable = Math.max(0, innerHeight - totalGap - codeReserve - minMiddleHeight);
  const titleLengthFactor = Math.min(3, 1 + template.titleText.length / 60);
  const footerLengthFactor = Math.min(3, 1 + template.footerText.length / 60);
  const schoolLengthFactor = Math.min(2.5, 1 + template.schoolNameText.length / 80);

  const fontScale = cardFontScale(template);
  let headerHeight = hasHeader
    ? Math.min(6 * MM_TO_PX * schoolLengthFactor, shareable * 0.2)
    : 0;
  let titleHeight = template.showTitle
    ? Math.min(template.titleFontSize * fontScale * 1.4 * titleLengthFactor, shareable * 0.34)
    : 0;
  let payloadHeight = template.showPayload
    ? Math.min(Math.max(6 * fontScale, (template.detailFontSize - 3) * fontScale) * 2.6, shareable * 0.2)
    : 0;
  let footerHeight = hasFooter
    ? Math.min(Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale) * 2.4 * footerLengthFactor, shareable * 0.34)
    : 0;
  let extraHeight = extras.length
    ? Math.min(Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale) * 1.4 * extras.length, shareable * 0.25)
    : 0;

  const totalTopBottom = headerHeight + titleHeight + payloadHeight + footerHeight + extraHeight;
  if (totalTopBottom > shareable) {
    const scale = shareable / totalTopBottom;
    headerHeight *= scale;
    titleHeight *= scale;
    payloadHeight *= scale;
    footerHeight *= scale;
    extraHeight *= scale;
  }

  const middleHeight = Math.max(
    minMiddleHeight,
    innerHeight - totalGap - codeReserve - headerHeight - titleHeight - payloadHeight - footerHeight - extraHeight
  );
  const textWidth =
    horizontal && template.showCode ? Math.max(36, innerWidth - Math.max(0, codeWidthPx) - gapPx) : innerWidth;

  return {
    innerWidth,
    innerHeight,
    textWidth,
    headerHeight,
    titleHeight,
    middleHeight,
    payloadHeight,
    footerHeight,
    extraHeight,
    gapPx
  };
}

/** Perhitungan akhir ukuran kode berdasarkan posisi, ruang kartu, dan elemen teks. */
export interface CodeLayout {
  position: ResolvedCodePosition;
  horizontal: boolean;
  innerWidth: number;
  paddingPx: number;
  labelHeight: number;
  /** Batas ukuran kode yang masih muat di kartu tanpa menimpa teks. */
  maxSize: number;
  /** Ukuran otomatis yang seimbang dengan elemen kartu lainnya. */
  autoSize: number;
}

/**
 * Menghasilkan batas ukuran kode yang benar-benar muat, plus ukuran otomatis yang
 * seimbang (kode tidak mendominasi kartu potret). Dipakai oleh pratinjau dan UI
 * supaya mode manual dan mode otomatis memakai perhitungan yang sama.
 */
export function calculateCodeLayout(template: CardTemplate): CodeLayout {
  const position = template.showCode ? resolveCodePosition(template) : 'right';
  const horizontal = isHorizontalCodePosition(position);
  const draft = calculateTextSpace(template, 0, 0);
  const paddingPx = 1.2 * MM_TO_PX * 2;
  const labelFontScale = cardFontScale(template);
  const labelHeight = template.showCode && template.showQrLabel
    ? Math.max(8 * labelFontScale, Math.min(Math.max(7 * labelFontScale, (template.detailFontSize - 1) * labelFontScale) * 1.35, draft.middleHeight * 0.18))
    : 0;
  // Kode selalu berada di dalam area tengah. Sisakan ruang untuk teks di sampingnya
  // (lanskap) atau di bawah/atasnya (potret).
  const minTextHeight = horizontal ? 2 : 18;
  const minTextWidth = horizontal ? 40 : 0;
  const maxByHeight = draft.middleHeight - labelHeight - paddingPx - minTextHeight;
  const maxByWidth = draft.innerWidth - paddingPx - minTextWidth - (horizontal ? draft.gapPx : 0);
  const maxSize = Math.max(16, Math.floor(Math.min(maxByHeight, maxByWidth)));
  // Otomatis tidak boleh memakan seluruh kartu: batasi juga dari lebar area tengah.
  const autoSize = Math.max(
    16,
    Math.floor(Math.min(maxSize, draft.innerWidth * (horizontal ? 0.55 : 0.4), draft.middleHeight - labelHeight - paddingPx))
  );

  return { position, horizontal, innerWidth: draft.innerWidth, paddingPx, labelHeight, maxSize, autoSize };
}

/** Ukuran kode (px) yang benar-benar dipakai setelah batas kartu diterapkan. */
export function effectiveCodeSize(template: CardTemplate): number {
  if (!template.showCode) return 0;
  const layout = calculateCodeLayout(template);
  return template.codeSizing === 'fixed'
    ? Math.max(16, Math.min(template.qrSize, layout.maxSize))
    : layout.autoSize;
}

/** Jumlah kolom dan baris untuk jumlah kartu per halaman yang dipilih. */
export function gridForCount(count: number): { columns: number; rows: number } {
  const columns =
    count >= 12 ? 3 : count >= 9 ? 3 : count >= 6 ? 2 : count >= 4 ? 2 : count >= 2 ? 1 : 1;
  return { columns, rows: Math.max(1, Math.ceil(count / columns)) };
}

/**
 * Grid efektif: mode tetap memakai jumlah pilihan, mode otomatis menghitung
 * sebanyak mungkin kartu yang muat pada kertas sesuai margin dan jarak.
 */
export function effectiveGrid(template: CardTemplate): { columns: number; rows: number; count: number } {
  if (!template.cardsPerPageAuto) {
    const cols = template.gridColumns ?? 0;
    const rows = template.gridRows ?? 0;
    if (cols > 0 && rows > 0) return { columns: cols, rows, count: cols * rows };
    const grid = gridForCount(template.cardsPerPage);
    return { columns: grid.columns, rows: grid.rows, count: template.cardsPerPage };
  }
  const card = scaledCardDimensions(template);
  const usable = printUsableSize(template);
  const usableWidth = usable.widthMm;
  const usableHeight = usable.heightMm;
  const columns = Math.max(1, Math.floor((usableWidth + template.gapMm) / (card.widthMm + template.gapMm)));
  const rows = Math.max(1, Math.floor((usableHeight + template.gapMm) / (card.heightMm + template.gapMm)));
  return { columns, rows, count: columns * rows };
}

export function chunkCards<T>(items: readonly T[], size: number): T[][] {
  const perPage = Math.max(1, Math.floor(size));
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages;
}

/** Variabel yang bisa dipakai di teks kartu, misalnya "{school}" atau "{class}". */
export function cardTextVariables(input: {
  schoolName: string;
  student: Student;
  classNameLabel?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  dateFormat?: CardDateFormat;
  groupName?: string;
  groupDescription?: string;
  groupMemberCount?: number;
}): Record<string, string> {
  const format = input.dateFormat ?? 'DD/MM/YYYY';
  const startDate = formatCardDate(input.startDate ?? '', format);
  const endDate = formatCardDate(input.endDate ?? '', format);
  const withClock = (dateText: string, clock?: string) =>
    [dateText === '-' ? '' : dateText, (clock ?? '').trim()].filter(Boolean).join(' ') || '-';
  return {
    school: input.schoolName,
    schoolName: input.schoolName,
    name: input.student.full_name,
    nis: input.student.nis ?? '-',
    nisn: input.student.nisn ?? '-',
    class: input.classNameLabel ?? '-',
    date: input.date ?? todayInJakarta(),
    startDate,
    start: startDate,
    endDate,
    end: endDate,
    startDateTime: withClock(startDate, input.startTime),
    endDateTime: withClock(endDate, input.endTime),
    group: input.groupName?.trim() ? input.groupName : '-',
    groupName: input.groupName?.trim() ? input.groupName : '-',
    groupDescription: input.groupDescription?.trim() ? input.groupDescription : '-',
    groupDesc: input.groupDescription?.trim() ? input.groupDescription : '-',
    groupCount: String(input.groupMemberCount ?? 0)
  };
}

export function renderCardText(text: string, variables: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => variables[key] ?? match);
}

export function loadCardTemplate(): CardTemplate {
  if (typeof window === 'undefined') return DEFAULT_CARD_TEMPLATE;
  try {
    const raw = readText(CARD_TEMPLATE_STORAGE_KEY);
    if (!raw) return DEFAULT_CARD_TEMPLATE;
    return normalizeCardTemplate(JSON.parse(raw) as Partial<CardTemplate>);
  } catch {
    return DEFAULT_CARD_TEMPLATE;
  }
}

export function saveCardTemplate(template: Partial<CardTemplate> | null | undefined): CardTemplate {
  const normalized = normalizeCardTemplate(template);
  if (typeof window !== 'undefined') {
    writeText(CARD_TEMPLATE_STORAGE_KEY, JSON.stringify(normalized));
  }
  return normalized;
}
