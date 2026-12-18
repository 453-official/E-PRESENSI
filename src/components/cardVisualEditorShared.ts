import type { ReactNode } from 'react';
import type { CardPrintItem } from './StudentCard';
import type { CardShapeType, CardTemplate, CardTextElement } from '../lib/cardTemplate';

export const BASE = 3.7795; // px per mm pada 96dpi

export const COLOR_VISION_MATRICES: Record<'protan' | 'deutan' | 'tritan', string> = {
  protan: '0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 0 1 0',
  deutan: '0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 0 1 0',
  tritan: '0.95 0.05 0 0 0 0 0.433 0.567 0 0 0.475 0.525 0 0 0 0 0 1 0'
};

export type ObjKind = 'code' | 'photo' | 'logo' | 'text' | 'custom' | 'shape' | 'image' | 'stroke' | 'path';

export const SHAPE_LABELS: Record<CardShapeType, string> = {
  rect: 'Persegi',
  circle: 'Lingkaran',
  ellipse: 'Elips',
  line: 'Garis',
  arrow: 'Panah',
  triangle: 'Segitiga',
  diamond: 'Berlian',
  heart: 'Hati',
  hexagon: 'Segi enam',
  octagon: 'Segi delapan',
  polygon: 'Poligon',
  star: 'Bintang',
  callout: 'Balon teks',
  blob: 'Gumpal organik',
  wave: 'Ombak',
  arc: 'Pelangi',
  ribbon: 'Pita',
  burst: 'Segel bintang',
  cloud: 'Awan',
  leaf: 'Daun',
  flower: 'Bunga',
  shield: 'Perisai',
  moon: 'Bulan sabit',
  lightning: 'Petir',
  crown: 'Mahkota',
  cube: 'Kubus 3D',
  sphere: 'Bola 3D',
  pyramid: 'Piramida 3D'
};

export interface Mover {
  id: string;
  kind: ObjKind;
  origOffsetX: number;
  origOffsetY: number;
  origCustomX: number;
  origCustomY: number;
  origPhotoOffsetX: number;
  origPhotoOffsetY: number;
  origShapeX: number;
  origShapeY: number;
  origPoints?: Array<{ x: number; y: number; c1x?: number; c1y?: number; c2x?: number; c2y?: number }>;
}

export interface ObjDef {
  id: string;
  label: string;
  kind: ObjKind;
  visible: boolean;
  canToggle: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DragState {
  id: string;
  kind: ObjKind;
  mode: 'move' | 'resize' | 'rotate' | 'edge-left' | 'edge-right' | 'edge-top' | 'edge-bottom';
  startX: number;
  startY: number;
  startSnapshot: string;
  committed: boolean;
  origOffsetX: number;
  origOffsetY: number;
  origCustomX: number;
  origCustomY: number;
  origPhotoW: number;
  origPhotoOffsetX: number;
  origPhotoOffsetY: number;
  origShapeX: number;
  origShapeY: number;
  origPoints?: Array<{ x: number; y: number; c1x?: number; c1y?: number; c2x?: number; c2y?: number }>;
  origShapeW: number;
  origShapeH: number;
  origAreaW: number;
  origAreaH: number;
  origRect: Rect | undefined;
  movers: Mover[];
  origFontSize: number;
  origRotation: number;
  centerScreen: { x: number; y: number };
  startAngle: number;
}

export interface CardVisualEditorProps {
  template: CardTemplate;
  update: (patch: Partial<CardTemplate>) => void;
  onClose: () => void;
  sample: CardPrintItem;
  schoolName: string;
  logoUrl: string | null;
  /** Dipanggil setelah pas foto siswa diunggah/diganti di editor. */
  onPhotoUploaded?: () => void;
  /** Tampilkan pengaturan siswa di halaman utama (editor hanya memanggil View). */
  onViewStudents?: () => void;
  /** Buka dialog pratinjau & tata letak cetak di halaman (bila tidak diisi, cetak langsung). */
  onPrintRequest?: (side: 'front' | 'back') => void;
  /** Kelompok siswa (dunia nyata) yang ditampilkan di dalam panel Layer. */
  studentGroups?: Array<{ id: string; name: string; description?: string; members: string[] }>;
  activeStudentGroupId?: string | null;
  onApplyStudentGroup?: (groupId: string | null) => void;
  /** Kelompok yang sedang di-view pada kanvas (bisa berbeda dari kelompok cetak, mis. kelompok kosong). */
  previewGroup?: { id: string; name: string; description?: string; memberCount: number } | null;
  onPreviewStudentGroup?: (groupId: string | null) => void;
  /** Panel aset desain yang dipindahkan dari halaman ke dalam editor. */
  workspace?: {
    template?: ReactNode;
    models?: ReactNode;
    students?: ReactNode;
    studentList?: ReactNode;
    groups?: ReactNode;
    print?: ReactNode;
  };
}

export const ELEMENT_TEXT_FIELD: Partial<Record<CardTextElement, keyof CardTemplate>> = {
  schoolName: 'schoolNameText',
  title: 'titleText',
  footer: 'footerText',
  codeLabel: 'qrLabelText',
  extra1: 'extraText1',
  extra2: 'extraText2',
  extra3: 'extraText3'
};

export function elementVisible(template: CardTemplate, id: CardTextElement): boolean {
  switch (id) {
    case 'schoolName':
      return template.showSchoolName;
    case 'title':
      return template.showTitle;
    case 'name':
      return template.showName;
    case 'nis':
      return template.showNis;
    case 'nisn':
      return template.showNisn;
    case 'className':
      return template.showClass;
    case 'group':
      return template.showGroup;
    case 'codeLabel':
      return template.showQrLabel;
    case 'payload':
      return template.showPayload;
    case 'footer':
      return template.footerText.trim().length > 0;
    case 'extra1':
      return template.showExtra1;
    case 'extra2':
      return template.showExtra2;
    case 'extra3':
      return template.showExtra3;
  }
}

export function visibilityPatch(id: string, visible: boolean): Partial<CardTemplate> {
  switch (id) {
    case 'code':
      return { showCode: visible };
    case 'photo':
      return { showPhoto: visible };
    case 'logo':
      return { showLogo: visible };
    case 'schoolName':
      return { showSchoolName: visible };
    case 'title':
      return { showTitle: visible };
    case 'name':
      return { showName: visible };
    case 'nis':
      return { showNis: visible };
    case 'nisn':
      return { showNisn: visible };
    case 'className':
      return { showClass: visible };
    case 'group':
      return { showGroup: visible };
    case 'codeLabel':
      return { showQrLabel: visible };
    case 'payload':
      return { showPayload: visible };
    case 'extra1':
      return { showExtra1: visible };
    case 'extra2':
      return { showExtra2: visible };
    case 'extra3':
      return { showExtra3: visible };
    default:
      return {};
  }
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const normalizeAngle = (value: number) => ((value + 180) % 360 + 360) % 360 - 180;

