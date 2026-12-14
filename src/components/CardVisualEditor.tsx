import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import {
  ArrowLeft,
  Diamond,
  Heart,
  Hexagon,
  MessageSquare,
  Octagon,
  Pentagon,
  Star,
  Triangle,
  ArrowRight,
  Brush,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Eraser,
  BoxSelect,
  Expand,
  PenTool,
  Printer,
  Menu as MenuIcon,
  X,
  History as HistoryIcon,
  Eye,
  Image as ImageIcon,
  EyeOff,
  LayoutGrid,
  Layers,
  Lock,
  LockOpen,
  MousePointer2,
  Magnet,
  Maximize,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  Undo2,
  Users,
  AlignLeft,
  AlignCenter,
  AlignRight
} from 'lucide-react';
import {
  imageFileToDataUrl,
  portraitFileToBlob,
  processImageDataUrl,
  blurPixels,
  sharpenPixels,
  adjustBrightnessPixels,
  type ImageRetouchOperation
} from '../lib/cardImage';
import { formatDateTimeJakarta } from '../lib/time';
import { APP_VERSION } from '../lib/version';
import { booleanPathRings, type PathBooleanOperation } from '../lib/pathBoolean';
import { loadDisplaySettings, saveDisplaySettings, useDisplaySettings } from '../lib/displayMode';
import { SCHOOL_ASSETS_BUCKET } from '../lib/school';
import { errorMessage, requireSupabase } from '../lib/supabase';
import { StudentCard, type CardPrintItem } from './StudentCard';
import { StudentCardBack } from './StudentCardBack';
import { Badge, Button, Field, SelectInput, TextInput } from './ui';
import {
  CARD_FONTS,
  CARD_TEXT_ELEMENTS,
  FONT_GROUPS,
  calculateCodeLayout,
  cardFontScale,
  cardDimensions,
  rotateCardTemplate,
  collectTemplateObjects,
  pasteTemplateObjects,
  removeTemplateObjects,
  type TemplateObjectClipboard,
  CARD_IMAGE_FILTER_PRESETS,
  CARD_GRADIENT_PRESETS,
  CARD_BACKGROUND_PATTERNS,
  BLEND_MODES,
  type BlendMode,
  frontGradientStops,
  backGradientStops,
  linearGradientCss,
  type CardBackgroundPattern,
  type CardGradientPreset,
  type ObjectFxFields,
  normalizeCardTemplate,
  simplifyPathPoints,
  harmonyColors,
  extractPalette,
  contrastRatio,
  cardPrintWarnings,
  type CardPathItem,
  freeObjectZ,
  groupTemplateObjects,
  ungroupTemplateObjects,
  cardTextFontStack,
  customTextFontStack,
  type CardFont,
  type CardImageItem,
  type CardShapeItem,
  type CardShapeType,
  type CardStroke,
  type CardTemplate,
  type CardTextElement,
  type CustomTextItem
} from '../lib/cardTemplate';

const BASE = 3.7795; // px per mm pada 96dpi

const COLOR_VISION_MATRICES: Record<'protan' | 'deutan' | 'tritan', string> = {
  protan: '0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 0 1 0',
  deutan: '0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 0 1 0',
  tritan: '0.95 0.05 0 0 0 0 0.433 0.567 0 0 0.475 0.525 0 0 0 0 0 1 0'
};

type ObjKind = 'code' | 'photo' | 'logo' | 'text' | 'custom' | 'shape' | 'image' | 'stroke' | 'path';

const SHAPE_LABELS: Record<CardShapeType, string> = {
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

interface Mover {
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

interface ObjDef {
  id: string;
  label: string;
  kind: ObjKind;
  visible: boolean;
  canToggle: boolean;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DragState {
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

interface CardVisualEditorProps {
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

const ELEMENT_TEXT_FIELD: Partial<Record<CardTextElement, keyof CardTemplate>> = {
  schoolName: 'schoolNameText',
  title: 'titleText',
  footer: 'footerText',
  codeLabel: 'qrLabelText',
  extra1: 'extraText1',
  extra2: 'extraText2',
  extra3: 'extraText3'
};

function elementVisible(template: CardTemplate, id: CardTextElement): boolean {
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

function visibilityPatch(id: string, visible: boolean): Partial<CardTemplate> {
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const normalizeAngle = (value: number) => ((value + 180) % 360 + 360) % 360 - 180;

export function CardVisualEditor({
  template,
  update,
  onClose,
  sample,
  schoolName,
  logoUrl,
  onPhotoUploaded,
  onViewStudents,
  onPrintRequest,
  studentGroups,
  activeStudentGroupId,
  onApplyStudentGroup,
  previewGroup,
  onPreviewStudentGroup,
  workspace
}: CardVisualEditorProps) {
  const dims = cardDimensions(template);
  const effectiveGroupName = previewGroup?.name ?? sample.groupName;
  const effectiveGroupDescription = previewGroup?.description ?? sample.groupDescription;
  const effectiveGroupCount = previewGroup?.memberCount ?? sample.groupMemberCount;
  const cardW = dims.widthMm * BASE;
  const cardH = dims.heightMm * BASE;

  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = selectedIds[selectedIds.length - 1] ?? null;
  const [guides, setGuides] = useState({ v: false, h: false });
  const [inlineEdit, setInlineEdit] = useState<null | { id: string; anchor: string }>(null);
  const [toolMode, setToolMode] = useState<'select' | 'brush' | 'eraser' | 'marquee' | 'pen'>('select');
  const [layerQuery, setLayerQuery] = useState('');
  const [layerGroupView, setLayerGroupView] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [studentGroupsOpen, setStudentGroupsOpen] = useState(true);
  const [expandedStudentGroups, setExpandedStudentGroups] = useState<string[]>([]);
  const [fontPickerOpen, setFontPickerOpen] = useState<string | null>(null);
  const [fontQuery, setFontQuery] = useState('');
  const [marquee, setMarquee] = useState<null | { startX: number; startY: number; currentX: number; currentY: number }>(null);
  const [labKeyColor, setLabKeyColor] = useState('#ffffff');
  const [labTolerance, setLabTolerance] = useState(30);
  const [labFeather, setLabFeather] = useState(6);
  const [labInvert, setLabInvert] = useState(false);
  const [labPicking, setLabPicking] = useState(false);
  const [labBrush, setLabBrush] = useState<'off' | 'erase' | 'restore'>('off');
  const [labBrushSize, setLabBrushSize] = useState(28);
  const [labMaskPreview, setLabMaskPreview] = useState<string | null>(null);
  const labCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const labSourceRef = useRef('');
  const labImageRef = useRef<HTMLImageElement | null>(null);
  const brushCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const labDrawingRef = useRef(false);
  const [penColor, setPenColor] = useState('#101e46');
  const [penFill, setPenFill] = useState('#1e4fd6');
  const [penWidth, setPenWidth] = useState(1.5);
  const [penClosed, setPenClosed] = useState(false);
  const [penSmooth, setPenSmooth] = useState(true);
  const [selectedNodeIndex, setSelectedNodeIndex] = useState<number | null>(null);
  const nodeDragRef = useRef<null | {
    id: string;
    index: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    anchor: string;
    committed: boolean;
    field?: 'c1' | 'c2';
  }>(null);
  const [retouchBusy, setRetouchBusy] = useState(false);
  const [labPalette, setLabPalette] = useState<string[]>([]);
  const smartAssetInputRef = useRef<HTMLInputElement>(null);
  const [retouchBrush, setRetouchBrush] = useState<'off' | 'dodge' | 'burn' | 'blur' | 'sharpen' | 'clone' | 'heal'>('off');
  const [retouchBrushSize, setRetouchBrushSize] = useState(28);
  const [retouchPreview, setRetouchPreview] = useState<string | null>(null);
  const [clonePicking, setClonePicking] = useState(false);
  const [cloneSource, setCloneSource] = useState<{ x: number; y: number } | null>(null);
  const retouchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const retouchSourceRef = useRef('');
  const cloneDragRef = useRef<null | { stampX: number; stampY: number; srcX: number; srcY: number }>(null);
  const [colorVision, setColorVision] = useState<'normal' | 'protan' | 'deutan' | 'tritan' | 'mono'>('normal');
  const [focusMode, setFocusMode] = useState(() => {
    try {
      return (JSON.parse(localStorage.getItem('presensi-editor-workspace-v1') ?? '{}') as { focusMode?: boolean }).focusMode === true;
    } catch {
      return false;
    }
  });
  const [displaySettings, updateDisplay] = useDisplaySettings();
  const [narrowView, setNarrowView] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  );
  const [panelAutoHidden, setPanelAutoHidden] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  );
  const panelLastActivityRef = useRef(Date.now());
  const [showSafeArea, setShowSafeArea] = useState(false);

  // Panel bawah (mobile) otomatis bersembunyi setelah 3 detik tanpa interaksi
  // agar kanvas tampil penuh; interaksi apa pun memunculkannya kembali. Dicek
  // berkala dari stempel aktivitas terakhir agar tidak bergantung pada timer.
  // Di desktop (>=1024px) panel SELALU tampil — auto-hide hanya untuk layar sempit.
  useEffect(() => {
    const markActivity = () => {
      panelLastActivityRef.current = Date.now();
    };
    const narrowQuery = window.matchMedia('(max-width: 1023px)');
    const onNarrowChange = () => {
      setNarrowView(narrowQuery.matches);
      if (!narrowQuery.matches) setPanelAutoHidden(false);
    };
    onNarrowChange();
    narrowQuery.addEventListener('change', onNarrowChange);
    const interval = window.setInterval(() => {
      if (window.matchMedia('(max-width: 1023px)').matches && Date.now() - panelLastActivityRef.current > 3000) {
        setPanelAutoHidden(true);
      }
    }, 500);
    panelLastActivityRef.current = Date.now();
    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity);
    window.addEventListener('touchstart', markActivity, { passive: true });
    window.addEventListener('wheel', markActivity, { passive: true });
    window.addEventListener('scroll', markActivity, true);
    return () => {
      window.clearInterval(interval);
      narrowQuery.removeEventListener('change', onNarrowChange);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      window.removeEventListener('touchstart', markActivity);
      window.removeEventListener('wheel', markActivity);
      window.removeEventListener('scroll', markActivity, true);
    };
  }, []);
  const [dialog, setDialog] = useState<null | 'help' | 'search' | 'assistant'>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [assistantFindings, setAssistantFindings] = useState<string[]>([]);
  const [brushColor, setBrushColor] = useState('#1e4fd6');
  const [brushWidth, setBrushWidth] = useState(1.5);
  const [livePoints, setLivePoints] = useState<Array<{ x: number; y: number }>>([]);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const drawingRef = useRef<null | { points: Array<{ x: number; y: number }>; anchor: string }>(null);
  const strokeDragRef = useRef<null | {
    id: string;
    startX: number;
    startY: number;
    origPoints: Array<{ x: number; y: number }>;
    anchor: string;
    committed: boolean;
  }>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const clipboardRef = useRef<TemplateObjectClipboard | null>(null);
  const menuTemplateInputRef = useRef<HTMLInputElement>(null);
  const menuImageInputRef = useRef<HTMLInputElement>(null);
  const menuReplaceInputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const backBgInputRef = useRef<HTMLInputElement>(null);
  const [side, setSide] = useState<'front' | 'back'>('front');
  // Thumbnail halaman hanya dimount di layar lebar: di HP thumbnail memang
  // tersembunyi CSS, jadi kartu hidupnya tidak perlu ikut dirender/diukur.
  const [headerThumbs, setHeaderThumbs] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 480px)').matches
  );
  useEffect(() => {
    const query = window.matchMedia('(min-width: 480px)');
    const onChange = () => setHeaderThumbs(query.matches);
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    if (side === 'back') {
      setSelectedIds([]);
      setInlineEdit(null);
    }
  }, [side]);
  const [bgBusy, setBgBusy] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [tab, setTab] = useState<'properti' | 'layer' | 'tambah' | 'aset' | 'riwayat'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('presensi-editor-workspace-v1') ?? '{}') as { tab?: string };
      return saved.tab === 'layer' || saved.tab === 'tambah' || saved.tab === 'aset' || saved.tab === 'riwayat'
        ? saved.tab
        : 'properti';
    } catch {
      return 'properti';
    }
  });
  const [assetTab, setAssetTab] = useState<'template' | 'model' | 'siswa' | 'kelompok' | 'cetak'>('model');
  const [showGrid, setShowGrid] = useState(true);
  const [snapOn, setSnapOn] = useState(true);
  const [locked, setLocked] = useState<string[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [checkpoints, setCheckpoints] = useState<Array<{ id: string; name: string; time: string; json: string }>>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('presensi-editor-checkpoints-v1') ?? '[]') as unknown;
      return Array.isArray(parsed)
        ? parsed.filter(
            (item): item is { id: string; name: string; time: string; json: string } =>
              !!item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string' && typeof (item as { json?: unknown }).json === 'string'
          )
        : [];
    } catch {
      return [];
    }
  });
  const [checkpointName, setCheckpointName] = useState('');
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [codeDelta, setCodeDelta] = useState({ x: 0, y: 0 });

  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<null | { dist: number; zoom: number; worldX: number; worldY: number }>(null);
  const panDragRef = useRef<null | { startX: number; startY: number; origX: number; origY: number }>(null);
  const dragRef = useRef<DragState | null>(null);
  const historyAnchorRef = useRef<string | null>(null);
  const firstRenderRef = useRef(true);

  const snapMm = useCallback(
    (value: number) => (snapOn ? Math.round(value * 2) / 2 : Math.round(value * 10) / 10),
    [snapOn]
  );

  const pushPast = useCallback((snapshot: string) => {
    setPast((prev) => [...prev.slice(-49), snapshot]);
    setFuture([]);
  }, []);

  const commitUpdate = useCallback(
    (patch: Partial<CardTemplate>) => {
      pushPast(JSON.stringify(template));
      update(patch);
    },
    [pushPast, template, update]
  );

  const anchorHistory = useCallback(() => {
    historyAnchorRef.current = JSON.stringify(template);
  }, [template]);

  const commitAnchored = useCallback(() => {
    const anchor = historyAnchorRef.current;
    historyAnchorRef.current = null;
    if (anchor && anchor !== JSON.stringify(template)) pushPast(anchor);
  }, [pushPast, template]);

  const undo = useCallback(() => {
    const prev = past[past.length - 1];
    if (!prev) return;
    setFuture((next) => [...next, JSON.stringify(template)]);
    setPast(past.slice(0, -1));
    update(JSON.parse(prev) as CardTemplate);
  }, [past, template, update]);

  const redo = useCallback(() => {
    const next = future[future.length - 1];
    if (!next) return;
    setPast((prev) => [...prev, JSON.stringify(template)]);
    setFuture(future.slice(0, -1));
    update(JSON.parse(next) as CardTemplate);
  }, [future, template, update]);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, [template]);

  const measureRafRef = useRef<number | null>(null);
  const measureAgainRef = useRef(false);
  const measure = useCallback(() => {
    if (measureRafRef.current !== null) {
      // Permintaan pengukuran selama frame berjalan dijadwalkan ulang
      // ulang setelah frame ini selesai; jangan sampai hasil akhirnya memakai
      // zoom/posisi lama (garis batas terlihat tidak sejajar dengan objek).
      measureAgainRef.current = true;
      return;
    }
    measureRafRef.current = window.requestAnimationFrame(() => {
      measureRafRef.current = null;
    const wrap = measureRef.current;
    if (!wrap) return;
    const zNow = zoomRef.current || 1;
    const base = wrap.getBoundingClientRect();
    const next: Record<string, Rect> = {};
    const pointsBbox = (points: Array<{ x: number; y: number; c1x?: number; c1y?: number; c2x?: number; c2y?: number }>) => {
      const xs = points.flatMap((pt) => [pt.x, pt.c1x ?? pt.x, pt.c2x ?? pt.x]);
      const ys = points.flatMap((pt) => [pt.y, pt.c1y ?? pt.y, pt.c2y ?? pt.y]);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      return {
        x: minX * BASE,
        y: minY * BASE,
        w: Math.max(10, (Math.max(...xs) - minX) * BASE),
        h: Math.max(8, (Math.max(...ys) - minY) * BASE)
      };
    };
    wrap.querySelectorAll<HTMLElement>('[data-obj]').forEach((el) => {
      const id = el.getAttribute('data-obj');
      if (!id) return;
      if (id.startsWith('path:')) {
        const item = (template.paths ?? []).find((item) => `path:${item.id}` === id);
        if (item && item.points.length >= 2) {
          next[id] = pointsBbox(item.points);
          return;
        }
      }
      const isTextElement =
        id.startsWith('custom:') || CARD_TEXT_ELEMENTS.some((entry) => entry.key === id);
      let r = el.getBoundingClientRect();
      if (isTextElement) {
        // Kotak teks mengikuti lebar/tinggi hurufnya sendiri (seperti Canva),
        // bukan selebar blok induk yang penuh area kosong berlebih.
        try {
          const range = document.createRange();
          range.selectNodeContents(el);
          const tight = range.getBoundingClientRect();
          if (tight.width > 0 && tight.height > 0) {
            // Rentang teks menyertakan leading (jarak baris) di atas baris
            // pertama dan di bawah baris terakhir; buang separuh leading di
            // kedua ujung itu agar garis batas menempel pada hurufnya.
            // Teks yang diputar dilewati: kotak rentangnya berbentuk AABB.
            const cs = window.getComputedStyle(el);
            const fsPx = parseFloat(cs.fontSize) || 0;
            const lhPx = parseFloat(cs.lineHeight) || 0;
            const m = cs.transform.match(/matrix\(([^)]+)\)/);
            const rot = m ? Math.abs(parseFloat(m[1].split(',')[1]) || 0) > 0.01 || Math.abs(parseFloat(m[1].split(',')[2]) || 0) > 0.01 : false;
            if (!rot && fsPx > 0 && lhPx > fsPx) {
              const extra = (lhPx - fsPx) / 2;
              const nh = tight.height - extra * 2;
              if (nh > fsPx * 0.4) {
                r = { left: tight.left, top: tight.top + extra, width: tight.width, height: nh, right: tight.right, bottom: tight.top + extra + nh, x: tight.left, y: tight.top + extra } as DOMRect;
              } else r = tight;
            } else r = tight;
          }
        } catch {
          // biarkan memakai kotak elemen
        }
      }
      let x = (r.left - base.left) / zNow;
      let y = (r.top - base.top) / zNow;
      let w = r.width / zNow;
      let h = r.height / zNow;
      if (isTextElement) {
        // Area teks tidak pernah digambar melewati batas kartu. Ukuran layout
        // (offsetWidth) tidak ikut transform zoom, jadi aman dipakai sebagai batas.
        const right = Math.min(x + w, wrap.offsetWidth || cardW);
        const bottom = Math.min(y + h, wrap.offsetHeight || cardH);
        x = Math.max(0, x);
        y = Math.max(0, y);
        w = Math.max(10, right - x);
        h = Math.max(8, bottom - y);
      }
      next[id] = { x, y, w, h };
    });
    for (const stroke of template.strokes ?? []) {
      if (stroke.points.length >= 2) next[`stroke:${stroke.id}`] = pointsBbox(stroke.points);
    }
    setRects(next);
    if (measureAgainRef.current) {
      measureAgainRef.current = false;
      measure();
    }
    });
  }, [zoom, cardW, cardH, template]);

  useLayoutEffect(() => {
    measure();
  }, [measure, template, sample, dims.widthMm, dims.heightMm]);

  useEffect(
    () => () => {
      if (measureRafRef.current !== null) window.cancelAnimationFrame(measureRafRef.current);
      measureRafRef.current = null;
    },
    []
  );

  // Font Google dimuat belakangan (fontLoader); ukur ulang sekali font siap
  // agar kotak teks mengikuti huruf font final, bukan font cadangan.
  useEffect(() => {
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) measure();
    });
    return () => {
      alive = false;
    };
  }, [measure]);

  const fitView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const aw = Math.max(80, vp.clientWidth - 32);
    const ah = Math.max(80, vp.clientHeight - 32);
    const z = clamp(Math.min(aw / cardW, ah / cardH), 0.2, 3);
    setZoom(z);
    setPan({ x: (vp.clientWidth - cardW * z) / 2, y: (vp.clientHeight - cardH * z) / 2 });
  }, [cardW, cardH]);

  useLayoutEffect(() => {
    fitView();
  }, [fitView]);

  /** Jaga kartu tetap terlihat: minimal 48 px bagian kartu selalu di dalam viewport. */
  const clampPan = useCallback(
    (next: { x: number; y: number }, z: number) => {
      const vp = viewportRef.current;
      if (!vp) return next;
      const margin = 48;
      const width = cardW * z;
      const height = cardH * z;
      return {
        x: clamp(next.x, margin - width, vp.clientWidth - margin),
        y: clamp(next.y, margin - height, vp.clientHeight - margin)
      };
    },
    [cardW, cardH]
  );

  // Saat ukuran layar berubah (rotasi HP / bilah alamat / keyboard), perkecil lagi
  // bila kartu jadi terpotong. Zoom manual yang masih muat tidak diubah.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    // Hanya bereaksi bila ukuran viewport benar-benar berubah. Notifikasi
    // awal observer (baru dipasang) dan pemasangan ulang akibat zoom manual
    // tidak boleh memaksa fitView: sebelumnya zoom di atas fit selalu
    // terpental kembali ke ukuran fit setiap kali diubah.
    let lastW = vp.clientWidth;
    let lastH = vp.clientHeight;
    const observer = new ResizeObserver(() => {
      if (vp.clientWidth === lastW && vp.clientHeight === lastH) return;
      lastW = vp.clientWidth;
      lastH = vp.clientHeight;
      const needed = Math.min((vp.clientWidth - 32) / cardW, (vp.clientHeight - 32) / cardH);
      if (needed > 0 && needed < zoomRef.current) fitView();
    });
    observer.observe(vp);
    return () => observer.disconnect();
  }, [fitView, cardW, cardH]);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, nextZoomRaw: number) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const nz = clamp(nextZoomRaw, 0.2, 4);
      const wx = (px - pan.x) / zoom;
      const wy = (py - pan.y) / zoom;
      setZoom(nz);
      setPan(clampPan({ x: px - wx * nz, y: py - wy * nz }, nz));
    },
    [clampPan, pan, zoom]
  );

  /** Zoom di sekitar tengah viewport (dipakai tombol kanvas). */
  const zoomCenter = (factor: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, zoom * factor);
  };

  const kindOf = (id: string): ObjKind =>
    id === 'code'
      ? 'code'
      : id === 'photo'
        ? 'photo'
        : id === 'logo'
          ? 'logo'
          : id.startsWith('custom:')
          ? 'custom'
          : id.startsWith('shape:')
            ? 'shape'
            : id.startsWith('image:')
              ? 'image'
              : id.startsWith('stroke:')
                ? 'stroke'
                : id.startsWith('path:')
                  ? 'path'
                  : 'text';

  const baseFontSize = (id: CardTextElement) =>
    id === 'title' ? template.titleFontSize : id === 'name' ? template.nameFontSize : template.detailFontSize;

  const patchTextStyle = (id: CardTextElement, patch: Partial<CardTemplate['textStyles'][CardTextElement]>) => ({
    textStyles: {
      ...template.textStyles,
      [id]: { ...template.textStyles[id], ...patch }
    }
  });

  const patchCustom = (customId: string, patch: Partial<CustomTextItem>) => ({
    customTexts: (template.customTexts ?? []).map((item) => (item.id === customId ? { ...item, ...patch } : item))
  });

  const patchImage = (imageId: string, patch: Partial<CardImageItem>) => ({
    images: (template.images ?? []).map((image) => (image.id === imageId ? { ...image, ...patch } : image))
  });

  const patchStroke = (strokeId: string, patch: Partial<CardStroke>) => ({
    strokes: (template.strokes ?? []).map((stroke) => (stroke.id === strokeId ? { ...stroke, ...patch } : stroke))
  });

  const patchPath = (pathId: string, patch: Partial<CardPathItem>) => ({
    paths: (template.paths ?? []).map((item) => (item.id === pathId ? { ...item, ...patch } : item))
  });

  const patchShape = (shapeId: string, patch: Partial<CardShapeItem>) => ({
    shapes: (template.shapes ?? []).map((shape) => (shape.id === shapeId ? { ...shape, ...patch } : shape))
  });

  useEffect(() => {
    if (!selected || kindOf(selected) !== 'image') return;
    const item = (template.images ?? []).find((entry) => `image:${entry.id}` === selected);
    setLabKeyColor('#ffffff');
    setLabTolerance(30);
    setLabFeather(6);
    setLabInvert(false);
    setLabPicking(false);
    setLabBrush('off');
    setLabMaskPreview(item?.maskDataUrl ?? null);
    setRetouchBrush('off');
    setRetouchPreview(null);
    setCloneSource(null);
    setClonePicking(false);
    retouchCanvasRef.current = null;
    retouchSourceRef.current = '';
    labCanvasRef.current = null;
    labSourceRef.current = '';
    labImageRef.current = null;
  }, [selected]);

  type FreeKind = 'custom' | 'shape' | 'image' | 'stroke' | 'path';
  const FREE_RANK: Record<FreeKind, number> = { shape: 0, image: 1, custom: 2, stroke: 3, path: 4 };

  /** Semua objek bebas terurut dari belakang ke depan menurut z terpadu. */
  const freeObjectEntries = () => {
    const entries: Array<{ id: string; kind: FreeKind; z: number; rank: number; index: number }> = [];
    (template.shapes ?? []).forEach((item, index) =>
      entries.push({ id: `shape:${item.id}`, kind: 'shape', z: freeObjectZ(item.z, 30), rank: FREE_RANK.shape, index })
    );
    (template.images ?? []).forEach((item, index) =>
      entries.push({ id: `image:${item.id}`, kind: 'image', z: freeObjectZ(item.z, 30), rank: FREE_RANK.image, index })
    );
    (template.customTexts ?? []).forEach((item, index) =>
      entries.push({ id: `custom:${item.id}`, kind: 'custom', z: freeObjectZ(item.z, 50), rank: FREE_RANK.custom, index })
    );
    (template.strokes ?? []).forEach((item, index) =>
      entries.push({ id: `stroke:${item.id}`, kind: 'stroke', z: freeObjectZ(item.z, 60), rank: FREE_RANK.stroke, index })
    );
    (template.paths ?? []).forEach((item, index) =>
      entries.push({ id: `path:${item.id}`, kind: 'path', z: freeObjectZ(item.z, 60), rank: FREE_RANK.path, index })
    );
    return entries.sort((a, b) => a.z - b.z || a.rank - b.rank || a.index - b.index);
  };

  const groupIdOf = (id: string): string | undefined => {
    const kind = kindOf(id);
    if (kind === 'custom') return (template.customTexts ?? []).find((item) => `custom:${item.id}` === id)?.groupId;
    if (kind === 'shape') return (template.shapes ?? []).find((item) => `shape:${item.id}` === id)?.groupId;
    if (kind === 'image') return (template.images ?? []).find((item) => `image:${item.id}` === id)?.groupId;
    if (kind === 'stroke') return (template.strokes ?? []).find((item) => `stroke:${item.id}` === id)?.groupId;
    if (kind === 'path') return (template.paths ?? []).find((item) => `path:${item.id}` === id)?.groupId;
    return undefined;
  };

  /** Seleksi untuk satu objek: seluruh grupnya bila objek termasuk grup. */
  const selectionForObject = (id: string): string[] => {
    const gid = groupIdOf(id);
    if (!gid) return [id];
    return freeObjectEntries()
      .filter((entry) => groupIdOf(entry.id) === gid)
      .map((entry) => entry.id);
  };

  /** Naik/turunkan satu objek bebas melintasi jenis objek lain menurut z terpadu. */
  const moveFreeObject = (defId: string, dir: 1 | -1) => {
    if (side === 'back') return;
    const entries = freeObjectEntries();
    const idx = entries.findIndex((entry) => entry.id === defId);
    if (idx < 0) return;
    const own = entries[idx];
    const neighbor = entries[idx + dir];
    if (!neighbor) return;
    const changes = new Map<string, number>();
    if (own.z === neighbor.z) changes.set(own.id, neighbor.z + dir);
    else {
      changes.set(own.id, neighbor.z);
      changes.set(neighbor.id, own.z);
    }
    const withZ = <T extends { id: string; z?: number }>(items: T[] | undefined, prefix: string) =>
      (items ?? []).map((item) =>
        changes.has(`${prefix}:${item.id}`) ? { ...item, z: changes.get(`${prefix}:${item.id}`) } : item
      );
    const patch: Partial<CardTemplate> = {};
    if ([...changes.keys()].some((id) => id.startsWith('custom:'))) {
      patch.customTexts = withZ(template.customTexts, 'custom') as CustomTextItem[];
    }
    if ([...changes.keys()].some((id) => id.startsWith('shape:'))) {
      patch.shapes = withZ(template.shapes, 'shape') as CardShapeItem[];
    }
    if ([...changes.keys()].some((id) => id.startsWith('image:'))) {
      patch.images = withZ(template.images, 'image') as CardImageItem[];
    }
    if ([...changes.keys()].some((id) => id.startsWith('stroke:'))) {
      patch.strokes = withZ(template.strokes, 'stroke') as CardStroke[];
    }
    if ([...changes.keys()].some((id) => id.startsWith('path:'))) {
      patch.paths = withZ(template.paths, 'path') as CardPathItem[];
    }
    commitUpdate(patch);
  };

  const buildMover = (mid: string): Mover => {
    const mkind = kindOf(mid);
    const st = mkind === 'text' ? template.textStyles[mid as CardTextElement] : null;
    const ct =
      mkind === 'custom'
        ? (template.customTexts ?? []).find((item) => item.id === mid.slice('custom:'.length))
        : undefined;
    const sh =
      mkind === 'shape'
        ? (template.shapes ?? []).find((item) => item.id === mid.slice('shape:'.length))
        : mkind === 'image'
          ? (template.images ?? []).find((item) => item.id === mid.slice('image:'.length))
          : undefined;
    const pa =
      mkind === 'path' ? (template.paths ?? []).find((item) => item.id === mid.slice('path:'.length)) : undefined;
    const strok =
      mkind === 'stroke' ? (template.strokes ?? []).find((item) => item.id === mid.slice('stroke:'.length)) : undefined;
    return {
      id: mid,
      kind: mkind,
      origOffsetX: st?.offsetX ?? 0,
      origOffsetY: st?.offsetY ?? 0,
      origCustomX: ct?.x ?? 0,
      origCustomY: ct?.y ?? 0,
      origPhotoOffsetX: mkind === 'logo' ? template.logoOffsetXmm : template.photoOffsetXmm,
      origPhotoOffsetY: mkind === 'logo' ? template.logoOffsetYmm : template.photoOffsetYmm,
      origShapeX: sh?.x ?? 0,
      origShapeY: sh?.y ?? 0,
      origPoints: pa ? pa.points.map((pt) => ({ ...pt })) : strok ? strok.points.map((pt) => ({ ...pt })) : undefined
    };
  };

  const startDrag = (
    event: ReactPointerEvent,
    id: string,
    mode: 'move' | 'resize' | 'rotate' | 'edge-left' | 'edge-right' | 'edge-top' | 'edge-bottom'
  ) => {
    if (locked.includes(id)) return;
    if (toolMode !== 'select') return;
    event.stopPropagation();
    captureViewport(event);
    const expandedSelection = selectionForObject(id);
    if (!selectedIds.includes(id)) setSelectedIds(expandedSelection);
    const moverIds = selectedIds.includes(id) ? selectedIds : expandedSelection;
    const movers = moverIds.filter((mid) => !locked.includes(mid)).map(buildMover);
    const kind = kindOf(id);
    const elementId = id as CardTextElement;
    const style = kind === 'text' ? template.textStyles[elementId] : null;
    const customItem =
      kind === 'custom' ? (template.customTexts ?? []).find((item) => item.id === id.slice('custom:'.length)) : undefined;
    const shapeItem =
      kind === 'shape' ? (template.shapes ?? []).find((item) => item.id === id.slice('shape:'.length)) : undefined;
    const imageItem =
      kind === 'image' ? (template.images ?? []).find((item) => item.id === id.slice('image:'.length)) : undefined;
    const pathItem =
      kind === 'path' ? (template.paths ?? []).find((item) => item.id === id.slice('path:'.length)) : undefined;
    const strokeItem =
      kind === 'stroke' ? (template.strokes ?? []).find((item) => item.id === id.slice('stroke:'.length)) : undefined;
    const rect = rects[id];
    const vp = viewportRef.current;
    const vpRect = vp?.getBoundingClientRect();
    const dragPoints = pathItem?.points ?? strokeItem?.points;
    const centerScreen =
      rect && vpRect
        ? dragPoints && dragPoints.length > 0
          ? {
              x: vpRect.left + pan.x + (dragPoints.reduce((sum, pt) => sum + pt.x, 0) / dragPoints.length) * BASE * zoom,
              y: vpRect.top + pan.y + (dragPoints.reduce((sum, pt) => sum + pt.y, 0) / dragPoints.length) * BASE * zoom
            }
          : {
              x: vpRect.left + pan.x + (rect.x + rect.w / 2) * zoom,
              y: vpRect.top + pan.y + (rect.y + rect.h / 2) * zoom
            }
        : { x: event.clientX, y: event.clientY };
    dragRef.current = {
      id,
      kind,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startSnapshot: JSON.stringify(template),
      committed: false,
      origOffsetX: style?.offsetX ?? 0,
      origOffsetY: style?.offsetY ?? 0,
      origCustomX: customItem?.x ?? 0,
      origCustomY: customItem?.y ?? 0,
      origPhotoW: kind === 'logo' ? template.logoWidthMm : template.photoWidthMm,
      origPhotoOffsetX: kind === 'logo' ? template.logoOffsetXmm : template.photoOffsetXmm,
      origPhotoOffsetY: kind === 'logo' ? template.logoOffsetYmm : template.photoOffsetYmm,
      origShapeX: shapeItem?.x ?? imageItem?.x ?? 0,
      origShapeY: shapeItem?.y ?? imageItem?.y ?? 0,
      origPoints: pathItem ? pathItem.points.map((pt) => ({ ...pt })) : strokeItem ? strokeItem.points.map((pt) => ({ ...pt })) : undefined,
      origShapeW: shapeItem?.widthMm ?? imageItem?.widthMm ?? 30,
      origShapeH: shapeItem?.heightMm ?? imageItem?.heightMm ?? 20,
      origAreaW:
        kind === 'custom'
          ? customItem?.widthMm && customItem.widthMm > 0
            ? customItem.widthMm
            : rect
              ? rect.w / BASE
              : 20
          : kind === 'text'
            ? style?.widthMm && style.widthMm > 0
              ? style.widthMm
              : rect
                ? rect.w / BASE
                : 20
            : rect
              ? rect.w / BASE
              : 20,
      origAreaH:
        kind === 'custom'
          ? customItem?.heightMm && customItem.heightMm > 0
            ? customItem.heightMm
            : rect
              ? rect.h / BASE
              : 10
          : kind === 'text'
            ? style?.heightMm && style.heightMm > 0
              ? style.heightMm
              : rect
                ? rect.h / BASE
                : 10
            : rect
              ? rect.h / BASE
              : 10,
      origRect: rects[id],
      movers,
      origFontSize:
        kind === 'custom'
          ? customItem?.fontSize ?? 10
          : kind === 'text'
            ? style && style.fontSize > 0
              ? style.fontSize
              : baseFontSize(elementId)
            : template.qrSize,
      origRotation:
        kind === 'custom'
          ? customItem?.rotation ?? 0
          : kind === 'text'
            ? style?.rotation ?? 0
            : kind === 'logo'
              ? template.logoRotation
              : template.photoRotation,
      centerScreen,
      startAngle: (Math.atan2(event.clientY - centerScreen.y, event.clientX - centerScreen.x) * 180) / Math.PI
    };
  };

  const commitDragStart = (drag: DragState) => {
    if (drag.committed) return;
    drag.committed = true;
    pushPast(drag.startSnapshot);
  };

  const applyMultiMove = (drag: DragState, dxMm: number, dyMm: number) => {
    let customs = template.customTexts ?? [];
    let shapes = template.shapes ?? [];
    let images = template.images ?? [];
    let paths = template.paths ?? [];
    let strokes = template.strokes ?? [];
    let textStyles = template.textStyles;
    let photoX = template.photoOffsetXmm;
    let photoY = template.photoOffsetYmm;
    let logoX = template.logoOffsetXmm;
    let logoY = template.logoOffsetYmm;
    for (const mover of drag.movers) {
      if (mover.kind === 'text') {
        const eid = mover.id as CardTextElement;
        textStyles = {
          ...textStyles,
          [eid]: {
            ...textStyles[eid],
            offsetX: clamp(snapMm(mover.origOffsetX + dxMm), -80, 80),
            offsetY: clamp(snapMm(mover.origOffsetY + dyMm), -80, 80)
          }
        };
      } else if (mover.kind === 'custom') {
        const cid = mover.id.slice('custom:'.length);
        customs = customs.map((ct) =>
          ct.id === cid
            ? { ...ct, x: clamp(snapMm(mover.origCustomX + dxMm), 0, 150), y: clamp(snapMm(mover.origCustomY + dyMm), 0, 120) }
            : ct
        );
      } else if (mover.kind === 'shape') {
        const sid = mover.id.slice('shape:'.length);
        shapes = shapes.map((s) =>
          s.id === sid
            ? { ...s, x: clamp(snapMm(mover.origShapeX + dxMm), 0, 300), y: clamp(snapMm(mover.origShapeY + dyMm), 0, 300) }
            : s
        );
      } else if (mover.kind === 'image') {
        const iid = mover.id.slice('image:'.length);
        images = images.map((image) =>
          image.id === iid
            ? { ...image, x: clamp(snapMm(mover.origShapeX + dxMm), 0, 300), y: clamp(snapMm(mover.origShapeY + dyMm), 0, 300) }
            : image
        );
      } else if (mover.kind === 'path' && mover.origPoints) {
        const pid = mover.id.slice('path:'.length);
        const orig = mover.origPoints;
        paths = paths.map((item) =>
          item.id === pid
            ? {
                ...item,
                points: orig.map((pt) => ({
                  ...pt,
                  x: clamp(snapMm(pt.x + dxMm), 0, 300),
                  y: clamp(snapMm(pt.y + dyMm), 0, 300),
                  ...(pt.c1x !== undefined ? { c1x: clamp(snapMm(pt.c1x + dxMm), -50, 350) } : {}),
                  ...(pt.c1y !== undefined ? { c1y: clamp(snapMm(pt.c1y + dyMm), -50, 350) } : {}),
                  ...(pt.c2x !== undefined ? { c2x: clamp(snapMm(pt.c2x + dxMm), -50, 350) } : {}),
                  ...(pt.c2y !== undefined ? { c2y: clamp(snapMm(pt.c2y + dyMm), -50, 350) } : {})
                }))
              }
            : item
        );
      } else if (mover.kind === 'stroke' && mover.origPoints) {
        const sid = mover.id.slice('stroke:'.length);
        const orig = mover.origPoints;
        strokes = strokes.map((item) =>
          item.id === sid
            ? { ...item, points: orig.map((pt) => ({ x: clamp(snapMm(pt.x + dxMm), 0, 300), y: clamp(snapMm(pt.y + dyMm), 0, 300) })) }
            : item
        );
      } else if (mover.kind === 'photo') {
        photoX = clamp(snapMm(mover.origPhotoOffsetX - dxMm), 0, 80);
        photoY = clamp(snapMm(mover.origPhotoOffsetY + dyMm), 0, 80);
      } else if (mover.kind === 'logo') {
        logoX = clamp(snapMm(mover.origPhotoOffsetX + dxMm), -15, 15);
        logoY = clamp(snapMm(mover.origPhotoOffsetY + dyMm), -15, 15);
      }
    }
    update({ customTexts: customs, shapes, images, paths, strokes, textStyles, photoOffsetXmm: photoX, photoOffsetYmm: photoY, logoOffsetXmm: logoX, logoOffsetYmm: logoY });
  };

  const applyDragMove = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dxPx = (event.clientX - drag.startX) / zoom;
    const dyPx = (event.clientY - drag.startY) / zoom;
    let dxMm = dxPx / BASE;
    let dyMm = dyPx / BASE;
    if (Math.abs(event.clientX - drag.startX) < 2 && Math.abs(event.clientY - drag.startY) < 2) return;
    commitDragStart(drag);
    const id = drag.id;

    if (drag.mode === 'move' && drag.movers.length > 1) {
      applyMultiMove(drag, dxMm, dyMm);
      return;
    }

    if (drag.mode === 'rotate') {
      const angle = (Math.atan2(event.clientY - drag.centerScreen.y, event.clientX - drag.centerScreen.x) * 180) / Math.PI;
      let delta = normalizeAngle(angle - drag.startAngle);
      if (snapOn) delta = Math.round(delta / 5) * 5;
      const rotation = normalizeAngle(drag.origRotation + delta);
      if (drag.kind === 'custom') update(patchCustom(id.slice('custom:'.length), { rotation }));
      else if (drag.kind === 'text') update(patchTextStyle(id as CardTextElement, { rotation }));
      else if (drag.kind === 'photo') update({ photoRotation: rotation });
      else if (drag.kind === 'logo') update({ logoRotation: rotation });
      else if (drag.kind === 'shape') update(patchShape(id.slice('shape:'.length), { rotation }));
      else if (drag.kind === 'image') update(patchImage(id.slice('image:'.length), { rotation }));
      else if ((drag.kind === 'path' || drag.kind === 'stroke') && drag.origPoints) {
        const pts = drag.origPoints;
        const cx = pts.reduce((sum, pt) => sum + pt.x, 0) / pts.length;
        const cy = pts.reduce((sum, pt) => sum + pt.y, 0) / pts.length;
        const rad = (delta * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const rotatePt = (px: number, py: number) => {
          const dx = px - cx;
          const dy = py - cy;
          return { x: clamp(cx + dx * cos - dy * sin, 0, 300), y: clamp(cy + dx * sin + dy * cos, 0, 300) };
        };
        const rotatedPoints = pts.map((pt) => {
          const base = rotatePt(pt.x, pt.y);
          const c1 = pt.c1x !== undefined && pt.c1y !== undefined ? rotatePt(pt.c1x, pt.c1y) : null;
          const c2 = pt.c2x !== undefined && pt.c2y !== undefined ? rotatePt(pt.c2x, pt.c2y) : null;
          return {
            ...base,
            ...(c1 ? { c1x: c1.x, c1y: c1.y } : {}),
            ...(c2 ? { c2x: c2.x, c2y: c2.y } : {})
          };
        });
        update(
          drag.kind === 'stroke'
            ? patchStroke(id.slice('stroke:'.length), { points: rotatedPoints })
            : patchPath(id.slice('path:'.length), { points: rotatedPoints })
        );
      }
      return;
    }

    if (drag.mode.startsWith('edge-')) {
      // Tarik tepi: ubah lebar/tinggi kotak teks saja (font tetap), seperti Canva.
      if (drag.kind === 'custom') {
        const cid = id.slice('custom:'.length);
        let patch: Partial<CustomTextItem> = {};
        if (drag.mode === 'edge-right') {
          patch = { widthMm: clamp(snapMm(drag.origAreaW + dxMm), 2, 180) };
        } else if (drag.mode === 'edge-left') {
          const right = drag.origCustomX + drag.origAreaW;
          const nx = clamp(snapMm(drag.origCustomX + dxMm), 0, Math.max(0, right - 2));
          patch = { x: nx, widthMm: clamp(snapMm(right - nx), 2, 180) };
        } else if (drag.mode === 'edge-bottom') {
          patch = { heightMm: clamp(snapMm(drag.origAreaH + dyMm), 1, 180) };
        } else {
          const bottom = drag.origCustomY + drag.origAreaH;
          const ny = clamp(snapMm(drag.origCustomY + dyMm), 0, Math.max(0, bottom - 1));
          patch = { y: ny, heightMm: clamp(snapMm(bottom - ny), 1, 180) };
        }
        update(patchCustom(cid, patch));
      } else if (drag.kind === 'text') {
        let patch: Partial<CardTemplate['textStyles'][CardTextElement]> = {};
        if (drag.mode === 'edge-right') {
          patch = { widthMm: clamp(snapMm(drag.origAreaW + dxMm), 2, 180) };
        } else if (drag.mode === 'edge-left') {
          patch = {
            widthMm: clamp(snapMm(drag.origAreaW - dxMm), 2, 180),
            offsetX: clamp(snapMm(drag.origOffsetX + dxMm), -80, 80)
          };
        } else if (drag.mode === 'edge-bottom') {
          patch = { heightMm: clamp(snapMm(drag.origAreaH + dyMm), 1, 180) };
        } else {
          patch = {
            heightMm: clamp(snapMm(drag.origAreaH - dyMm), 1, 180),
            offsetY: clamp(snapMm(drag.origOffsetY + dyMm), -80, 80)
          };
        }
        update(patchTextStyle(id as CardTextElement, patch));
      }
      return;
    }

    if (drag.mode === 'resize') {
      if (drag.kind === 'photo') {
        update({ photoWidthMm: clamp(snapMm(drag.origPhotoW + dxMm), 8, 60) });
      } else if (drag.kind === 'logo') {
        update({ logoWidthMm: clamp(snapMm(drag.origPhotoW + dxMm), 3, 25) });
      } else if (drag.kind === 'custom') {
        const rect = drag.origRect;
        // Skala mengikuti jarak diagonal sudut dari titik awal (ala Canva):
        // seret keluar = membesar, seret masuk = mengecil secara proporsional.
        const scale =
          rect && rect.w > 10 ? clamp(Math.hypot(rect.w + dxPx, rect.h + dyPx) / Math.hypot(rect.w, rect.h), 0.2, 4) : 1;
        update(
          patchCustom(id.slice('custom:'.length), {
            fontSize: clamp(Math.round(drag.origFontSize * scale), 6, 72),
            ...(rect
              ? {
                  widthMm: clamp(snapMm((rect.w / BASE) * scale), 2, 180),
                  heightMm: clamp(snapMm((Math.max(rect.h, drag.origFontSize * 1.2) / BASE) * scale), 1, 180)
                }
              : {})
          })
        );
      } else if (drag.kind === 'code') {
        update({
          codeSizing: 'fixed',
          qrSize: clamp(Math.round(drag.origFontSize + dxPx), 16, calculateCodeLayout(template).maxSize)
        });
      } else if (drag.kind === 'shape' || drag.kind === 'image') {
        const resizePatch = {
          widthMm: clamp(snapMm(drag.origShapeW + dxMm), 2, 200),
          heightMm: clamp(snapMm(drag.origShapeH + dyMm), 2, 200)
        };
        update(
          drag.kind === 'shape' ? patchShape(id.slice('shape:'.length), resizePatch) : patchImage(id.slice('image:'.length), resizePatch)
        );
      } else if ((drag.kind === 'path' || drag.kind === 'stroke') && drag.origPoints) {
        const pts = drag.origPoints;
        const minX = Math.min(...pts.map((pt) => pt.x));
        const minY = Math.min(...pts.map((pt) => pt.y));
        const bw = Math.max(1, Math.max(...pts.map((pt) => pt.x)) - minX);
        const bh = Math.max(1, Math.max(...pts.map((pt) => pt.y)) - minY);
        const sx = clamp((bw + dxMm) / bw, 0.1, 5);
        const sy = clamp((bh + dyMm) / bh, 0.1, 5);
        const scaledPoints = pts.map((pt) => ({
          ...pt,
          x: clamp(minX + (pt.x - minX) * sx, 0, 300),
          y: clamp(minY + (pt.y - minY) * sy, 0, 300),
          ...(pt.c1x !== undefined ? { c1x: clamp(minX + (pt.c1x - minX) * sx, -50, 350) } : {}),
          ...(pt.c1y !== undefined ? { c1y: clamp(minY + (pt.c1y - minY) * sy, -50, 350) } : {}),
          ...(pt.c2x !== undefined ? { c2x: clamp(minX + (pt.c2x - minX) * sx, -50, 350) } : {}),
          ...(pt.c2y !== undefined ? { c2y: clamp(minY + (pt.c2y - minY) * sy, -50, 350) } : {})
        }));
        update(
          drag.kind === 'stroke'
            ? patchStroke(id.slice('stroke:'.length), { points: scaledPoints })
            : patchPath(id.slice('path:'.length), { points: scaledPoints })
        );
      } else if (drag.kind === 'text') {
        const rect = drag.origRect;
        const scale =
          rect && rect.w > 10 ? clamp(Math.hypot(rect.w + dxPx, rect.h + dyPx) / Math.hypot(rect.w, rect.h), 0.2, 4) : 1;
        const lineHeightPx = drag.origFontSize * (template.textStyles[id as CardTextElement]?.lineHeight ?? 1.2);
        update(
          patchTextStyle(id as CardTextElement, {
            fontSize: clamp(Math.round(drag.origFontSize * scale), 5, 72),
            ...(rect
              ? {
                  widthMm: clamp(snapMm((rect.w / BASE) * scale), 2, 180),
                  heightMm: clamp(snapMm((Math.max(rect.h, lineHeightPx) / BASE) * scale), 1, 180)
                }
              : {})
          })
        );
      }
      return;
    }

    // move — panduan tengah kartu menyala dan snap saat objek dekat tengah
    if ((drag.kind === 'custom' || drag.kind === 'shape' || drag.kind === 'photo' || drag.kind === 'image') && drag.origRect) {
      const centerXmm = drag.origRect.x / BASE + drag.origRect.w / BASE / 2;
      const centerYmm = drag.origRect.y / BASE + drag.origRect.h / BASE / 2;
      let gv = false;
      let gh = false;
      const ncx = centerXmm + dxMm;
      if (Math.abs(ncx - dims.widthMm / 2) <= 2) {
        dxMm += dims.widthMm / 2 - ncx;
        gv = true;
      }
      const ncy = centerYmm + dyMm;
      if (Math.abs(ncy - dims.heightMm / 2) <= 2) {
        dyMm += dims.heightMm / 2 - ncy;
        gh = true;
      }
      setGuides({ v: gv, h: gh });
    }
    if (drag.kind === 'path' && drag.origPoints) {
      update(
        patchPath(id.slice('path:'.length), {
          points: drag.origPoints.map((pt) => ({
            x: clamp(snapMm(pt.x + dxMm), 0, 300),
            y: clamp(snapMm(pt.y + dyMm), 0, 300)
          }))
        })
      );
    } else if (drag.kind === 'stroke' && drag.origPoints) {
      const orig = drag.origPoints;
      update(
        patchStroke(id.slice('stroke:'.length), {
          points: orig.map((pt) => ({ x: clamp(snapMm(pt.x + dxMm), 0, 300), y: clamp(snapMm(pt.y + dyMm), 0, 300) }))
        })
      );
    } else if (drag.kind === 'text') {
      update(
        patchTextStyle(id as CardTextElement, {
          offsetX: clamp(snapMm(drag.origOffsetX + dxMm), -80, 80),
          offsetY: clamp(snapMm(drag.origOffsetY + dyMm), -80, 80)
        })
      );
    } else if (drag.kind === 'custom') {
      update(
        patchCustom(id.slice('custom:'.length), {
          x: clamp(snapMm(drag.origCustomX + dxMm), 0, 150),
          y: clamp(snapMm(drag.origCustomY + dyMm), 0, 120)
        })
      );
    } else if (drag.kind === 'photo') {
      update({
        photoOffsetXmm: clamp(snapMm(drag.origPhotoOffsetX - dxMm), 0, 80),
        photoOffsetYmm: clamp(snapMm(drag.origPhotoOffsetY + dyMm), 0, 80)
      });
    } else if (drag.kind === 'logo') {
      update({
        logoOffsetXmm: clamp(snapMm(drag.origPhotoOffsetX + dxMm), -15, 15),
        logoOffsetYmm: clamp(snapMm(drag.origPhotoOffsetY + dyMm), -15, 15)
      });
    } else if (drag.kind === 'shape') {
      update(
        patchShape(id.slice('shape:'.length), {
          x: clamp(snapMm(drag.origShapeX + dxMm), 0, 300),
          y: clamp(snapMm(drag.origShapeY + dyMm), 0, 300)
        })
      );
    } else if (drag.kind === 'image') {
      update(
        patchImage(id.slice('image:'.length), {
          x: clamp(snapMm(drag.origShapeX + dxMm), 0, 300),
          y: clamp(snapMm(drag.origShapeY + dyMm), 0, 300)
        })
      );
    } else if (drag.kind === 'code') {
      setCodeDelta({ x: dxPx, y: dyPx });
    }
  };

  const endDrag = () => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === 'code' && drag.mode === 'move') {
      const rect = rects[drag.id];
      if (rect) {
        const cx = rect.x + rect.w / 2 + codeDelta.x;
        const cy = rect.y + rect.h / 2 + codeDelta.y;
        const fx = cx / cardW;
        const fy = cy / cardH;
        const zone =
          fx < 0.33 ? 'left' : fx > 0.66 ? 'right' : fy < 0.33 ? 'top' : fy > 0.7 ? 'bottom' : null;
        if (zone && zone !== template.codePosition) {
          if (!drag.committed) pushPast(drag.startSnapshot);
          update({ codePosition: zone });
        }
      }
      setCodeDelta({ x: 0, y: 0 });
    }
    setGuides({ v: false, h: false });
    dragRef.current = null;
  };

  const screenToMm = (clientX: number, clientY: number) => {
    const vp = viewportRef.current;
    if (!vp) return null;
    const r = vp.getBoundingClientRect();
    const x = (clientX - r.left - pan.x) / zoom / BASE;
    const y = (clientY - r.top - pan.y) / zoom / BASE;
    if (x < 0 || y < 0 || x > dims.widthMm || y > dims.heightMm) return null;
    return { x, y };
  };

  const findStrokeAt = (pt: { x: number; y: number }) => {
    const segDist = (
      p: { x: number; y: number },
      a: { x: number; y: number },
      b: { x: number; y: number }
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      const t = len2 > 0 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1) : 0;
      return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
    };
    let best: CardStroke | null = null;
    let bestDist = Infinity;
    for (const stroke of template.strokes ?? []) {
      if (!stroke.visible) continue;
      for (let i = 0; i < stroke.points.length - 1; i += 1) {
        const d = segDist(pt, stroke.points[i], stroke.points[i + 1]);
        if (d < bestDist) {
          bestDist = d;
          best = stroke;
        }
      }
    }
    return best && bestDist <= 3 ? best : null;
  };

  const eraseStrokeAt = (pt: { x: number; y: number }) => {
    const strokes = template.strokes ?? [];
    const segDist = (
      p: { x: number; y: number },
      a: { x: number; y: number },
      b: { x: number; y: number }
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      const t = len2 > 0 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1) : 0;
      return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
    };
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const stroke of strokes) {
      if (!stroke.visible) continue;
      for (let i = 0; i < stroke.points.length - 1; i += 1) {
        const d = segDist(pt, stroke.points[i], stroke.points[i + 1]);
        if (d < bestDist) {
          bestDist = d;
          bestId = stroke.id;
        }
      }
    }
    if (bestId && bestDist <= 3) commitUpdate({ strokes: strokes.filter((s) => s.id !== bestId) });
  };

  const captureViewport = (event: ReactPointerEvent) => {
    try {
      viewportRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Penangkapan gagal tidak fatal; handler tetap menerima move di area kanvas.
    }
  };

  const onViewportPointerDownCapture = (event: ReactPointerEvent) => {
    // Hanya mencatat penunjuk untuk pinch. Penangkapan pointer sengaja TIDAK
    // dilakukan di sini: menangkap semua sentuhan membuat klik tombol di
    // dalam kanvas (zoom, checkbox, isian warna) tertelan dan tidak berfungsi.
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };

  const onViewportPointerDown = (event: ReactPointerEvent) => {
    if (pointersRef.current.size >= 2) return;
    if (toolMode === 'marquee') {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      captureViewport(event);
      setMarquee({
        startX: event.clientX - rect.left,
        startY: event.clientY - rect.top,
        currentX: event.clientX - rect.left,
        currentY: event.clientY - rect.top
      });
      return;
    }
    if (toolMode === 'brush' || toolMode === 'pen') {
      const pt = screenToMm(event.clientX, event.clientY);
      if (pt) {
        captureViewport(event);
        drawingRef.current = { points: [pt], anchor: JSON.stringify(template) };
        setLivePoints([pt]);
      }
      return;
    }
    if (toolMode === 'eraser') {
      captureViewport(event);
      const pt = screenToMm(event.clientX, event.clientY);
      if (pt) eraseStrokeAt(pt);
      return;
    }
    if (toolMode === 'select') {
      const pt = screenToMm(event.clientX, event.clientY);
      const hit = pt ? findStrokeAt(pt) : null;
      if (hit) {
        strokeDragRef.current = {
          id: hit.id,
          startX: event.clientX,
          startY: event.clientY,
          origPoints: hit.points,
          anchor: JSON.stringify(template),
          committed: false
        };
        setSelectedIds([`stroke:${hit.id}`]);
        captureViewport(event);
        return;
      }
    }
    const target = event.target as HTMLElement;
    const onInteractive = target.closest?.('button, input, textarea, select, a, label') !== null;
    const isBackground =
      !onInteractive &&
      (target === viewportRef.current || target.dataset.canvasBg !== undefined || target.closest?.('[data-canvas-bg]') !== null);
    if (isBackground && !dragRef.current) {
      captureViewport(event);
      panDragRef.current = { startX: event.clientX, startY: event.clientY, origX: pan.x, origY: pan.y };
    }
  };

  const onViewportPointerMove = (event: ReactPointerEvent) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    const pts = [...pointersRef.current.values()];
    if (pts.length === 2) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (!pinchRef.current) {
        dragRef.current = null;
        setMarquee(null);
        const vp = viewportRef.current;
        const rect = vp?.getBoundingClientRect();
        if (!rect) return;
        pinchRef.current = {
          dist,
          zoom,
          worldX: (mid.x - rect.left - pan.x) / zoom,
          worldY: (mid.y - rect.top - pan.y) / zoom
        };
        return;
      }
      const nz = clamp((pinchRef.current.zoom * dist) / Math.max(1, pinchRef.current.dist), 0.2, 4);
      const vp = viewportRef.current;
      const rect = vp?.getBoundingClientRect();
      if (!rect) return;
      setZoom(nz);
      setPan(
        clampPan(
          {
            x: mid.x - rect.left - pinchRef.current.worldX * nz,
            y: mid.y - rect.top - pinchRef.current.worldY * nz
          },
          nz
        )
      );
      return;
    }
    if (nodeDragRef.current) {
      const nd = nodeDragRef.current;
      if (!nd.committed && (Math.abs(event.clientX - nd.startX) > 2 || Math.abs(event.clientY - nd.startY) > 2)) {
        nd.committed = true;
        pushPast(nd.anchor);
      }
      if (nd.committed) {
        const dx = (event.clientX - nd.startX) / zoom / BASE;
        const dy = (event.clientY - nd.startY) / zoom / BASE;
        const current = (template.paths ?? []).find((item) => item.id === nd.id);
        if (current) {
          update(
            patchPath(nd.id, {
              points: current.points.map((pt, idx) => {
                if (idx !== nd.index) return pt;
                if (nd.field === 'c1') return { ...pt, c1x: clamp(nd.origX + dx, -50, 350), c1y: clamp(nd.origY + dy, -50, 350) };
                if (nd.field === 'c2') return { ...pt, c2x: clamp(nd.origX + dx, -50, 350), c2y: clamp(nd.origY + dy, -50, 350) };
                return { ...pt, x: clamp(nd.origX + dx, 0, 300), y: clamp(nd.origY + dy, 0, 300) };
              })
            })
          );
        }
      }
      return;
    }
    if (marquee) {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMarquee({ ...marquee, currentX: event.clientX - rect.left, currentY: event.clientY - rect.top });
      return;
    }
    if (toolMode === 'eraser') {
      const pt = screenToMm(event.clientX, event.clientY);
      if (pt) eraseStrokeAt(pt);
      return;
    }
    if (drawingRef.current) {
      const pt = screenToMm(event.clientX, event.clientY);
      if (pt) {
        const pts = drawingRef.current.points;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.4) {
          pts.push(pt);
          setLivePoints([...pts]);
        }
      }
      return;
    }
    if (strokeDragRef.current) {
      const sd = strokeDragRef.current;
      if (!sd.committed && (Math.abs(event.clientX - sd.startX) > 2 || Math.abs(event.clientY - sd.startY) > 2)) {
        sd.committed = true;
        pushPast(sd.anchor);
      }
      if (sd.committed) {
        const dx = (event.clientX - sd.startX) / zoom / BASE;
        const dy = (event.clientY - sd.startY) / zoom / BASE;
        update(
          patchStroke(sd.id, {
            points: sd.origPoints.map((p) => ({ x: clamp(p.x + dx, 0, 300), y: clamp(p.y + dy, 0, 300) }))
          })
        );
      }
      return;
    }
    if (dragRef.current) {
      applyDragMove(event);
      return;
    }
    if (panDragRef.current) {
      setPan(
        clampPan(
          {
            x: panDragRef.current.origX + (event.clientX - panDragRef.current.startX),
            y: panDragRef.current.origY + (event.clientY - panDragRef.current.startY)
          },
          zoom
        )
      );
    }
  };

  const onViewportPointerUp = (event: ReactPointerEvent) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (marquee) {
      const rect = viewportRef.current?.getBoundingClientRect();
      const current = marquee;
      setMarquee(null);
      if (rect) {
        const toMmX = (px: number) => (px - pan.x) / zoom / BASE;
        const toMmY = (py: number) => (py - pan.y) / zoom / BASE;
        const endX = event.clientX - rect.left;
        const endY = event.clientY - rect.top;
        const x1 = Math.min(toMmX(current.startX), toMmX(endX));
        const x2 = Math.max(toMmX(current.startX), toMmX(endX));
        const y1 = Math.min(toMmY(current.startY), toMmY(endY));
        const y2 = Math.max(toMmY(current.startY), toMmY(endY));
        const hits = defs
          .filter((def) => def.visible && rects[def.id])
          .filter((def) => {
            const r = rects[def.id];
            const rx1 = r.x / BASE;
            const ry1 = r.y / BASE;
            const rx2 = (r.x + r.w) / BASE;
            const ry2 = (r.y + r.h) / BASE;
            return rx1 < x2 && rx2 > x1 && ry1 < y2 && ry2 > y1;
          })
          .map((def) => def.id);
        setSelectedIds(event.shiftKey ? [...new Set([...selectedIds, ...hits])] : hits);
        if (hits.length > 0) setTab('properti');
        return;
      }
    }
    if (drawingRef.current) {
      const drawing = drawingRef.current;
      drawingRef.current = null;
      setLivePoints([]);
      if (drawing.points.length >= 2) {
        pushPast(drawing.anchor);
        if (toolMode === 'pen') {
          const pathId = `path-${Date.now()}`;
          update({
            paths: [
              ...(template.paths ?? []),
              {
                id: pathId,
                points: drawing.points,
                closed: penClosed,
                smooth: penSmooth,
                fill: penFill,
                stroke: penColor,
                strokeWidth: penWidth,
                opacity: 1,
                visible: true,
                z: 60
              }
            ]
          });
          setSelectedIds([`path:${pathId}`]);
          setTab('properti');
        } else {
          const strokeId = `stroke-${Date.now()}`;
          update({
            strokes: [
              ...(template.strokes ?? []),
              { id: strokeId, points: drawing.points, color: brushColor, widthMm: brushWidth, opacity: 1, visible: true }
            ]
          });
          setSelectedIds([`stroke:${strokeId}`]);
        }
      }
    }
    nodeDragRef.current = null;
    strokeDragRef.current = null;
    endDrag();
    if (
      panDragRef.current &&
      toolMode === 'select' &&
      Math.hypot(event.clientX - panDragRef.current.startX, event.clientY - panDragRef.current.startY) < 5
    ) {
      setSelectedIds([]);
    }
    panDragRef.current = null;
  };

  const startInlineEdit = (id: string) => {
    setSelectedIds([id]);
    setInlineEdit({ id, anchor: JSON.stringify(template) });
    setTab('properti');
  };

  const handleDoubleClick = (id: string) => {
    const kind = kindOf(id);
    const rotation =
      kind === 'custom'
        ? ((template.customTexts ?? []).find((item) => `custom:${item.id}` === id)?.rotation ?? 0)
        : kind === 'text'
          ? (template.textStyles[id as CardTextElement]?.rotation ?? 0)
          : 0;
    const upright = Math.abs(normalizeAngle(rotation)) <= 1;
    if (upright && (kind === 'custom' || (kind === 'text' && ELEMENT_TEXT_FIELD[id as CardTextElement]))) startInlineEdit(id);
    else focusElementEditor(id);
  };

  const commitInlineEdit = () => {
    if (!inlineEdit) return;
    if (JSON.stringify(template) !== inlineEdit.anchor) pushPast(inlineEdit.anchor);
    setInlineEdit(null);
  };

  const cancelInlineEdit = () => {
    if (!inlineEdit) return;
    update(JSON.parse(inlineEdit.anchor) as CardTemplate);
    setInlineEdit(null);
  };

  const focusElementEditor = (id: string) => {
    setSelectedIds([id]);
    setTab('properti');
    requestAnimationFrame(() => {
      const el = document.getElementById(`editor-focus-${id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (el instanceof HTMLInputElement) el.focus();
    });
  };

  const defs: ObjDef[] = [
    {
      id: 'code',
      label: template.codeType === 'qr' ? 'QR Code' : 'Barcode',
      kind: 'code',
      visible: template.showCode,
      canToggle: true
    },
    { id: 'photo', label: 'Pas foto', kind: 'photo', visible: template.showPhoto, canToggle: true },
    { id: 'logo', label: 'Logo sekolah', kind: 'logo', visible: template.showLogo, canToggle: true },
    ...CARD_TEXT_ELEMENTS.map((element) => ({
      id: element.key,
      label: element.label,
      kind: 'text' as ObjKind,
      visible: elementVisible(template, element.key),
      canToggle: element.key !== 'footer'
    })),
    ...(template.customTexts ?? []).map((item) => ({
      id: `custom:${item.id}`,
      label: item.text.trim().slice(0, 24) || 'Teks bebas',
      kind: 'custom' as ObjKind,
      visible: item.visible,
      canToggle: true
    })),
    ...(template.shapes ?? []).map((shape, index) => ({
      id: `shape:${shape.id}`,
      label: `${SHAPE_LABELS[shape.type]} ${index + 1}`,
      kind: 'shape' as ObjKind,
      visible: shape.visible,
      canToggle: true
    })),
    ...(template.images ?? []).map((image, index) => ({
      id: `image:${image.id}`,
      label: `Gambar ${index + 1}`,
      kind: 'image' as ObjKind,
      visible: image.visible,
      canToggle: true
    })),
    ...(template.strokes ?? []).map((_stroke, index) => ({
      id: `stroke:${_stroke.id}`,
      label: `Goresan ${index + 1}`,
      kind: 'stroke' as ObjKind,
      visible: _stroke.visible,
      canToggle: true
    })),
    ...(template.paths ?? []).map((item, index) => ({
      id: `path:${item.id}`,
      label: `Jalur ${index + 1}`,
      kind: 'path' as ObjKind,
      visible: item.visible,
      canToggle: true
    }))
  ];
  const selectedDef = defs.find((def) => def.id === selected) ?? null;
  const selPathItem =
    selectedDef?.kind === 'path' ? (template.paths ?? []).find((item) => `path:${item.id}` === selectedDef.id) : undefined;

  const setObjectVisible = (def: ObjDef, visible: boolean) => {
    if (def.kind === 'custom') {
      commitUpdate(patchCustom(def.id.slice('custom:'.length), { visible }));
    } else if (def.kind === 'shape') {
      commitUpdate(patchShape(def.id.slice('shape:'.length), { visible }));
    } else if (def.kind === 'image') {
      commitUpdate(patchImage(def.id.slice('image:'.length), { visible }));
    } else if (def.kind === 'stroke') {
      commitUpdate(patchStroke(def.id.slice('stroke:'.length), { visible }));
    } else if (def.kind === 'path') {
      commitUpdate(patchPath(def.id.slice('path:'.length), { visible }));
    } else {
      commitUpdate(visibilityPatch(def.id, visible));
    }
  };

  const nudgeSelected = (dxMm: number, dyMm: number) => {
    if (side === 'back') return;
    const ids = (selectedIds.length > 0 ? selectedIds : selected ? [selected] : []).filter((id) => !locked.includes(id));
    if (ids.length === 0) return;
    let customs = template.customTexts ?? [];
    let shapes = template.shapes ?? [];
    let images = template.images ?? [];
    let paths = template.paths ?? [];
    let strokes = template.strokes ?? [];
    let textStyles = template.textStyles;
    const patch: Partial<CardTemplate> = {};
    let changed = false;
    for (const id of ids) {
      const kind = kindOf(id);
      if (kind === 'text') {
        changed = true;
        const eid = id as CardTextElement;
        const st = textStyles[eid];
        textStyles = {
          ...textStyles,
          [eid]: { ...st, offsetX: clamp(st.offsetX + dxMm, -80, 80), offsetY: clamp(st.offsetY + dyMm, -80, 80) }
        };
      } else if (kind === 'custom') {
        changed = true;
        const cid = id.slice('custom:'.length);
        customs = customs.map((ct) =>
          ct.id === cid ? { ...ct, x: clamp(ct.x + dxMm, 0, 150), y: clamp(ct.y + dyMm, 0, 120) } : ct
        );
      } else if (kind === 'shape') {
        changed = true;
        const sid = id.slice('shape:'.length);
        shapes = shapes.map((s) => (s.id === sid ? { ...s, x: clamp(s.x + dxMm, 0, 300), y: clamp(s.y + dyMm, 0, 300) } : s));
      } else if (kind === 'image') {
        const iid = id.slice('image:'.length);
        changed = true;
        images = images.map((im) => (im.id === iid ? { ...im, x: clamp(im.x + dxMm, 0, 300), y: clamp(im.y + dyMm, 0, 300) } : im));
      } else if (kind === 'path') {
        changed = true;
        const pid = id.slice('path:'.length);
        paths = paths.map((item) =>
          item.id === pid
            ? {
                ...item,
                points: item.points.map((pt) => ({
                  ...pt,
                  x: clamp(pt.x + dxMm, 0, 300),
                  y: clamp(pt.y + dyMm, 0, 300),
                  ...(pt.c1x !== undefined ? { c1x: clamp(pt.c1x + dxMm, -50, 350) } : {}),
                  ...(pt.c1y !== undefined ? { c1y: clamp(pt.c1y + dyMm, -50, 350) } : {}),
                  ...(pt.c2x !== undefined ? { c2x: clamp(pt.c2x + dxMm, -50, 350) } : {}),
                  ...(pt.c2y !== undefined ? { c2y: clamp(pt.c2y + dyMm, -50, 350) } : {})
                }))
              }
            : item
        );
      } else if (kind === 'stroke') {
        changed = true;
        const sid = id.slice('stroke:'.length);
        strokes = strokes.map((item) =>
          item.id === sid
            ? { ...item, points: item.points.map((pt) => ({ x: clamp(pt.x + dxMm, 0, 300), y: clamp(pt.y + dyMm, 0, 300) })) }
            : item
        );
      } else if (kind === 'photo') {
        changed = true;
        patch.photoOffsetXmm = clamp(template.photoOffsetXmm - dxMm, 0, 80);
        patch.photoOffsetYmm = clamp(template.photoOffsetYmm + dyMm, 0, 80);
      } else if (kind === 'logo') {
        changed = true;
        patch.logoOffsetXmm = clamp(template.logoOffsetXmm + dxMm, -15, 15);
        patch.logoOffsetYmm = clamp(template.logoOffsetYmm + dyMm, -15, 15);
      }
    }
    if (!changed) return;
    commitUpdate({ customTexts: customs, shapes, images, paths, strokes, textStyles, ...patch });
  };

  /** Balik horizontal/vertikal satu objek (foto, teks bebas, bentuk, gambar). */
  const flipSelected = (axis: 'x' | 'y') => {
    if (!selected || selectedIds.length !== 1) return;
    const kind = kindOf(selected);
    const key = axis === 'x' ? 'flipX' : 'flipY';
    if (kind === 'custom') {
      const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selected);
      if (ct) commitUpdate(patchCustom(ct.id, { [key]: !ct[key] } as Partial<CustomTextItem>));
    } else if (kind === 'shape') {
      const shape = (template.shapes ?? []).find((item) => `shape:${item.id}` === selected);
      if (shape) commitUpdate(patchShape(shape.id, { [key]: !shape[key] } as Partial<CardShapeItem>));
    } else if (kind === 'image') {
      const image = (template.images ?? []).find((item) => `image:${item.id}` === selected);
      if (image) commitUpdate(patchImage(image.id, { [key]: !image[key] } as Partial<CardImageItem>));
    } else if (kind === 'photo') {
      commitUpdate(axis === 'x' ? { photoFlipX: !template.photoFlipX } : { photoFlipY: !template.photoFlipY });
    }
  };

  /** Kembalikan rotasi dan pembalikan objek terpilih ke nilai awal (posisi/ukuran tetap). */
  const resetSelectedTransform = () => {
    if (!selected || selectedIds.length !== 1) return;
    const kind = kindOf(selected);
    if (kind === 'custom') {
      const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selected);
      if (ct) commitUpdate(patchCustom(ct.id, { rotation: 0, flipX: false, flipY: false }));
    } else if (kind === 'shape') {
      const shape = (template.shapes ?? []).find((item) => `shape:${item.id}` === selected);
      if (shape) commitUpdate(patchShape(shape.id, { rotation: 0, flipX: false, flipY: false }));
    } else if (kind === 'image') {
      const image = (template.images ?? []).find((item) => `image:${item.id}` === selected);
      if (image) commitUpdate(patchImage(image.id, { rotation: 0, flipX: false, flipY: false }));
    } else if (kind === 'photo') {
      commitUpdate({ photoRotation: 0, photoFlipX: false, photoFlipY: false });
    }
  };

  const groupSelectedObjects = () => {
    const grouped = groupTemplateObjects(template, selectedIds);
    if (!grouped) return;
    commitUpdate(grouped.patch);
    setSelectedIds(
      selectedIds.filter(
        (id) =>
          id.startsWith('custom:') ||
          id.startsWith('shape:') ||
          id.startsWith('image:') ||
          id.startsWith('stroke:') ||
          id.startsWith('path:')
      )
    );
  };

  const joinSelectedPaths = () => {
    const selected = selectedIds
      .map((id) => (template.paths ?? []).find((item) => `path:${item.id}` === id))
      .filter((item): item is CardPathItem => !!item);
    if (selected.length !== 2) return;
    const [first, second] = selected;
    commitUpdate({
      paths: (template.paths ?? [])
        .filter((item) => item.id !== second.id)
        .map((item) => (item.id === first.id ? { ...item, points: [...item.points, ...second.points] } : item))
    });
    setSelectedIds([`path:${first.id}`]);
  };

  const applyBooleanPath = async (operation: PathBooleanOperation) => {
    const sel = selectedIds
      .map((id) => (template.paths ?? []).find((item) => `path:${item.id}` === id))
      .filter((item): item is CardPathItem => !!item);
    if (sel.length !== 2 || !sel[0].closed || !sel[1].closed) return;
    try {
      const rings = await booleanPathRings(sel[0], sel[1], operation);
      if (rings.length === 0) {
        setEditorError('Hasil boolean kosong untuk pasangan jalur ini.');
        return;
      }
      const stamp = Date.now();
      const created = rings.map((points, i) => ({
        ...sel[0],
        id: `path-${stamp}-${i}`,
        points,
        closed: true,
        groupId: undefined
      }));
      commitUpdate({
        paths: [
          ...(template.paths ?? []).filter((item) => item.id !== sel[0].id && item.id !== sel[1].id),
          ...created
        ]
      });
      setSelectedIds(created.map((item) => `path:${item.id}`));
    } catch {
      setEditorError('Operasi boolean gagal dijalankan.');
    }
  };

  const ungroupSelectedObjects = () => {
    commitUpdate(ungroupTemplateObjects(template, selectedIds));
  };

  /** Salin objek terpilih ke clipboard internal editor; kembalikan true bila ada yang tersalin. */
  const copySelectedObjects = (cut = false): boolean => {
    if (selectedIds.length === 0) return false;
    const collected = collectTemplateObjects(template, selectedIds);
    if (
      !collected.customTexts.length &&
      !collected.shapes.length &&
      !collected.images.length &&
      !collected.strokes.length &&
      !collected.paths.length
    ) {
      return false;
    }
    clipboardRef.current = collected;
    if (cut) {
      commitUpdate(removeTemplateObjects(template, selectedIds));
      setSelectedIds([]);
    }
    return true;
  };

  const pasteCopiedObjects = () => {
    const clip = clipboardRef.current;
    if (!clip) return;
    const pasted = pasteTemplateObjects(template, clip);
    commitUpdate(pasted.patch);
    setSelectedIds(pasted.ids);
    setTab('properti');
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inField =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (inField) return;
      if (event.key === 'Escape') {
        setMarquee(null);
        setDialog(null);
        setSelectedIds([]);
        return;
      }
      if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() === 'k') {
          event.preventDefault();
          setDialog('search');
          setMenuOpen(false);
          return;
        }
        if (event.key === '+' || event.key === '=') {
          event.preventDefault();
          zoomCenter(1.2);
          return;
        }
        if (event.key === '-') {
          event.preventDefault();
          zoomCenter(0.8);
          return;
        }
        if (event.key === '0') {
          event.preventDefault();
          fitView();
          return;
        }
        if (event.key === '1') {
          event.preventDefault();
          setZoom(1);
          return;
        }
      }
      if (side !== 'back' && (event.ctrlKey || event.metaKey)) {
        const keyName = event.key.toLowerCase();
        if (keyName === 'a') {
          event.preventDefault();
          setSelectedIds(defs.filter((def) => def.visible && !locked.includes(def.id)).map((def) => def.id));
          return;
        }
        if (keyName === 'c') {
          if (copySelectedObjects(false)) event.preventDefault();
          return;
        }
        if (keyName === 'x') {
          if (copySelectedObjects(true)) event.preventDefault();
          return;
        }
        if (keyName === 'v') {
          if (clipboardRef.current) {
            event.preventDefault();
            pasteCopiedObjects();
          }
          return;
        }
        if (keyName === 'd') {
          if (copySelectedObjects(false)) {
            event.preventDefault();
            pasteCopiedObjects();
          }
          return;
        }
        if (keyName === 'g') {
          event.preventDefault();
          if (event.shiftKey) ungroupSelectedObjects();
          else groupSelectedObjects();
          return;
        }
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedIds.length > 0) {
        const hasDeletable = selectedIds.some(
          (id) =>
            id.startsWith('custom:') ||
            id.startsWith('shape:') ||
            id.startsWith('image:') ||
            id.startsWith('stroke:') ||
            id.startsWith('path:')
        );
        if (!hasDeletable) return;
        commitUpdate(removeTemplateObjects(template, selectedIds));
        setSelectedIds([]);
        return;
      }
      const step = event.altKey ? 0.1 : 1;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        nudgeSelected(-step, 0);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        nudgeSelected(step, 0);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        nudgeSelected(0, -step);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        nudgeSelected(0, step);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen().catch(() => {});
  };

  /** Putar seluruh kartu (termasuk semua objek) seperempat putaran; fitView otomatis menyesuaikan. */
  const rotateWholeCard = (turns: 1 | 3) => {
    commitUpdate(rotateCardTemplate(template, turns));
    setSelectedIds([]);
  };

  /** Beralih sisi kartu di kanvas; sisi belakang berlayout tetap sehingga seleksi objek dan kuas dinonaktifkan. */
  const switchSide = (next: 'front' | 'back') => {
    setSide(next);
    setSelectedIds([]);
    setInlineEdit(null);
    if (next === 'back') setToolMode('select');
  };

  const handleBackThemeImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setEditorError(null);
    setBgBusy(true);
    try {
      const dataUrl = await imageFileToDataUrl(file);
      const keepingOpacity = template.backBackgroundStyle === 'image' && template.backBackgroundImageDataUrl;
      commitUpdate({
        backBackgroundImageDataUrl: dataUrl,
        backBackgroundStyle: 'image',
        backBackgroundImageOpacity: keepingOpacity ? template.backBackgroundImageOpacity : 1
      });
    } catch (caught) {
      setEditorError(errorMessage(caught));
    } finally {
      setBgBusy(false);
    }
  };

  const toolBtn =
    'rounded-lg p-2 text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35';

  const renderFontControls = (
    family: CardFont,
    customStack: string,
    onFamily: (family: CardFont) => void,
    onCustom: (stack: string) => void,
    pickerKey = 'global'
  ) => {
    const open = fontPickerOpen === pickerKey;
    const query = fontQuery.trim().toLowerCase();
    const visibleGroups = FONT_GROUPS.map((group) => ({
      group,
      fonts: Object.entries(CARD_FONTS).filter(
        ([, font]) => font.group === group && (!query || font.label.toLowerCase().includes(query))
      )
    })).filter((entry) => entry.fonts.length > 0);
    return (
      <>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Font</p>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => {
              setFontPickerOpen(open ? null : pickerKey);
              setFontQuery('');
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-left shadow-sm transition hover:border-brand-300"
          >
            <span
              style={{ fontFamily: family === 'custom' ? customStack : CARD_FONTS[family].stack }}
              className="min-w-0 truncate text-[15px] text-slate-800"
            >
              {CARD_FONTS[family].label}
            </span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? 'rotate-180' : ''}`} aria-hidden />
          </button>
          {open && (
            <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-2">
                <TextInput value={fontQuery} onChange={(event) => setFontQuery(event.target.value)} placeholder="Cari font…" aria-label="Cari font" />
              </div>
              <div className="max-h-56 overflow-y-auto p-1">
                {visibleGroups.map(({ group, fonts }) => (
                  <div key={group}>
                    <p className="px-2 pb-0.5 pt-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">{group}</p>
                    {fonts.map(([key, font]) => {
                      const selected = key === family;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            onFamily(key as CardFont);
                            setFontPickerOpen(null);
                            setFontQuery('');
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                            selected ? 'bg-brand-50 ring-1 ring-brand-200' : 'hover:bg-slate-50'
                          }`}
                        >
                          <span
                            style={{ fontFamily: key === 'custom' ? customStack : font.stack }}
                            className="truncate text-[15px] text-slate-800"
                          >
                            {font.label}
                          </span>
                          {selected && <Check className="h-4 w-4 shrink-0 text-brand-700" aria-hidden />}
                        </button>
                      );
                    })}
                  </div>
                ))}
                {visibleGroups.length === 0 && <p className="px-2 py-2 text-xs text-slate-500">Font tidak ditemukan.</p>}
              </div>
            </div>
          )}
        </div>
        {family === 'custom' && (
          <Field label="Stack font sendiri">
            <TextInput
              value={customStack}
              onFocus={anchorHistory}
              onBlur={commitAnchored}
              onChange={(event) => onCustom(event.target.value)}
              placeholder="Verdana, Geneva, sans-serif"
              maxLength={200}
            />
          </Field>
        )}
      </>
    );
  };

  const numberRow = (
    label: string,
    value: number,
    onChange: (value: number) => void,
    min: number,
    max: number,
    step = 1
  ) => (
    <Field label={label}>
      <TextInput
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const parsed = Number(event.target.value);
          if (Number.isFinite(parsed)) onChange(parsed);
        }}
      />
    </Field>
  );

  const renderTextProps = (id: CardTextElement) => {
    const st = template.textStyles[id];
    const textField = ELEMENT_TEXT_FIELD[id];
    const textValue = textField ? String(template[textField] ?? '') : null;
    return (
      <div className="space-y-3">
        {textField && textValue !== null && (
          <Field label="Isi teks">
            <TextInput
              id={`editor-focus-${id}`}
              value={textValue}
              onFocus={anchorHistory}
              onBlur={commitAnchored}
              onChange={(event) => update({ [textField]: event.target.value } as Partial<CardTemplate>)}
              maxLength={600}
            />
          </Field>
        )}
        {renderFontControls(
          template.textFonts[id],
          template.textCustomFonts[id] ?? template.customFontStack,
          (family) => commitUpdate({ textFonts: { ...template.textFonts, [id]: family } }),
          (stack) =>
            update({ textCustomFonts: { ...template.textCustomFonts, [id]: stack } } as Partial<CardTemplate>),
          `text:${id}`
        )}
        <div className="grid grid-cols-2 gap-2">
          {numberRow('Ukuran font (0=auto)', st.fontSize, (v) => commitUpdate(patchTextStyle(id, { fontSize: clamp(v, 0, 72) })), 0, 72)}
          {numberRow('Rotasi (°)', st.rotation, (v) => commitUpdate(patchTextStyle(id, { rotation: normalizeAngle(v) })), -180, 180)}
          {numberRow('Geser X (mm)', st.offsetX, (v) => commitUpdate(patchTextStyle(id, { offsetX: clamp(v, -80, 80) })), -80, 80, 0.5)}
          {numberRow('Geser Y (mm)', st.offsetY, (v) => commitUpdate(patchTextStyle(id, { offsetY: clamp(v, -80, 80) })), -80, 80, 0.5)}
          {numberRow('Lebar area (mm, 0=penuh)', st.widthMm ?? 0, (v) => commitUpdate(patchTextStyle(id, { widthMm: clamp(v, 0, 180) })), 0, 180, 0.5)}
          {numberRow('Tinggi area (mm, 0=blok)', st.heightMm ?? 0, (v) => commitUpdate(patchTextStyle(id, { heightMm: clamp(v, 0, 180) })), 0, 180, 0.5)}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Huruf menyesuaikan dengan panjang teks dan luas area ini. Bagian yang tetap berlebih terpotong otomatis di batas kartu, tanpa mengubah ukuran kartu.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Perataan">
            <div className="flex gap-1" role="group" aria-label="Perataan teks">
              {([
                ['left', AlignLeft, 'Kiri'],
                ['center', AlignCenter, 'Tengah'],
                ['right', AlignRight, 'Kanan']
              ] as const).map(([align, Icon, label]) => (
                <button
                  key={align}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={st.align === align}
                  onClick={() => commitUpdate(patchTextStyle(id, { align }))}
                  className={`flex-1 rounded-lg px-2 py-2 ring-1 transition ${
                    st.align === align ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-brand-50'
                  }`}
                >
                  <Icon className="mx-auto h-4 w-4" aria-hidden />
                </button>
              ))}
            </div>
          </Field>
          <Field label="Warna">
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Warna teks"
                value={template.textColors[id]}
                onChange={(event) =>
                  commitUpdate({ textColors: { ...template.textColors, [id]: event.target.value } })
                }
                className="h-10 w-11 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              />
              <TextInput
                value={template.textColors[id]}
                spellCheck={false}
                maxLength={7}
                onFocus={anchorHistory}
                onBlur={commitAnchored}
                onChange={(event) =>
                  update({ textColors: { ...template.textColors, [id]: event.target.value } } as Partial<CardTemplate>)
                }
              />
            </div>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {numberRow('Letter spacing (em)', st.letterSpacing, (v) => commitUpdate(patchTextStyle(id, { letterSpacing: clamp(v, 0, 0.5) })), 0, 0.5, 0.01)}
          {numberRow('Line height', st.lineHeight, (v) => commitUpdate(patchTextStyle(id, { lineHeight: clamp(v, 0.8, 2.5) })), 0.8, 2.5, 0.05)}
        </div>
        <Field label={`Ukuran font geser ${st.fontSize > 0 ? `(${st.fontSize}px)` : '(otomatis)'}`}>
          <input
            type="range"
            min={0}
            max={72}
            step={1}
            value={st.fontSize}
            aria-label="Ukuran font"
            onPointerDown={anchorHistory}
            onPointerUp={commitAnchored}
            onChange={(event) => update(patchTextStyle(id, { fontSize: clamp(Number(event.target.value), 0, 72) }))}
            className="w-full accent-brand-600"
          />
        </Field>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Format teks">
          {([
            { label: 'B', title: 'Tebal', pressed: st.bold, cls: 'font-bold', apply: (v: boolean) => commitUpdate(patchTextStyle(id, { bold: v })) },
            { label: 'I', title: 'Miring', pressed: st.italic, cls: 'italic', apply: (v: boolean) => commitUpdate(patchTextStyle(id, { italic: v })) },
            { label: 'U', title: 'Garis bawah', pressed: st.underline, cls: 'underline', apply: (v: boolean) => commitUpdate(patchTextStyle(id, { underline: v })) },
            { label: 'AA', title: 'Huruf besar', pressed: st.uppercase, cls: '', apply: (v: boolean) => commitUpdate(patchTextStyle(id, { uppercase: v })) }
          ]).map((btn) => (
            <button
              key={btn.title}
              type="button"
              title={btn.title}
              aria-label={btn.title}
              aria-pressed={btn.pressed}
              onClick={() => btn.apply(!btn.pressed)}
              className={`min-w-9 rounded-lg px-2 py-1.5 text-sm ring-1 transition ${btn.cls} ${
                btn.pressed ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-brand-50'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <span className="ml-1 text-[11px] text-slate-500">Tebal · Miring · Garis bawah · Huruf besar</span>
        </div>
        <p className="text-xs text-slate-500">Geser objek langsung di kanvas untuk mengubah posisi. Seret kotak pojok untuk ukuran huruf, lingkaran atas untuk rotasi.</p>
      </div>
    );
  };

  const renderCustomProps = (ct: CustomTextItem) => (
    <div className="space-y-3">
      <Field label="Isi teks">
        <TextInput
          id={`editor-focus-custom:${ct.id}`}
          value={ct.text}
          onFocus={anchorHistory}
          onBlur={commitAnchored}
          onChange={(event) => update(patchCustom(ct.id, { text: event.target.value }))}
        />
      </Field>
      {renderFontControls(
        ct.font,
        ct.customFont,
        (family) => commitUpdate(patchCustom(ct.id, { font: family })),
        (stack) => update(patchCustom(ct.id, { customFont: stack })),
        `custom:${ct.id}`
      )}
      <div className="grid grid-cols-2 gap-2">
        {numberRow('Ukuran (px)', ct.fontSize, (v) => commitUpdate(patchCustom(ct.id, { fontSize: clamp(Math.round(v), 6, 72) })), 6, 72)}
        {numberRow('Rotasi (°)', ct.rotation, (v) => commitUpdate(patchCustom(ct.id, { rotation: normalizeAngle(v) })), -180, 180)}
        {numberRow('X (mm)', ct.x, (v) => commitUpdate(patchCustom(ct.id, { x: clamp(v, 0, 150) })), 0, 150, 0.5)}
        {numberRow('Y (mm)', ct.y, (v) => commitUpdate(patchCustom(ct.id, { y: clamp(v, 0, 120) })), 0, 120, 0.5)}
        {numberRow('Lebar kotak (mm, 0=auto)', ct.widthMm ?? 0, (v) => commitUpdate(patchCustom(ct.id, { widthMm: clamp(v, 0, 180) })), 0, 180, 0.5)}
        {numberRow('Tinggi kotak (mm, 0=auto)', ct.heightMm ?? 0, (v) => commitUpdate(patchCustom(ct.id, { heightMm: clamp(v, 0, 180) })), 0, 180, 0.5)}
      </div>
      <Field label={`Ukuran font geser (${ct.fontSize}px)`}>
        <input
          type="range"
          min={6}
          max={72}
          step={1}
          value={ct.fontSize}
          aria-label="Ukuran font teks bebas"
          onPointerDown={anchorHistory}
          onPointerUp={commitAnchored}
          onChange={(event) => update(patchCustom(ct.id, { fontSize: clamp(Math.round(Number(event.target.value)), 6, 72) }))}
          className="w-full accent-brand-600"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Perataan">
          <div className="flex gap-1" role="group" aria-label="Perataan teks bebas">
            {([
              ['left', AlignLeft, 'Kiri'],
              ['center', AlignCenter, 'Tengah'],
              ['right', AlignRight, 'Kanan']
            ] as const).map(([align, Icon, label]) => (
              <button
                key={align}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={ct.align === align}
                onClick={() => commitUpdate(patchCustom(ct.id, { align }))}
                className={`flex-1 rounded-lg px-2 py-2 ring-1 transition ${
                  ct.align === align ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-brand-50'
                }`}
              >
                <Icon className="mx-auto h-4 w-4" aria-hidden />
              </button>
            ))}
          </div>
        </Field>
        <Field label="Warna">
          <input
            type="color"
            aria-label="Warna teks bebas"
            value={ct.color}
            onChange={(event) => commitUpdate(patchCustom(ct.id, { color: event.target.value }))}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Format teks bebas">
        {([
          { label: 'B', title: 'Tebal', pressed: ct.bold, cls: 'font-bold', apply: (v: boolean) => commitUpdate(patchCustom(ct.id, { bold: v })) },
          { label: 'I', title: 'Miring', pressed: ct.italic, cls: 'italic', apply: (v: boolean) => commitUpdate(patchCustom(ct.id, { italic: v })) },
          { label: 'S', title: 'Coret', pressed: !!ct.strike, cls: 'line-through', apply: (v: boolean) => commitUpdate(patchCustom(ct.id, { strike: v })) },
          { label: 'V', title: 'Vertikal', pressed: !!ct.vertical, cls: '', apply: (v: boolean) => commitUpdate(patchCustom(ct.id, { vertical: v })) }
        ]).map((btn) => (
          <button
            key={btn.title}
            type="button"
            title={btn.title}
            aria-label={btn.title}
            aria-pressed={btn.pressed}
            onClick={() => btn.apply(!btn.pressed)}
            className={`min-w-9 rounded-lg px-2 py-1.5 text-sm ring-1 transition ${btn.cls} ${
              btn.pressed ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-brand-50'
            }`}
          >
            {btn.label}
          </button>
        ))}
        <label className="ml-1 flex items-center gap-1.5 text-sm text-slate-700">
          <input type="checkbox" checked={ct.visible} onChange={(e) => commitUpdate(patchCustom(ct.id, { visible: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tampil
        </label>
      </div>
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <p className="text-xs font-semibold text-slate-700">Efek teks</p>
        {(
          [
            ['Blur bayangan', 'shadowBlur', 0, 30, 0, 'px', 0.5],
            ['Geser bayangan X', 'shadowOffsetX', -20, 20, 2, 'px', 0.5],
            ['Geser bayangan Y', 'shadowOffsetY', -20, 20, 2, 'px', 0.5],
            ['Ketebalan outline', 'outlineWidth', 0, 6, 0, 'px', 0.5]
          ] as const
        ).map(([label, key, min, max, def, unit, step]) => (
          <label key={key} className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>{label}</span>
              <span className="text-slate-400">
                {ct[key] ?? def}
                {unit}
              </span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={ct[key] ?? def}
              aria-label={label}
              onPointerDown={anchorHistory}
              onPointerUp={commitAnchored}
              onChange={(event) =>
                update(patchCustom(ct.id, { [key]: Number(event.target.value) } as Partial<CustomTextItem>))
              }
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        ))}
        <Field label="Mode campuran teks (blend)">
          <SelectInput
            value={ct.blendMode ?? 'normal'}
            onChange={(event) => commitUpdate(patchCustom(ct.id, { blendMode: event.target.value as BlendMode }))}
          >
            {Object.entries(BLEND_MODES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Warna bayangan">
            <input
              type="color"
              aria-label="Warna bayangan teks"
              value={ct.shadowColor ?? '#000000'}
              onChange={(event) => commitUpdate(patchCustom(ct.id, { shadowColor: event.target.value }))}
              className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            />
          </Field>
          <Field label="Warna outline">
            <input
              type="color"
              aria-label="Warna outline teks"
              value={ct.outlineColor ?? '#000000'}
              onChange={(event) => commitUpdate(patchCustom(ct.id, { outlineColor: event.target.value }))}
              className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            />
          </Field>
        </div>
        <Field label="Latar teks">
          <input
            type="color"
            aria-label="Warna latar teks"
            value={ct.bgColor ?? '#fef3c7'}
            onChange={(event) => commitUpdate(patchCustom(ct.id, { bgColor: event.target.value }))}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
        </Field>
        {ct.bgColor && (
          <Button variant="secondary" onClick={() => commitUpdate(patchCustom(ct.id, { bgColor: undefined }))}>
            Tanpa latar
          </Button>
        )}
      </div>
    </div>
  );

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const blob = await portraitFileToBlob(file);
      const client = requireSupabase();
      const path = `students/${sample.student.id}.jpg`;
      const { error: uploadError } = await client.storage
        .from(SCHOOL_ASSETS_BUCKET)
        .upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (uploadError) throw new Error(errorMessage(uploadError));
      const { error: updateError } = await client
        .from('students')
        .update({ photo_path: path })
        .eq('id', sample.student.id);
      if (updateError) throw new Error(errorMessage(updateError));
      onPhotoUploaded?.();
    } catch (caught) {
      setPhotoError(errorMessage(caught));
    } finally {
      setPhotoBusy(false);
    }
  };

  const renderLogoProps = () => (
    <div className="space-y-3">
      {numberRow('Ukuran logo (mm)', template.logoWidthMm, (v) => commitUpdate({ logoWidthMm: clamp(v, 3, 25) }), 3, 25, 0.5)}
      {numberRow('Geser X (mm)', template.logoOffsetXmm, (v) => commitUpdate({ logoOffsetXmm: clamp(v, -15, 15) }), -15, 15, 0.5)}
      {numberRow('Geser Y (mm)', template.logoOffsetYmm, (v) => commitUpdate({ logoOffsetYmm: clamp(v, -15, 15) }), -15, 15, 0.5)}
      {numberRow('Rotasi (°)', template.logoRotation, (v) => commitUpdate({ logoRotation: normalizeAngle(v) }), -180, 180)}
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={template.showLogo} onChange={(e) => commitUpdate({ showLogo: e.target.checked })} className="h-4 w-4 accent-brand-700" /> Tampilkan logo
      </label>
      <Button
        variant="secondary"
        onClick={() => commitUpdate({ logoWidthMm: 6, logoOffsetXmm: 0, logoOffsetYmm: 0, logoRotation: 0 })}
      >
        Atur ulang posisi logo
      </Button>
      <p className="text-xs text-slate-500">Seret logo di kanvas untuk memindah; sudut untuk ukuran; lingkaran atas untuk rotasi.</p>
    </div>
  );

  const renderPhotoProps = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {numberRow('Lebar foto (mm)', template.photoWidthMm, (v) => commitUpdate({ photoWidthMm: clamp(v, 8, 60) }), 8, 60, 0.5)}
        {numberRow('Rotasi (°)', template.photoRotation, (v) => commitUpdate({ photoRotation: normalizeAngle(v) }), -180, 180)}
        {numberRow('Dari kanan (mm)', template.photoOffsetXmm, (v) => commitUpdate({ photoOffsetXmm: clamp(v, 0, 80) }), 0, 80, 0.5)}
        {numberRow('Dari atas (mm)', template.photoOffsetYmm, (v) => commitUpdate({ photoOffsetYmm: clamp(v, 0, 80) }), 0, 80, 0.5)}
      </div>
      <Field label="Bentuk foto">
        <SelectInput
          value={template.photoShape}
          onChange={(event) => commitUpdate({ photoShape: event.target.value as typeof template.photoShape })}
        >
          <option value="rounded">Kotak membulat</option>
          <option value="circle">Lingkaran</option>
          <option value="square">Kotak</option>
          <option value="arch">Lengkung atas (arch)</option>
          <option value="hexagon">Segi enam</option>
          <option value="diamond">Berlian</option>
        </SelectInput>
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={template.photoBorder} onChange={(e) => commitUpdate({ photoBorder: e.target.checked })} className="h-4 w-4 accent-brand-700" /> Tampilkan bingkai foto
      </label>
      <Field label="Mode campuran foto (blend)">
        <SelectInput
          value={template.photoBlendMode ?? 'normal'}
          onChange={(event) => commitUpdate({ photoBlendMode: event.target.value as BlendMode })}
        >
          {Object.entries(BLEND_MODES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field
        label={`Input foto siswa${sample.student.full_name ? ` — ${sample.student.full_name}` : ''}`}
        hint="Unggah/ganti pas foto langsung dari sini (otomatis dikompres & tersimpan ke data siswa)."
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Unggah pas foto siswa"
          onChange={(event) => void handlePhotoUpload(event)}
          disabled={photoBusy}
          className="w-full text-xs text-slate-600 file:mr-2 file:min-h-9 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:text-sm file:font-semibold file:text-white disabled:opacity-50"
        />
        {photoBusy && <span className="mt-1 block text-xs text-slate-500">Mengunggah foto…</span>}
        {photoError && <span className="mt-1 block text-xs font-medium text-rose-600">{photoError}</span>}
      </Field>
      <p className="text-xs text-slate-500">Seret foto di kanvas untuk memindah, seret sudut kanan bawah untuk ukuran, lingkaran atas untuk rotasi.</p>
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <p className="text-xs font-semibold text-slate-700">Geser isi foto (crop)</p>
        {(
          [
            ['Geser foto X', 'photoCropX'],
            ['Geser foto Y', 'photoCropY']
          ] as const
        ).map(([label, key]) => (
          <label key={key} className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>{label}</span>
              <span className="text-slate-400">{Math.round(template[key])}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={template[key]}
              aria-label={label}
              onPointerDown={anchorHistory}
              onPointerUp={commitAnchored}
              onChange={(event) => update({ [key]: Number(event.target.value) } as Partial<CardTemplate>)}
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        ))}
        <Button variant="secondary" onClick={() => commitUpdate({ photoCropX: 50, photoCropY: 50 })}>
          Tengahkan crop
        </Button>
      </div>
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <p className="text-xs font-semibold text-slate-700">Filter foto</p>
        {(
          [
            ['Kecerahan', 'photoBrightness', 50, 200, '%'],
            ['Kontras', 'photoContrast', 50, 200, '%'],
            ['Saturasi', 'photoSaturation', 0, 200, '%'],
            ['Blur', 'photoBlur', 0, 20, 'px'],
            ['Abu-abu', 'photoGrayscale', 0, 100, '%'],
            ['Opacity', 'photoOpacity', 5, 100, '%']
          ] as const
        ).map(([label, key, min, max, unit]) => {
          const display = key === 'photoOpacity' ? Math.round(template.photoOpacity * 100) : template[key];
          return (
            <label key={key} className="block text-xs font-medium text-slate-600">
              <span className="flex justify-between">
                <span>{label}</span>
                <span className="text-slate-400">
                  {display}
                  {unit}
                </span>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={key === 'photoBlur' ? 0.5 : 1}
                value={display}
                aria-label={label}
                onPointerDown={anchorHistory}
                onPointerUp={commitAnchored}
                onChange={(event) => {
                  const v = Number(event.target.value);
                  update({ [key]: key === 'photoOpacity' ? v / 100 : v } as Partial<CardTemplate>);
                }}
                className="mt-1 w-full accent-brand-600"
              />
            </label>
          );
        })}
        <Button
          variant="secondary"
          onClick={() =>
            commitUpdate({
              photoBrightness: 100,
              photoContrast: 100,
              photoSaturation: 100,
              photoBlur: 0,
              photoGrayscale: 0,
              photoOpacity: 1
            })
          }
        >
          Reset filter
        </Button>
      </div>
    </div>
  );

  const renderCodeProps = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Jenis kode">
          <SelectInput value={template.codeType} onChange={(e) => commitUpdate({ codeType: e.target.value as typeof template.codeType })}>
            <option value="qr">QR Code</option>
            <option value="barcode">Barcode</option>
          </SelectInput>
        </Field>
        <Field label="Posisi kode">
          <SelectInput value={template.codePosition} onChange={(e) => commitUpdate({ codePosition: e.target.value as typeof template.codePosition })}>
            <option value="auto">Otomatis</option>
            <option value="left">Kiri</option>
            <option value="right">Kanan</option>
            <option value="top">Atas</option>
            <option value="bottom">Bawah</option>
          </SelectInput>
        </Field>
        <Field label="Ukuran kode">
          <SelectInput value={template.codeSizing} onChange={(e) => commitUpdate({ codeSizing: e.target.value as typeof template.codeSizing })}>
            <option value="auto">Otomatis</option>
            <option value="fixed">Manual</option>
          </SelectInput>
        </Field>
        <Field label="Koreksi QR">
          <SelectInput value={template.qrErrorCorrection} onChange={(e) => commitUpdate({ qrErrorCorrection: e.target.value as typeof template.qrErrorCorrection })}>
            <option value="L">L · rendah</option>
            <option value="M">M · sedang</option>
            <option value="Q">Q · tinggi</option>
            <option value="H">H · sangat tinggi</option>
          </SelectInput>
        </Field>
      </div>
      {template.codeType === 'barcode' && (
        <Field label="Format barcode" hint="EAN/UPC hanya menerima angka; bila isi kode tidak valid, teks kode ditampilkan sebagai pengganti.">
          <SelectInput
            value={template.barcodeFormat ?? 'CODE128'}
            onChange={(e) => commitUpdate({ barcodeFormat: e.target.value as CardTemplate['barcodeFormat'] })}
          >
            <option value="CODE128">Code 128</option>
            <option value="CODE39">Code 39</option>
            <option value="EAN13">EAN-13</option>
            <option value="EAN8">EAN-8</option>
            <option value="UPC">UPC</option>
            <option value="CODE93">Code 93</option>
            <option value="CODABAR">Codabar</option>
          </SelectInput>
        </Field>
      )}
      {template.codeType === 'qr' && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={!!template.qrLogoEnabled}
            onChange={(e) =>
              commitUpdate({
                qrLogoEnabled: e.target.checked,
                qrErrorCorrection: e.target.checked ? 'H' : template.qrErrorCorrection
              })
            }
            className="h-4 w-4 accent-brand-700"
          />{' '}
          Logo sekolah di tengah QR (koreksi otomatis ke H)
        </label>
      )}
      {template.codeSizing === 'fixed' &&
        numberRow('Ukuran manual (px)', template.qrSize, (v) => commitUpdate({ qrSize: clamp(Math.round(v), 16, 300) }), 16, 300)}
      <p className="text-xs text-slate-500">Seret QR/barcode di kanvas ke kiri, kanan, atas, atau bawah kartu untuk mengubah posisinya. Isi kode tidak pernah berubah.</p>
    </div>
  );

  type AlignKind = 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom';

  const alignSelected = (align: AlignKind) => {
    if (!selected) return;
    const kind = kindOf(selected);
    if (kind === 'custom') {
      const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selected);
      const r = rects[selected];
      if (!ct || !r) return;
      const wMm = r.w / BASE;
      const hMm = r.h / BASE;
      const x =
        align === 'left' ? 0 : align === 'centerH' ? (dims.widthMm - wMm) / 2 : align === 'right' ? dims.widthMm - wMm : ct.x;
      const y =
        align === 'top' ? 0 : align === 'centerV' ? (dims.heightMm - hMm) / 2 : align === 'bottom' ? dims.heightMm - hMm : ct.y;
      commitUpdate(patchCustom(ct.id, { x: clamp(snapMm(x), 0, 150), y: clamp(snapMm(y), 0, 120) }));
    } else if (kind === 'shape') {
      const shape = (template.shapes ?? []).find((item) => `shape:${item.id}` === selected);
      if (!shape) return;
      const x =
        align === 'left'
          ? 0
          : align === 'centerH'
            ? (dims.widthMm - shape.widthMm) / 2
            : align === 'right'
              ? dims.widthMm - shape.widthMm
              : shape.x;
      const y =
        align === 'top'
          ? 0
          : align === 'centerV'
            ? (dims.heightMm - shape.heightMm) / 2
            : align === 'bottom'
              ? dims.heightMm - shape.heightMm
              : shape.y;
      commitUpdate(patchShape(shape.id, { x: clamp(snapMm(x), 0, 300), y: clamp(snapMm(y), 0, 300) }));
    } else if (kind === 'photo') {
      const w = template.photoWidthMm;
      const h = (w * 4) / 3;
      const patch: Partial<CardTemplate> = {};
      if (align === 'left') patch.photoOffsetXmm = clamp(snapMm(dims.widthMm - w), 0, 80);
      if (align === 'centerH') patch.photoOffsetXmm = clamp(snapMm((dims.widthMm - w) / 2), 0, 80);
      if (align === 'right') patch.photoOffsetXmm = 0;
      if (align === 'top') patch.photoOffsetYmm = 0;
      if (align === 'centerV') patch.photoOffsetYmm = clamp(snapMm((dims.heightMm - h) / 2), 0, 80);
      if (align === 'bottom') patch.photoOffsetYmm = clamp(snapMm(dims.heightMm - h), 0, 80);
      commitUpdate(patch);
    } else if (kind === 'image') {
      const image = (template.images ?? []).find((item) => `image:${item.id}` === selected);
      if (!image) return;
      const x =
        align === 'left'
          ? 0
          : align === 'centerH'
            ? (dims.widthMm - image.widthMm) / 2
            : align === 'right'
              ? dims.widthMm - image.widthMm
              : image.x;
      const y =
        align === 'top'
          ? 0
          : align === 'centerV'
            ? (dims.heightMm - image.heightMm) / 2
            : align === 'bottom'
              ? dims.heightMm - image.heightMm
              : image.y;
      commitUpdate(patchImage(image.id, { x: clamp(snapMm(x), 0, 300), y: clamp(snapMm(y), 0, 300) }));
    }
  };

  const distributeSelected = (axis: 'x' | 'y') => {
    interface DistItem {
      key: string;
      kind: ObjKind;
      refId: string;
      center: number;
      size: number;
    }
    const items: DistItem[] = [];
    for (const id of selectedIds) {
      const kind = kindOf(id);
      if (kind === 'custom') {
        const ct = (template.customTexts ?? []).find((item) => item.id === id.slice('custom:'.length));
        const r = rects[id];
        if (ct && r) {
          items.push({
            key: id,
            kind,
            refId: ct.id,
            center: axis === 'x' ? ct.x + r.w / BASE / 2 : ct.y + r.h / BASE / 2,
            size: axis === 'x' ? r.w / BASE : r.h / BASE
          });
        }
      } else if (kind === 'shape') {
        const shape = (template.shapes ?? []).find((item) => item.id === id.slice('shape:'.length));
        if (shape) {
          items.push({
            key: id,
            kind,
            refId: shape.id,
            center: axis === 'x' ? shape.x + shape.widthMm / 2 : shape.y + shape.heightMm / 2,
            size: axis === 'x' ? shape.widthMm : shape.heightMm
          });
        }
      } else if (kind === 'image') {
        const image = (template.images ?? []).find((item) => item.id === id.slice('image:'.length));
        if (image) {
          items.push({
            key: id,
            kind,
            refId: image.id,
            center: axis === 'x' ? image.x + image.widthMm / 2 : image.y + image.heightMm / 2,
            size: axis === 'x' ? image.widthMm : image.heightMm
          });
        }
      } else if (kind === 'photo') {
        const pw = template.photoWidthMm;
        const ph = (pw * 4) / 3;
        const left = dims.widthMm - template.photoOffsetXmm - pw;
        items.push({
          key: id,
          kind,
          refId: 'photo',
          center: axis === 'x' ? left + pw / 2 : template.photoOffsetYmm + ph / 2,
          size: axis === 'x' ? pw : ph
        });
      }
    }
    if (items.length < 3) return;
    items.sort((a, b) => a.center - b.center);
    const first = items[0].center;
    const last = items[items.length - 1].center;
    const step = (last - first) / (items.length - 1);
    const positions = new Map(items.map((item, index) => [item.key, first + step * index - item.size / 2]));
    commitUpdate({
      customTexts: (template.customTexts ?? []).map((ct) => {
        const pos = positions.get(`custom:${ct.id}`);
        if (pos === undefined) return ct;
        return axis === 'x'
          ? { ...ct, x: clamp(snapMm(pos), 0, 150) }
          : { ...ct, y: clamp(snapMm(pos), 0, 120) };
      }),
      shapes: (template.shapes ?? []).map((shape) => {
        const pos = positions.get(`shape:${shape.id}`);
        if (pos === undefined) return shape;
        return axis === 'x'
          ? { ...shape, x: clamp(snapMm(pos), 0, 300) }
          : { ...shape, y: clamp(snapMm(pos), 0, 300) };
      }),
      images: (template.images ?? []).map((image) => {
        const pos = positions.get(`image:${image.id}`);
        if (pos === undefined) return image;
        return axis === 'x'
          ? { ...image, x: clamp(snapMm(pos), 0, 300) }
          : { ...image, y: clamp(snapMm(pos), 0, 300) };
      }),
      ...(positions.get('photo') !== undefined
        ? axis === 'x'
          ? { photoOffsetXmm: clamp(snapMm(dims.widthMm - (positions.get('photo') as number) - template.photoWidthMm), 0, 80) }
          : { photoOffsetYmm: clamp(snapMm(positions.get('photo') as number), 0, 80) }
        : {})
    });
  };

  // Rotasi sensor: masuk editor berarti kunci orientasi manual dilepas (auto),
  // kunci layar browser dibuka bila tersedia, dan kanvas me-refit saat perangkat berputar.
  useEffect(() => {
    const stored = loadDisplaySettings();
    if (stored.orientation !== 'auto') {
      saveDisplaySettings({ device: stored.device, orientation: 'auto' });
    }
    try {
      screen.orientation?.unlock?.();
    } catch {
      // Tidak semua browser mendukung unlock; tidak fatal.
    }
    let wasLandscape = window.innerWidth >= window.innerHeight;
    let refitTimer: number | null = null;
    const onResize = () => {
      const nowLandscape = window.innerWidth >= window.innerHeight;
      if (nowLandscape === wasLandscape) return;
      wasLandscape = nowLandscape;
      if (refitTimer != null) window.clearTimeout(refitTimer);
      refitTimer = window.setTimeout(() => fitView(), 150);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      if (refitTimer != null) window.clearTimeout(refitTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [fitView]);

  /** Kontrol efek objek (bayangan & pendaran) untuk bentuk dan gambar. */
  const renderObjectEffects = (
    item: ObjectFxFields,
    onField: (key: string, value: number | string, commit: boolean) => void
  ) => (
    <div className="space-y-2 border-t border-slate-100 pt-3">
      <p className="text-xs font-semibold text-slate-700">Efek objek</p>
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['Normal', { fxShadowBlur: 0, fxGlowBlur: 0 }],
            ['Bayangan lembut', { fxShadowBlur: 2, fxShadowOffsetX: 1, fxShadowOffsetY: 2, fxGlowBlur: 0 }],
            ['Neon', { fxGlowBlur: 6, fxGlowColor: '#2563eb', fxShadowBlur: 0 }],
            ['Timbul', { fxShadowBlur: 1, fxShadowOffsetX: 2, fxShadowOffsetY: 2, fxShadowColor: '#ffffff', fxGlowBlur: 0 }]
          ] as Array<[string, Partial<ObjectFxFields>]>
        ).map(([label, preset]) => (
          <button
            key={label}
            type="button"
            onClick={() => Object.entries(preset).forEach(([key, value]) => onField(key, value as number | string, true))}
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold ring-1 transition ${
              Object.entries(preset).every(([key, value]) => item[key as keyof ObjectFxFields] === value)
                ? 'bg-brand-600 text-white ring-brand-600'
                : 'bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {(
        [
          ['Blur bayangan', 'fxShadowBlur', 0, 10, 0],
          ['Geser bayangan X', 'fxShadowOffsetX', -10, 10, 0],
          ['Geser bayangan Y', 'fxShadowOffsetY', -10, 10, 0],
          ['Blur pendaran', 'fxGlowBlur', 0, 15, 0]
        ] as const
      ).map(([label, key, min, max, def]) => (
        <label key={key} className="block text-xs font-medium text-slate-600">
          <span className="flex justify-between">
            <span>{label}</span>
            <span className="text-slate-400">
              {item[key] ?? def} mm
            </span>
          </span>
          <input
            type="range"
            min={min}
            max={max}
            step={0.5}
            value={item[key] ?? def}
            aria-label={label}
            onPointerDown={anchorHistory}
            onPointerUp={commitAnchored}
            onChange={(event) => onField(key, Number(event.target.value), false)}
            className="mt-1 w-full accent-brand-600"
          />
        </label>
      ))}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Warna bayangan">
          <input
            type="color"
            aria-label="Warna bayangan objek"
            value={item.fxShadowColor ?? '#000000'}
            onChange={(event) => onField('fxShadowColor', event.target.value, true)}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
        </Field>
        <Field label="Warna pendaran">
          <input
            type="color"
            aria-label="Warna pendaran objek"
            value={item.fxGlowColor ?? '#2563eb'}
            onChange={(event) => onField('fxGlowColor', event.target.value, true)}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
        </Field>
      </div>
      <Field label="Mode campuran (blend)">
        <SelectInput
          value={item.blendMode ?? 'normal'}
          onChange={(event) => onField('blendMode', event.target.value, true)}
        >
          {Object.entries(BLEND_MODES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectInput>
      </Field>
    </div>
  );

  const renderPathProps = (path: CardPathItem) => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Warna garis">
          <input
            type="color"
            aria-label="Warna garis jalur"
            value={path.stroke}
            onChange={(e) => commitUpdate(patchPath(path.id, { stroke: e.target.value }))}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
        </Field>
        <Field label="Warna isi">
          <input
            type="color"
            aria-label="Warna isi jalur"
            value={path.fill}
            onChange={(e) => commitUpdate(patchPath(path.id, { fill: e.target.value }))}
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {numberRow('Ketebalan (mm)', path.strokeWidth, (v) => commitUpdate(patchPath(path.id, { strokeWidth: clamp(v, 0, 12) })), 0, 12, 0.5)}
        {numberRow('Opacity (%)', Math.round(path.opacity * 100), (v) => commitUpdate(patchPath(path.id, { opacity: clamp(v, 5, 100) / 100 })), 5, 100)}
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-slate-700">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={!!path.closed} onChange={(e) => commitUpdate(patchPath(path.id, { closed: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tertutup
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={!!path.smooth} onChange={(e) => commitUpdate(patchPath(path.id, { smooth: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Halus
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={!!path.bezier} onChange={(e) => commitUpdate(patchPath(path.id, { bezier: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Bezier
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={path.visible} onChange={(e) => commitUpdate(patchPath(path.id, { visible: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tampil
        </label>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">
          Simpul ({path.points.length}) — seret titik di kanvas atau edit angka
        </p>
        <div className="space-y-1.5">
          {path.points.map((pt, idx) => (
            <div
              key={idx}
              onClick={() => setSelectedNodeIndex(idx)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-1 ${
                selectedNodeIndex === idx ? 'bg-brand-50 ring-1 ring-brand-200' : ''
              }`}
            >
              <span className="w-16 shrink-0 text-[11px] font-semibold text-slate-600">Simpul {idx + 1}</span>
              {numberRow(`X simpul ${idx + 1}`, pt.x, (v) =>
                commitUpdate(
                  patchPath(path.id, {
                    points: path.points.map((p, i) => (i === idx ? { ...p, x: clamp(v, 0, 300) } : p))
                  })
                ), 0, 300, 0.5)}
              {numberRow(`Y simpul ${idx + 1}`, pt.y, (v) =>
                commitUpdate(
                  patchPath(path.id, {
                    points: path.points.map((p, i) => (i === idx ? { ...p, y: clamp(v, 0, 300) } : p))
                  })
                ), 0, 300, 0.5)}
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Button
            variant="secondary"
            onClick={() => {
              const insertAt = selectedNodeIndex != null && selectedNodeIndex < path.points.length ? selectedNodeIndex : path.points.length - 1;
              const a = path.points[insertAt];
              const b = path.points[Math.min(insertAt + 1, path.points.length - 1)];
              const mid =
                insertAt + 1 < path.points.length
                  ? { x: clamp((a.x + b.x) / 2, 0, 300), y: clamp((a.y + b.y) / 2, 0, 300) }
                  : { x: clamp(a.x + 5, 0, 300), y: clamp(a.y + 5, 0, 300) };
              const points = [...path.points.slice(0, insertAt + 1), mid, ...path.points.slice(insertAt + 1)];
              commitUpdate(patchPath(path.id, { points }));
              setSelectedNodeIndex(insertAt + 1);
            }}
          >
            Tambah simpul
          </Button>
          <Button
            variant="secondary"
            disabled={path.points.length <= 2 || selectedNodeIndex == null}
            onClick={() => {
              if (selectedNodeIndex == null) return;
              commitUpdate(patchPath(path.id, { points: path.points.filter((_, i) => i !== selectedNodeIndex) }));
              setSelectedNodeIndex(null);
            }}
          >
            Hapus simpul
          </Button>
          <Button
            variant="secondary"
            onClick={() => commitUpdate(patchPath(path.id, { points: [...path.points].reverse() }))}
          >
            Balik arah
          </Button>
          <Button
            variant="secondary"
            onClick={() => commitUpdate(patchPath(path.id, { points: simplifyPathPoints(path.points, 1) }))}
          >
            Sederhanakan
          </Button>
        </div>
      </div>
      {renderObjectEffects(path, (key, value, useCommit) => {
        const patch = patchPath(path.id, { [key]: value } as Partial<CardPathItem>);
        if (useCommit) commitUpdate(patch);
        else update(patch);
      })}
    </div>
  );

  const renderShapeProps = (shape: CardShapeItem) => (
    <div className="space-y-3">
      <Field label="Bentuk">
        <SelectInput
          value={shape.type}
          onChange={(event) => commitUpdate(patchShape(shape.id, { type: event.target.value as CardShapeType }))}
        >
          <option value="rect">Persegi</option>
          <option value="circle">Lingkaran</option>
          <option value="ellipse">Elips</option>
          <option value="line">Garis</option>
          <option value="arrow">Panah</option>
          <option value="triangle">Segitiga</option>
          <option value="diamond">Berlian</option>
          <option value="heart">Hati</option>
          <option value="hexagon">Segi enam</option>
          <option value="octagon">Segi delapan</option>
          <option value="polygon">Poligon</option>
          <option value="star">Bintang</option>
          <option value="callout">Balon teks</option>
          <option value="blob">Gumpal organik</option>
          <option value="wave">Ombak</option>
          <option value="arc">Pelangi</option>
          <option value="ribbon">Pita</option>
          <option value="burst">Segel bintang</option>
          <option value="cloud">Awan</option>
          <option value="leaf">Daun</option>
          <option value="flower">Bunga</option>
          <option value="shield">Perisai</option>
          <option value="moon">Bulan sabit</option>
          <option value="lightning">Petir</option>
          <option value="crown">Mahkota</option>
          <option value="cube">Kubus 3D</option>
          <option value="sphere">Bola 3D</option>
          <option value="pyramid">Piramida 3D</option>
        </SelectInput>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {numberRow('X (mm)', shape.x, (v) => commitUpdate(patchShape(shape.id, { x: clamp(v, 0, 300) })), 0, 300, 0.5)}
        {numberRow('Y (mm)', shape.y, (v) => commitUpdate(patchShape(shape.id, { y: clamp(v, 0, 300) })), 0, 300, 0.5)}
        {numberRow('Lebar (mm)', shape.widthMm, (v) => commitUpdate(patchShape(shape.id, { widthMm: clamp(v, 2, 200) })), 2, 200, 0.5)}
        {numberRow('Tinggi (mm)', shape.heightMm, (v) => commitUpdate(patchShape(shape.id, { heightMm: clamp(v, 2, 200) })), 2, 200, 0.5)}
        {numberRow('Rotasi (°)', shape.rotation, (v) => commitUpdate(patchShape(shape.id, { rotation: normalizeAngle(v) })), -180, 180)}
        {(shape.type === 'polygon' || shape.type === 'star') &&
          numberRow(
            shape.type === 'star' ? 'Jumlah sudut bintang' : 'Jumlah sisi',
            shape.sides ?? 5,
            (v) => commitUpdate(patchShape(shape.id, { sides: clamp(Math.round(v), 3, 12) })),
            3,
            12
          )}
        {numberRow('Ketebalan garis (px)', shape.strokeWidth, (v) => commitUpdate(patchShape(shape.id, { strokeWidth: clamp(v, 0, 12) })), 0, 12, 0.5)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Isi (fill)">
          <input type="color" aria-label="Warna isi bentuk" value={shape.fill} onChange={(e) => commitUpdate(patchShape(shape.id, { fill: e.target.value }))} className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
        </Field>
        <Field label="Garis tepi">
          <input type="color" aria-label="Warna garis bentuk" value={shape.stroke} onChange={(e) => commitUpdate(patchShape(shape.id, { stroke: e.target.value }))} className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
        </Field>
      </div>
      <label className="block text-xs font-medium text-slate-600">
        <span className="flex justify-between">
          <span>Opacity</span>
          <span className="text-slate-400">{Math.round(shape.opacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={5}
          max={100}
          value={Math.round(shape.opacity * 100)}
          onPointerDown={anchorHistory}
          onPointerUp={commitAnchored}
          onChange={(e) => update(patchShape(shape.id, { opacity: Number(e.target.value) / 100 }))}
          className="mt-1 w-full accent-brand-600"
          aria-label="Opacity bentuk"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={shape.visible} onChange={(e) => commitUpdate(patchShape(shape.id, { visible: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tampil
      </label>
      {renderObjectEffects(shape, (key, value, useCommit) => {
        const patch = patchShape(shape.id, { [key]: value } as Partial<CardShapeItem>);
        if (useCommit) commitUpdate(patch);
        else update(patch);
      })}
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => duplicateShape(shape)}>
          <Copy className="h-4 w-4" aria-hidden /> Duplikat
        </Button>
        <Button
          variant="secondary"
          className="text-rose-700 hover:bg-rose-50"
          onClick={() => {
            commitUpdate({ shapes: (template.shapes ?? []).filter((item) => item.id !== shape.id) });
            setSelectedIds([]);
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden /> Hapus
        </Button>
      </div>
    </div>
  );

  const loadLabImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
      img.src = src;
    });

  /** Kanvas kerja mask (maks 640 px): putih semua, lalu mask tersimpan digambar di atasnya. */
  const ensureLabCanvas = async (item: CardImageItem): Promise<HTMLCanvasElement | null> => {
    if (labCanvasRef.current && labSourceRef.current === item.dataUrl) return labCanvasRef.current;
    try {
      const img =
        labImageRef.current && labSourceRef.current === item.dataUrl
          ? labImageRef.current
          : await loadLabImage(item.dataUrl);
      labImageRef.current = img;
      labSourceRef.current = item.dataUrl;
      const scale = Math.min(1, 640 / Math.max(1, Math.max(img.naturalWidth, img.naturalHeight)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (item.maskDataUrl) {
        try {
          const existing = await loadLabImage(item.maskDataUrl);
          ctx.drawImage(existing, 0, 0, canvas.width, canvas.height);
        } catch {
          // Mask lama tidak terbaca; mulai dari kanvas putih.
        }
      }
      labCanvasRef.current = canvas;
      return canvas;
    } catch {
      return null;
    }
  };

  const labHexToRgb = (hex: string) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return { r: 255, g: 255, b: 255 };
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  };

  /** Kunci warna: hitung mask baru dari gambar berdasarkan jarak warna ke warna kunci. */
  const applyChromaKey = async (item: CardImageItem) => {
    const canvas = await ensureLabCanvas(item);
    const img = labImageRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const src = document.createElement('canvas');
    src.width = canvas.width;
    src.height = canvas.height;
    const sctx = src.getContext('2d');
    if (!sctx) return;
    sctx.drawImage(img, 0, 0, src.width, src.height);
    const px = sctx.getImageData(0, 0, src.width, src.height).data;
    const key = labHexToRgb(labKeyColor);
    const tol = (labTolerance / 100) * 320;
    const band = Math.max(1, labFeather * 4);
    const out = ctx.createImageData(canvas.width, canvas.height);
    const op = out.data;
    for (let i = 0; i < px.length; i += 4) {
      const dr = px[i] - key.r;
      const dg = px[i + 1] - key.g;
      const db = px[i + 2] - key.b;
      const d = Math.sqrt(dr * dr + dg * dg + db * db);
      let visible = d <= tol ? 0 : d >= tol + band ? 1 : (d - tol) / band;
      if (labInvert) visible = 1 - visible;
      // CSS mask membaca kanal ALFA: putih dengan alfa = tingkat tampak.
      op[i] = 255;
      op[i + 1] = 255;
      op[i + 2] = 255;
      op[i + 3] = Math.round(visible * 255);
    }
    ctx.putImageData(out, 0, 0);
    setLabMaskPreview(canvas.toDataURL('image/png'));
  };

  const labPointFor = (target: HTMLCanvasElement, event: ReactPointerEvent) => {
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: ((event.clientX - r.left) / r.width) * target.width,
      y: ((event.clientY - r.top) / r.height) * target.height,
      scale: target.width / r.width
    };
  };

  const drawMaskStamp = (target: HTMLCanvasElement, x: number, y: number, radius: number, gray: number) => {
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const erase = gray === 0;
    ctx.save();
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, erase ? 'rgba(0,0,0,1)' : 'rgba(255,255,255,1)');
    g.addColorStop(1, erase ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawTintStamp = (target: HTMLCanvasElement, x: number, y: number, radius: number) => {
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const col = labBrush === 'erase' ? '239,68,68' : '34,197,94';
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${col},0.55)`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  const sampleLabColor = async (item: CardImageItem, event: ReactPointerEvent) => {
    const canvas = await ensureLabCanvas(item);
    const img = labImageRef.current;
    const overlay = brushCanvasRef.current;
    if (!canvas || !img || !overlay) return;
    const r = overlay.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = (event.clientX - r.left) / r.width;
    const ny = (event.clientY - r.top) / r.height;
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, img.naturalWidth);
    tmp.height = Math.max(1, img.naturalHeight);
    const tctx = tmp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(img, 0, 0);
    const px = tctx.getImageData(
      clamp(Math.floor(nx * tmp.width), 0, tmp.width - 1),
      clamp(Math.floor(ny * tmp.height), 0, tmp.height - 1),
      1,
      1
    ).data;
    setLabKeyColor(`#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
    setLabPicking(false);
  };

  const ensureRetouchCanvas = async (item: CardImageItem): Promise<HTMLCanvasElement | null> => {
    if (retouchCanvasRef.current && retouchSourceRef.current === item.dataUrl) return retouchCanvasRef.current;
    try {
      const img = await loadLabImage(item.dataUrl);
      const scale = Math.min(1, 1000 / Math.max(1, Math.max(img.naturalWidth, img.naturalHeight)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      retouchCanvasRef.current = canvas;
      retouchSourceRef.current = item.dataUrl;
      return canvas;
    } catch {
      return null;
    }
  };

  const stampRetouch = (
    canvas: HTMLCanvasElement,
    pt: { x: number; y: number; scale: number },
    cloneDrag: { stampX: number; stampY: number; srcX: number; srcY: number } | null
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx || retouchBrush === 'off') return;
    const radius = Math.max(2, (retouchBrushSize / 2) * pt.scale);
    const x0 = Math.max(0, Math.floor(pt.x - radius));
    const y0 = Math.max(0, Math.floor(pt.y - radius));
    const x1 = Math.min(canvas.width, Math.ceil(pt.x + radius));
    const y1 = Math.min(canvas.height, Math.ceil(pt.y + radius));
    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    const region = ctx.getImageData(x0, y0, w, h);
    let processed: Uint8ClampedArray;
    if (retouchBrush === 'dodge') processed = adjustBrightnessPixels(region.data, 1.22);
    else if (retouchBrush === 'burn') processed = adjustBrightnessPixels(region.data, 0.78);
    else if (retouchBrush === 'blur') processed = blurPixels(region.data, w, h, 2);
    else if (retouchBrush === 'sharpen') processed = sharpenPixels(region.data, w, h, 1);
    else {
      const offX = cloneDrag ? cloneDrag.srcX - cloneDrag.stampX : -60;
      const offY = cloneDrag ? cloneDrag.srcY - cloneDrag.stampY : -60;
      const sx = Math.max(0, Math.min(canvas.width - w, Math.round(x0 + offX)));
      const sy = Math.max(0, Math.min(canvas.height - h, Math.round(y0 + offY)));
      const src = ctx.getImageData(sx, sy, w, h).data;
      processed = retouchBrush === 'heal' ? blurPixels(src, w, h, 1) : new Uint8ClampedArray(src);
    }
    const out = new Uint8ClampedArray(region.data);
    for (let yy = 0; yy < h; yy += 1) {
      for (let xx = 0; xx < w; xx += 1) {
        const dx = x0 + xx + 0.5 - pt.x;
        const dy = y0 + yy + 0.5 - pt.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= radius) continue;
        const falloff = 1 - dist / radius;
        const a = falloff * falloff * 0.9;
        const i = (yy * w + xx) * 4;
        out[i] = region.data[i] * (1 - a) + processed[i] * a;
        out[i + 1] = region.data[i + 1] * (1 - a) + processed[i + 1] * a;
        out[i + 2] = region.data[i + 2] * (1 - a) + processed[i + 2] * a;
      }
    }
    region.data.set(out);
    ctx.putImageData(region, x0, y0);
  };

  const applyRetouch = (image: CardImageItem) => {
    const canvas = retouchCanvasRef.current;
    if (!canvas) return;
    const out = canvas.toDataURL('image/jpeg', 0.92);
    retouchSourceRef.current = out;
    commitUpdate(patchImage(image.id, { dataUrl: out }));
  };

  const labPointerDown = async (item: CardImageItem, event: ReactPointerEvent) => {
    if (retouchBrush !== 'off') {
      const canvas = await ensureRetouchCanvas(item);
      const overlay = brushCanvasRef.current;
      if (!canvas || !overlay) return;
      if (overlay.width !== canvas.width || overlay.height !== canvas.height) {
        overlay.width = canvas.width;
        overlay.height = canvas.height;
      }
      const pt = labPointFor(overlay, event);
      if (!pt) return;
      if ((retouchBrush === 'clone' || retouchBrush === 'heal') && clonePicking) {
        setCloneSource({ x: pt.x, y: pt.y });
        setClonePicking(false);
        return;
      }
      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      } catch {
        // Penangkapan tidak tersedia; gerakan tetap tercatat di dalam pratinjau.
      }
      if (retouchBrush === 'clone' || retouchBrush === 'heal') {
        const src = cloneSource ?? { x: pt.x - 60, y: pt.y - 60 };
        if (!cloneSource) setCloneSource(src);
        cloneDragRef.current = { stampX: pt.x, stampY: pt.y, srcX: src.x, srcY: src.y };
      }
      labDrawingRef.current = true;
      stampRetouch(canvas, pt, cloneDragRef.current);
      drawTintStamp(overlay, pt.x, pt.y, (retouchBrushSize / 2) * pt.scale);
      return;
    }
    if (labPicking) {
      await sampleLabColor(item, event);
      return;
    }
    if (labBrush === 'off') return;
    const canvas = await ensureLabCanvas(item);
    const overlay = brushCanvasRef.current;
    if (!canvas || !overlay) return;
    if (overlay.width !== canvas.width || overlay.height !== canvas.height) {
      overlay.width = canvas.width;
      overlay.height = canvas.height;
    }
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // Penangkapan tidak tersedia; gerakan tetap tercatat selama di dalam area pratinjau.
    }
    labDrawingRef.current = true;
    const pt = labPointFor(overlay, event);
    if (!pt) return;
    drawMaskStamp(canvas, pt.x, pt.y, (labBrushSize / 2) * pt.scale, labBrush === 'erase' ? 0 : 255);
    drawTintStamp(overlay, pt.x, pt.y, (labBrushSize / 2) * pt.scale);
  };

  const labPointerMove = (event: ReactPointerEvent) => {
    if (retouchBrush !== 'off') {
      if (!labDrawingRef.current) return;
      const canvas = retouchCanvasRef.current;
      const overlay = brushCanvasRef.current;
      if (!canvas || !overlay) return;
      const pt = labPointFor(overlay, event);
      if (!pt) return;
      stampRetouch(canvas, pt, cloneDragRef.current);
      drawTintStamp(overlay, pt.x, pt.y, (retouchBrushSize / 2) * pt.scale);
      return;
    }
    if (!labDrawingRef.current || labBrush === 'off') return;
    const canvas = labCanvasRef.current;
    const overlay = brushCanvasRef.current;
    if (!canvas || !overlay) return;
    const pt = labPointFor(overlay, event);
    if (!pt) return;
    drawMaskStamp(canvas, pt.x, pt.y, (labBrushSize / 2) * pt.scale, labBrush === 'erase' ? 0 : 255);
    drawTintStamp(overlay, pt.x, pt.y, (labBrushSize / 2) * pt.scale);
  };

  const labPointerUp = () => {
    if (!labDrawingRef.current) return;
    labDrawingRef.current = false;
    const overlay = brushCanvasRef.current;
    if (overlay) overlay.getContext('2d')?.clearRect(0, 0, overlay.width, overlay.height);
    if (retouchBrush !== 'off') {
      const rc = retouchCanvasRef.current;
      if (rc) setRetouchPreview(rc.toDataURL('image/jpeg', 0.92));
      return;
    }
    const canvas = labCanvasRef.current;
    if (canvas) setLabMaskPreview(canvas.toDataURL('image/png'));
  };

  const applyLabMask = async (item: CardImageItem) => {
    const canvas = await ensureLabCanvas(item);
    if (!canvas) return;
    commitUpdate(
      patchImage(item.id, { maskDataUrl: canvas.toDataURL('image/png'), maskEnabled: true })
    );
  };

  const renderImageLab = (image: CardImageItem) => (
    <div className="space-y-2 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
      <p className="text-xs font-semibold text-slate-700">Background Lab</p>
      <div
        className="relative overflow-hidden rounded-lg ring-1 ring-slate-200"
        style={{
          backgroundImage: 'conic-gradient(#cbd5e1 25%, #f8fafc 0 50%, #cbd5e1 0 75%, #f8fafc 0)',
          backgroundSize: '16px 16px',
          touchAction: labBrush !== 'off' || labPicking || retouchBrush !== 'off' || clonePicking ? 'none' : 'auto'
        }}
        onPointerDown={(event) => void labPointerDown(image, event)}
        onPointerMove={labPointerMove}
        onPointerUp={labPointerUp}
      >
        <img
          src={retouchPreview ?? image.dataUrl}
          alt=""
          draggable={false}
          className="block w-full"
          style={
            labMaskPreview
              ? {
                  WebkitMaskImage: `url(${labMaskPreview})`,
                  maskImage: `url(${labMaskPreview})`,
                  WebkitMaskSize: '100% 100%',
                  maskSize: '100% 100%'
                }
              : undefined
          }
        />
        <canvas ref={brushCanvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">
        Mask non-destruktif — gambar asli tidak diubah dan perubahan bisa di-undo. Kunci warna menghitung ulang
        mask dari gambar; kuas dipakai untuk merapikan sesudahnya.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={labKeyColor}
          onChange={(event) => setLabKeyColor(event.target.value)}
          className="h-8 w-12 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
          aria-label="Warna kunci latar"
        />
        <span className="text-[11px] font-semibold text-slate-600">{labKeyColor}</span>
        <button
          type="button"
          onClick={() => setLabPicking((value) => !value)}
          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ring-1 transition ${
            labPicking
              ? 'bg-brand-600 text-white ring-brand-600'
              : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'
          }`}
        >
          Pipet: klik gambar
        </button>
      </div>
      <label className="block text-xs font-medium text-slate-600">
        <span className="flex justify-between">
          <span>Toleransi warna</span>
          <span className="text-slate-400">{labTolerance}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={labTolerance}
          aria-label="Toleransi warna kunci"
          onChange={(event) => setLabTolerance(Number(event.target.value))}
          className="mt-1 w-full accent-brand-600"
        />
      </label>
      <label className="block text-xs font-medium text-slate-600">
        <span className="flex justify-between">
          <span>Tepi lembut (feather)</span>
          <span className="text-slate-400">{labFeather}px</span>
        </span>
        <input
          type="range"
          min={0}
          max={20}
          value={labFeather}
          aria-label="Feather tepi mask"
          onChange={(event) => setLabFeather(Number(event.target.value))}
          className="mt-1 w-full accent-brand-600"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={labInvert}
          onChange={(event) => setLabInvert(event.target.checked)}
          className="h-4 w-4 accent-brand-700"
        />{' '}
        Balik pilihan (hapus selain warna kunci)
      </label>
      <Button variant="secondary" className="w-full" onClick={() => void applyChromaKey(image)}>
        Terapkan kunci warna
      </Button>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Kuas mask</p>
        <div className="flex gap-1.5">
          {(
            [
              ['off', 'Mati'],
              ['erase', 'Hapus latar'],
              ['restore', 'Pulihkan']
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => { setLabBrush(mode); setRetouchBrush('off'); }}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold ring-1 transition ${
                labBrush === mode
                  ? 'bg-brand-600 text-white ring-brand-600'
                  : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {labBrush !== 'off' && (
          <>
            <label className="mt-2 block text-xs font-medium text-slate-600">
              <span className="flex justify-between">
                <span>Ukuran kuas</span>
                <span className="text-slate-400">{labBrushSize}px</span>
              </span>
              <input
                type="range"
                min={6}
                max={80}
                value={labBrushSize}
                aria-label="Ukuran kuas mask"
                onChange={(event) => setLabBrushSize(Number(event.target.value))}
                className="mt-1 w-full accent-brand-600"
              />
            </label>
            <p className="text-[11px] text-slate-500">Lukis di gambar untuk {labBrush === 'erase' ? 'menghapus' : 'memulihkan'} latar.</p>
          </>
        )}
      </div>
      <Button variant="primary" className="w-full" onClick={() => void applyLabMask(image)} disabled={!labMaskPreview}>
        Terapkan mask ke kartu
      </Button>
      <Button variant="secondary" className="w-full" onClick={() => void extractLabPalette(image)}>
        Ambil palet warna dari gambar
      </Button>
      {labPalette.length > 0 && (
        <>
          <div className="flex gap-1.5">
            {labPalette.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                aria-label={`Terapkan warna ${hex} sebagai aksen`}
                onClick={() => commitUpdate({ accentColor: hex })}
                className="h-7 flex-1 rounded-md ring-1 ring-slate-300 transition hover:ring-brand-500"
                style={{ background: hex }}
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-500">Klik warna untuk menerapkannya sebagai aksen kartu.</p>
        </>
      )}
      <div className="space-y-2 border-t border-slate-200 pt-2">
        <p className="text-xs font-semibold text-slate-700">Kuas sentuhan foto</p>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['off', 'Mati'],
              ['dodge', 'Terang'],
              ['burn', 'Gelap'],
              ['blur', 'Blur'],
              ['sharpen', 'Tajam'],
              ['clone', 'Klona'],
              ['heal', 'Sembuhkan']
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setRetouchBrush(mode);
                if (mode !== 'off') setLabBrush('off');
              }}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold ring-1 transition ${
                retouchBrush === mode
                  ? 'bg-brand-600 text-white ring-brand-600'
                  : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {retouchBrush !== 'off' && (
          <>
            <label className="block text-xs font-medium text-slate-600">
              <span className="flex justify-between">
                <span>Ukuran kuas sentuhan</span>
                <span className="text-slate-400">{retouchBrushSize}px</span>
              </span>
              <input
                type="range"
                min={6}
                max={80}
                value={retouchBrushSize}
                aria-label="Ukuran kuas sentuhan"
                onChange={(event) => setRetouchBrushSize(Number(event.target.value))}
                className="mt-1 w-full accent-brand-600"
              />
            </label>
            {(retouchBrush === 'clone' || retouchBrush === 'heal') && (
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => setClonePicking((value) => !value)}>
                  {clonePicking ? 'Klik gambar untuk sumber…' : 'Atur sumber klona'}
                </Button>
                {cloneSource && <span className="text-[11px] text-slate-500">Sumber klona aktif</span>}
              </div>
            )}
            <p className="text-[11px] text-slate-500">
              Lukis di gambar untuk menyentuh foto; hasil belum tersimpan sampai diterapkan.
            </p>
          </>
        )}
        <Button variant="primary" className="w-full" disabled={!retouchPreview} onClick={() => applyRetouch(image)}>
          Terapkan sentuhan ke kartu
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={!!image.maskEnabled}
            disabled={!image.maskDataUrl}
            onChange={(event) => commitUpdate(patchImage(image.id, { maskEnabled: event.target.checked }))}
            className="h-4 w-4 accent-brand-700"
          />{' '}
          Mask aktif
        </label>
        {image.maskDataUrl && (
          <button
            type="button"
            onClick={() => {
              commitUpdate(patchImage(image.id, { maskDataUrl: undefined, maskEnabled: false }));
              setLabMaskPreview(null);
              labCanvasRef.current = null;
              labSourceRef.current = '';
            }}
            className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
          >
            Hapus mask
          </button>
        )}
      </div>
    </div>
  );

  const toggleSmartLink = (image: CardImageItem) => {
    if (image.assetId) {
      commitUpdate(patchImage(image.id, { assetId: undefined }));
      return;
    }
    const assetId = `asset-${Date.now()}`;
    commitUpdate({
      linkedAssets: [
        ...(template.linkedAssets ?? []),
        { id: assetId, label: 'Aset gambar', dataUrl: image.dataUrl }
      ],
      images: (template.images ?? []).map((item) => (item.id === image.id ? { ...item, assetId } : item))
    });
  };

  const handleSmartAssetReplace = async (image: CardImageItem, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !image.assetId) return;
    try {
      const dataUrl = await imageFileToDataUrl(file);
      commitUpdate({
        linkedAssets: (template.linkedAssets ?? []).map((asset) =>
          asset.id === image.assetId ? { ...asset, dataUrl } : asset
        )
      });
    } catch (caught) {
      setEditorError(errorMessage(caught));
    }
  };

  const retouchImage = async (image: CardImageItem, operation: ImageRetouchOperation) => {
    if (retouchBusy) return;
    setRetouchBusy(true);
    setEditorError(null);
    try {
      const out = await processImageDataUrl(image.dataUrl, operation);
      commitUpdate(patchImage(image.id, { dataUrl: out }));
    } catch (caught) {
      setEditorError(errorMessage(caught));
    } finally {
      setRetouchBusy(false);
    }
  };

  const extractLabPalette = async (image: CardImageItem) => {
    try {
      const img = await loadLabImage(image.dataUrl);
      const scale = Math.min(1, 120 / Math.max(1, Math.max(img.naturalWidth, img.naturalHeight)));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      setLabPalette(extractPalette(ctx.getImageData(0, 0, c.width, c.height).data, 6));
    } catch {
      setEditorError('Palet tidak dapat diambil dari gambar ini.');
    }
  };

  const renderImageProps = (image: CardImageItem) => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {numberRow('X (mm)', image.x, (v) => commitUpdate(patchImage(image.id, { x: clamp(v, 0, 300) })), 0, 300, 0.5)}
        {numberRow('Y (mm)', image.y, (v) => commitUpdate(patchImage(image.id, { y: clamp(v, 0, 300) })), 0, 300, 0.5)}
        {numberRow('Lebar (mm)', image.widthMm, (v) => commitUpdate(patchImage(image.id, { widthMm: clamp(v, 2, 200) })), 2, 200, 0.5)}
        {numberRow('Tinggi (mm)', image.heightMm, (v) => commitUpdate(patchImage(image.id, { heightMm: clamp(v, 2, 200) })), 2, 200, 0.5)}
        {numberRow('Rotasi (°)', image.rotation, (v) => commitUpdate(patchImage(image.id, { rotation: normalizeAngle(v) })), -180, 180)}
      </div>
      <label className="block text-xs font-medium text-slate-600">
        <span className="flex justify-between">
          <span>Opacity</span>
          <span className="text-slate-400">{Math.round(image.opacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={5}
          max={100}
          value={Math.round(image.opacity * 100)}
          aria-label="Opacity gambar"
          onPointerDown={anchorHistory}
          onPointerUp={commitAnchored}
          onChange={(event) => update(patchImage(image.id, { opacity: Number(event.target.value) / 100 }))}
          className="mt-1 w-full accent-brand-600"
        />
      </label>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-700">Geser isi gambar (crop)</p>
        {(
          [
            ['Geser isi X', 'cropX'],
            ['Geser isi Y', 'cropY']
          ] as const
        ).map(([label, key]) => (
          <label key={key} className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>{label}</span>
              <span className="text-slate-400">{Math.round(image[key])}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={image[key]}
              aria-label={label}
              onPointerDown={anchorHistory}
              onPointerUp={commitAnchored}
              onChange={(event) => update(patchImage(image.id, { [key]: Number(event.target.value) } as Partial<CardImageItem>))}
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        ))}
        <Button variant="secondary" onClick={() => commitUpdate(patchImage(image.id, { cropX: 50, cropY: 50 }))}>
          Tengahkan crop
        </Button>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-700">Filter & penyesuaian gambar</p>
        <div className="flex flex-wrap gap-1.5">
          {CARD_IMAGE_FILTER_PRESETS.map((preset) => {
            const active = Object.entries(preset.patch).every(
              ([key, value]) => (image as unknown as Record<string, unknown>)[key] === value
            );
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => commitUpdate(patchImage(image.id, { ...preset.patch }))}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold ring-1 transition ${
                  active
                    ? 'bg-brand-600 text-white ring-brand-600'
                    : 'bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        {(
          [
            ['Kecerahan', 'brightness', 50, 200, 100, '%', 1],
            ['Kontras', 'contrast', 50, 200, 100, '%', 1],
            ['Saturasi', 'saturation', 0, 200, 100, '%', 1],
            ['Abu-abu', 'grayscale', 0, 100, 0, '%', 1],
            ['Sepia', 'sepia', 0, 100, 0, '%', 1],
            ['Blur', 'blur', 0, 20, 0, ' px', 0.5],
            ['Balik warna', 'invert', 0, 100, 0, '%', 1],
            ['Putar hue', 'hueRotate', -180, 180, 0, '°', 1]
          ] as const
        ).map(([label, key, min, max, def, unit, step]) => (
          <label key={key} className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>{label}</span>
              <span className="text-slate-400">
                {image[key] ?? def}
                {unit}
              </span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={image[key] ?? def}
              aria-label={label}
              onPointerDown={anchorHistory}
              onPointerUp={commitAnchored}
              onChange={(event) =>
                update(patchImage(image.id, { [key]: Number(event.target.value) } as Partial<CardImageItem>))
              }
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        ))}
      </div>
      {renderImageLab(image)}
      {renderObjectEffects(image, (key, value, useCommit) => {
        const patch = patchImage(image.id, { [key]: value } as Partial<CardImageItem>);
        if (useCommit) commitUpdate(patch);
        else update(patch);
      })}
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={image.border} onChange={(e) => commitUpdate(patchImage(image.id, { border: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Bingkai gambar
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={image.visible} onChange={(e) => commitUpdate(patchImage(image.id, { visible: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tampil
      </label>
      <Field label="Ganti gambar">
        <input
          type="file"
          accept="image/*"
          aria-label="Ganti gambar objek"
          onChange={(event) => void handleReplaceImage(image.id, event)}
          className="w-full text-xs text-slate-600 file:mr-2 file:min-h-9 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:text-sm file:font-semibold file:text-white"
        />
      </Field>
      <div className="space-y-2 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
        <p className="text-xs font-semibold text-slate-700">Smart object (aset tertaut)</p>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={!!image.assetId}
            onChange={() => toggleSmartLink(image)}
            className="h-4 w-4 accent-brand-700"
          />{' '}
          Tautkan sebagai aset bersama
        </label>
        {image.assetId && (
          <>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Semua gambar yang menunjuk aset ini berubah bersamaan bila aset diperbarui.
            </p>
            <input
              ref={smartAssetInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleSmartAssetReplace(image, event)}
              aria-label="Perbarui aset tertaut"
            />
            <Button variant="secondary" className="w-full" onClick={() => smartAssetInputRef.current?.click()}>
              Perbarui aset di semua salinan…
            </Button>
          </>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-700">Sentuhan foto</p>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ['redeye', 'Perbaiki mata merah'],
              ['skin', 'Haluskan kulit'],
              ['sharpen', 'Tajamkan'],
              ['denoise', 'Kurangi noise']
            ] as Array<[ImageRetouchOperation, string]>
          ).map(([op, label]) => (
            <Button key={op} variant="secondary" disabled={retouchBusy} onClick={() => void retouchImage(image, op)}>
              {label}
            </Button>
          ))}
        </div>
        {retouchBusy && <p className="text-xs text-slate-500">Memproses foto…</p>}
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => duplicateImage(image)}>
          <Copy className="h-4 w-4" aria-hidden /> Duplikat
        </Button>
        <Button
          variant="secondary"
          className="text-rose-700 hover:bg-rose-50"
          onClick={() => {
            commitUpdate({ images: (template.images ?? []).filter((item) => item.id !== image.id) });
            setSelectedIds([]);
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden /> Hapus
        </Button>
      </div>
    </div>
  );

  const shiftStroke = (stroke: CardStroke, dx: number, dy: number) => {
    commitUpdate(
      patchStroke(stroke.id, {
        points: stroke.points.map((p) => ({ x: clamp(p.x + dx, 0, 300), y: clamp(p.y + dy, 0, 300) }))
      })
    );
  };

  const renderStrokeProps = (stroke: CardStroke) => (
    <div className="space-y-3">
      <Field label="Warna goresan">
        <input
          type="color"
          aria-label="Warna goresan"
          value={stroke.color}
          onChange={(event) => commitUpdate(patchStroke(stroke.id, { color: event.target.value }))}
          className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {numberRow('Ketebalan (mm)', stroke.widthMm, (v) => commitUpdate(patchStroke(stroke.id, { widthMm: clamp(v, 0.3, 12) })), 0.3, 12, 0.5)}
      </div>
      <label className="block text-xs font-medium text-slate-600">
        <span className="flex justify-between">
          <span>Opacity</span>
          <span className="text-slate-400">{Math.round(stroke.opacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={5}
          max={100}
          value={Math.round(stroke.opacity * 100)}
          aria-label="Opacity goresan"
          onPointerDown={anchorHistory}
          onPointerUp={commitAnchored}
          onChange={(event) => update(patchStroke(stroke.id, { opacity: Number(event.target.value) / 100 }))}
          className="mt-1 w-full accent-brand-600"
        />
      </label>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Geser goresan (1 mm)</p>
        <div className="grid grid-cols-4 gap-1.5">
          <Button variant="secondary" onClick={() => shiftStroke(stroke, -1, 0)}>←</Button>
          <Button variant="secondary" onClick={() => shiftStroke(stroke, 0, -1)}>↑</Button>
          <Button variant="secondary" onClick={() => shiftStroke(stroke, 0, 1)}>↓</Button>
          <Button variant="secondary" onClick={() => shiftStroke(stroke, 1, 0)}>→</Button>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={stroke.visible} onChange={(e) => commitUpdate(patchStroke(stroke.id, { visible: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tampil
      </label>
      <Button
        variant="secondary"
        className="text-rose-700 hover:bg-rose-50"
        onClick={() => {
          commitUpdate({ strokes: (template.strokes ?? []).filter((item) => item.id !== stroke.id) });
          setSelectedIds([]);
        }}
      >
        <Trash2 className="h-4 w-4" aria-hidden /> Hapus goresan
      </Button>
    </div>
  );

  /** Kontrol latar kartu: jenis, warna, tema gambar dari perangkat, cara mengisi, dan ketajaman. */
  const renderGradientPresets = (onPick: (preset: CardGradientPreset) => void) => (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-700">Preset gradasi</p>
      <div className="flex flex-wrap gap-1.5">
        {CARD_GRADIENT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            title={preset.label}
            aria-label={`Gradasi ${preset.label}`}
            onClick={() => onPick(preset)}
            className="h-8 w-12 rounded-lg ring-1 ring-slate-300 transition hover:ring-brand-500"
            style={{ background: linearGradientCss(135, preset.stops ?? [preset.from, preset.to]) }}
          />
        ))}
      </div>
    </div>
  );

  /** Editor warna gradasi multi-warna (2-6 warna) untuk sisi depan/belakang. */
  const renderGradientStopsControls = (side: 'front' | 'back') => {
    const stops = side === 'front' ? frontGradientStops(template) : backGradientStops(template);
    const applyStops = (next: string[]) => {
      if (side === 'front') {
        commitUpdate({
          backgroundGradientStops: next.length >= 2 ? next : undefined,
          backgroundColor: next[0] ?? template.backgroundColor,
          backgroundGradientTo: next[next.length - 1] ?? template.backgroundGradientTo
        });
      } else {
        commitUpdate({
          backBackgroundGradientStops: next.length >= 2 ? next : undefined,
          backBackgroundColor: next[0] ?? template.backBackgroundColor,
          backBackgroundGradientTo: next[next.length - 1] ?? template.backBackgroundGradientTo
        });
      }
    };
    return (
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Warna gradasi ({stops.length} warna)</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {stops.map((color, index) => (
            <span key={`${color}-${index}`} className="inline-flex items-center gap-0.5">
              <input
                type="color"
                value={color}
                aria-label={`Warna gradasi ${index + 1}`}
                onChange={(event) => {
                  const next = [...stops];
                  next[index] = event.target.value;
                  applyStops(next);
                }}
                className="h-9 w-10 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              />
              {stops.length > 2 && (
                <button
                  type="button"
                  aria-label={`Hapus warna gradasi ${index + 1}`}
                  onClick={() => applyStops(stops.filter((_, itemIndex) => itemIndex !== index))}
                  className="rounded-md px-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  ×
                </button>
              )}
            </span>
          ))}
          {stops.length < 6 && (
            <button
              type="button"
              onClick={() => applyStops([...stops, template.accentColor])}
              className="rounded-lg border border-dashed border-slate-300 px-2 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-brand-400 hover:text-brand-700"
            >
              + Warna
            </button>
          )}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">Gradasi mengalir mengikuti urutan warna ini. Silang untuk menghapus warna tengah.</p>
      </div>
    );
  };

  /** Kontrol pola latar kartu (titik, garis, kotak, grid, gelombang, belah ketupat). */
  const renderPatternControls = () => (
    <>
      <Field label="Pola latar">
        <SelectInput
          value={template.backgroundPattern ?? 'none'}
          onChange={(event) =>
            commitUpdate({ backgroundPattern: event.target.value as CardBackgroundPattern })
          }
        >
          <option value="none">Tanpa pola</option>
          {Object.entries(CARD_BACKGROUND_PATTERNS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectInput>
      </Field>
      {(template.backgroundPattern ?? 'none') !== 'none' && (
        <>
          <Field label="Warna pola">
            <input
              type="color"
              value={template.backgroundPatternColor ?? '#ffffff'}
              onChange={(event) => commitUpdate({ backgroundPatternColor: event.target.value })}
              className="h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              aria-label="Warna pola latar"
            />
          </Field>
          <label className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>Ketebalan pola</span>
              <span className="text-slate-400">{Math.round((template.backgroundPatternOpacity ?? 0.16) * 100)}%</span>
            </span>
            <input
              type="range"
              min={3}
              max={100}
              value={Math.round((template.backgroundPatternOpacity ?? 0.16) * 100)}
              aria-label="Ketebalan pola latar"
              onChange={(event) => commitUpdate({ backgroundPatternOpacity: Number(event.target.value) / 100 })}
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        </>
      )}
    </>
  );

  useEffect(() => {
    try {
      localStorage.setItem('presensi-editor-workspace-v1', JSON.stringify({ tab, focusMode }));
    } catch {
      // Penyimpanan tidak tersedia; workspace hanya untuk sesi ini.
    }
  }, [tab, focusMode]);

  const renderBackgroundProps = () => (
    <div className="space-y-3">
      <Field label="Jenis latar kartu">
        <SelectInput
          value={template.backgroundStyle}
          onChange={(event) =>
            commitUpdate({ backgroundStyle: event.target.value as CardTemplate['backgroundStyle'] })
          }
        >
          <option value="gradient">Gradasi (2 warna atau lebih)</option>
          <option value="radial">Gradasi lingkaran (radial)</option>
          <option value="solid">Warna polos</option>
          <option value="image">Gambar dari perangkat</option>
        </SelectInput>
      </Field>
      <Field label="Warna background utama">
        <input
          type="color"
          value={template.backgroundColor}
          onChange={(event) => commitUpdate({ backgroundColor: event.target.value })}
          className="h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          aria-label="Warna background utama"
        />
      </Field>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Harmoni warna utama</p>
        <div className="flex flex-wrap gap-1.5">
          {[
            harmonyColors(template.backgroundColor).complementary,
            ...harmonyColors(template.backgroundColor).analogous,
            ...harmonyColors(template.backgroundColor).triadic
          ].map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              title={hex}
              aria-label={`Terapkan warna harmoni ${hex} sebagai aksen`}
              onClick={() => commitUpdate({ accentColor: hex })}
              className="h-7 w-9 rounded-md ring-1 ring-slate-300 transition hover:ring-brand-500"
              style={{ background: hex }}
            />
          ))}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Kontras teks utama terhadap latar:{' '}
          <strong>{contrastRatio(template.textColor, template.backgroundColor).toFixed(1)}:1</strong>{' '}
          {contrastRatio(template.textColor, template.backgroundColor) >= 4.5
            ? '(baik)'
            : contrastRatio(template.textColor, template.backgroundColor) >= 3
              ? '(cukup)'
              : '(rendah)'}
        </p>
      </div>
      {(template.backgroundStyle === 'gradient' || template.backgroundStyle === 'radial') && (
        <>
          <Field label="Warna background akhir">
            <input
              type="color"
              value={template.backgroundGradientTo}
              onChange={(event) => commitUpdate({ backgroundGradientTo: event.target.value })}
              className="h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              aria-label="Warna background akhir"
            />
          </Field>
          {renderGradientPresets((preset) =>
            commitUpdate({
              backgroundStyle: 'gradient',
              backgroundColor: preset.from,
              backgroundGradientTo: preset.to,
              backgroundGradientStops: preset.stops
            })
          )}
          {renderGradientStopsControls('front')}
          <label className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>Sudut gradasi</span>
              <span className="text-slate-400">{template.backgroundGradientAngle ?? 135}°</span>
            </span>
            <input
              type="range"
              min={0}
              max={360}
              value={template.backgroundGradientAngle ?? 135}
              aria-label="Sudut gradasi latar"
              onChange={(event) => commitUpdate({ backgroundGradientAngle: Number(event.target.value) })}
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        </>
      )}
      {renderPatternControls()}
      <input
        ref={bgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleThemeImage(event)}
        aria-label="Pilih tema latar dari perangkat"
      />
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => bgInputRef.current?.click()}
        disabled={bgBusy}
      >
        <ImageIcon className="h-4 w-4" aria-hidden />{' '}
        {template.backgroundImageDataUrl ? 'Ganti tema dari perangkat' : 'Impor tema dari perangkat'}
      </Button>
      {bgBusy && <p className="text-xs text-slate-500">Memproses gambar…</p>}
      {template.backgroundImageDataUrl && (
        <div className="flex items-center gap-2">
          <img
            src={template.backgroundImageDataUrl}
            alt="Pratinjau tema latar"
            className="h-12 w-16 rounded border border-slate-200 object-cover"
          />
          <Button variant="secondary" onClick={() => commitUpdate({ backgroundImageDataUrl: null })}>
            Hapus tema
          </Button>
        </div>
      )}
      {(template.backgroundStyle === 'image' || template.backgroundImageDataUrl) && (
        <>
          <Field label="Cara gambar mengisi kartu">
            <SelectInput
              value={template.backgroundImageFit}
              onChange={(event) =>
                commitUpdate({ backgroundImageFit: event.target.value as CardTemplate['backgroundImageFit'] })
              }
            >
              <option value="cover">Penuh (crop)</option>
              <option value="contain">Sesuai (tanpa crop)</option>
              <option value="stretch">Regangkan</option>
            </SelectInput>
          </Field>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Ketajaman gambar</p>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={Math.round(template.backgroundImageOpacity * 100)}
                onChange={(event) => commitUpdate({ backgroundImageOpacity: Number(event.target.value) / 100 })}
                className="flex-1 accent-brand-700"
                aria-label="Ketajaman gambar tema"
              />
              <span className="w-10 text-xs font-semibold text-slate-600">
                {Math.round(template.backgroundImageOpacity * 100)}%
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );

  /** Kontrol sisi belakang kartu: mode cetak, latar/tema, teks, dan elemen yang tampil. */
  const renderBackProps = () => (
    <div className="space-y-3">
      <p className="rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-800 ring-1 ring-brand-200">
        Sisi belakang hanya tercetak bila mode cetak <strong>Bolak-balik</strong> aktif di Aset → Cetak.
      </p>
      <Field label="Jenis background belakang">
        <SelectInput
          value={template.backBackgroundStyle}
          onChange={(event) =>
            commitUpdate({ backBackgroundStyle: event.target.value as CardTemplate['backBackgroundStyle'] })
          }
        >
          <option value="gradient">Gradasi (2 warna atau lebih)</option>
          <option value="radial">Gradasi lingkaran (radial)</option>
          <option value="solid">Warna polos</option>
          <option value="image">Gambar dari perangkat</option>
        </SelectInput>
      </Field>
      <Field label="Warna background belakang">
        <input
          type="color"
          value={template.backBackgroundColor}
          onChange={(event) => commitUpdate({ backBackgroundColor: event.target.value })}
          className="h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          aria-label="Warna background belakang"
        />
      </Field>
      {(template.backBackgroundStyle === 'gradient' || template.backBackgroundStyle === 'radial') && (
        <>
          <Field label="Warna akhir belakang">
            <input
              type="color"
              value={template.backBackgroundGradientTo}
              onChange={(event) => commitUpdate({ backBackgroundGradientTo: event.target.value })}
              className="h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              aria-label="Warna akhir belakang"
            />
          </Field>
          {renderGradientPresets((preset) =>
            commitUpdate({
              backBackgroundStyle: 'gradient',
              backBackgroundColor: preset.from,
              backBackgroundGradientTo: preset.to,
              backBackgroundGradientStops: preset.stops
            })
          )}
          {renderGradientStopsControls('back')}
          <label className="block text-xs font-medium text-slate-600">
            <span className="flex justify-between">
              <span>Sudut gradasi belakang</span>
              <span className="text-slate-400">{template.backBackgroundGradientAngle ?? 135}°</span>
            </span>
            <input
              type="range"
              min={0}
              max={360}
              value={template.backBackgroundGradientAngle ?? 135}
              aria-label="Sudut gradasi belakang"
              onChange={(event) => commitUpdate({ backBackgroundGradientAngle: Number(event.target.value) })}
              className="mt-1 w-full accent-brand-600"
            />
          </label>
        </>
      )}
      <input
        ref={backBgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleBackThemeImage(event)}
        aria-label="Pilih tema latar belakang dari perangkat"
      />
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => backBgInputRef.current?.click()}
        disabled={bgBusy}
      >
        <ImageIcon className="h-4 w-4" aria-hidden />{' '}
        {template.backBackgroundImageDataUrl ? 'Ganti tema belakang dari perangkat' : 'Impor tema belakang dari perangkat'}
      </Button>
      {bgBusy && <p className="text-xs text-slate-500">Memproses gambar…</p>}
      {template.backBackgroundImageDataUrl && (
        <div className="flex items-center gap-2">
          <img
            src={template.backBackgroundImageDataUrl}
            alt="Pratinjau tema latar belakang"
            className="h-12 w-16 rounded border border-slate-200 object-cover"
          />
          <Button variant="secondary" onClick={() => commitUpdate({ backBackgroundImageDataUrl: null })}>
            Hapus tema
          </Button>
        </div>
      )}
      {(template.backBackgroundStyle === 'image' || template.backBackgroundImageDataUrl) && (
        <>
          <Field label="Cara gambar mengisi belakang">
            <SelectInput
              value={template.backBackgroundImageFit}
              onChange={(event) =>
                commitUpdate({ backBackgroundImageFit: event.target.value as CardTemplate['backBackgroundImageFit'] })
              }
            >
              <option value="cover">Penuh (crop)</option>
              <option value="contain">Sesuai (tanpa crop)</option>
              <option value="stretch">Regangkan</option>
            </SelectInput>
          </Field>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Ketajaman gambar belakang</p>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={Math.round(template.backBackgroundImageOpacity * 100)}
                onChange={(event) => commitUpdate({ backBackgroundImageOpacity: Number(event.target.value) / 100 })}
                className="flex-1 accent-brand-700"
                aria-label="Ketajaman gambar tema belakang"
              />
              <span className="w-10 text-xs font-semibold text-slate-600">
                {Math.round(template.backBackgroundImageOpacity * 100)}%
              </span>
            </div>
          </div>
        </>
      )}
      <Field label="Judul belakang">
        <TextInput
          value={template.backTitleText}
          onChange={(event) => commitUpdate({ backTitleText: event.target.value })}
        />
      </Field>
      <Field label="Paragraf belakang" hint="Variabel: {school}, {name}, {nis}, {nisn}, {class}, {group}, {groupDescription}, {groupCount}, {startDate}, {endDate}.">
        <TextInput
          value={template.backBodyText}
          onChange={(event) => commitUpdate({ backBodyText: event.target.value })}
        />
      </Field>
      {(
        [
          ['showBackLogo', 'Tampilkan logo sekolah'],
          ['showBackSchoolName', 'Tampilkan nama sekolah'],
          ['showBackIdentity', 'Tampilkan identitas siswa'],
          ['showBackCode', 'Tampilkan QR/barcode']
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={template[key]}
            onChange={(event) => commitUpdate({ [key]: event.target.checked } as Partial<CardTemplate>)}
            className="h-4 w-4 accent-brand-700"
          />{' '}
          {label}
        </label>
      ))}
      {template.showBackCode && (
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Ukuran kode belakang</p>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={8}
              max={60}
              step={1}
              value={template.backCodeSizeMm}
              onChange={(event) => commitUpdate({ backCodeSizeMm: Number(event.target.value) })}
              className="flex-1 accent-brand-700"
              aria-label="Ukuran kode belakang"
            />
            <span className="w-14 text-xs font-semibold text-slate-600">{template.backCodeSizeMm} mm</span>
          </div>
        </div>
      )}
    </div>
  );

  const renderProps = () => {
    if (!selectedDef) {
      return (
        <div className="space-y-3 text-sm text-slate-600">
          {side === 'back' ? (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Belakang kartu</p>
              {renderBackProps()}
            </div>
          ) : (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Latar kartu</p>
              {renderBackgroundProps()}
            </div>
          )}
          {side === 'back' && (
            <p className="rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-800 ring-1 ring-brand-200">
              Sisi belakang memakai layout tetap. Teks bebas, gambar, bentuk, dan foto hanya berlaku di sisi depan —
              gunakan menu Depan di atas untuk beralih.
            </p>
          )}
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Masa berlaku kegiatan</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Mulai (tanggal)">
                <TextInput type="date" value={template.startDate} onChange={(event) => commitUpdate({ startDate: event.target.value })} />
              </Field>
              <Field label="Mulai (jam)">
                <TextInput type="time" value={template.startTime ?? ''} onChange={(event) => commitUpdate({ startTime: event.target.value })} />
              </Field>
              <Field label="Akhir (tanggal)">
                <TextInput type="date" value={template.endDate} onChange={(event) => commitUpdate({ endDate: event.target.value })} />
              </Field>
              <Field label="Akhir (jam)">
                <TextInput type="time" value={template.endTime ?? ''} onChange={(event) => commitUpdate({ endTime: event.target.value })} />
              </Field>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Tampil di kartu lewat variabel {'{startDateTime}'} dan {'{endDateTime}'} (atau {'{startDate}'}/{'{endDate}'} untuk tanggal saja).
            </p>
          </div>
          <p>
            Ketuk objek pada kanvas atau daftar <strong>Layer</strong> untuk mulai mengedit.
          </p>
          <p className="text-xs leading-relaxed text-slate-500">
            Sentuh lalu geser untuk memindahkan, cubit untuk zoom, seret area kosong untuk menggeser kanvas. Desktop:
            scroll untuk zoom, Ctrl/Cmd+Z undo, panah untuk geser halus. Ctrl/Cmd+klik untuk memilih lebih dari satu
            objek.
          </p>
        </div>
      );
    }

    const alignBar =
      selectedDef.kind === 'custom' || selectedDef.kind === 'shape' || selectedDef.kind === 'photo' || selectedDef.kind === 'image' ? (
        <div className="mb-3">
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Ratakan ke kartu</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['left', 'Rata kiri'],
                ['centerH', 'Tengah ×'],
                ['right', 'Rata kanan'],
                ['top', 'Atas'],
                ['centerV', 'Tengah Y'],
                ['bottom', 'Bawah']
              ] as Array<[AlignKind, string]>
            ).map(([align, label]) => (
              <button
                key={align}
                type="button"
                onClick={() => alignSelected(align)}
                className="rounded-lg bg-brand-50 px-2 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null;

    const multiBar =
      selectedIds.length > 1 ? (
        <div className="mb-3 rounded-xl bg-brand-50 p-3 ring-1 ring-brand-200">
          <p className="text-xs font-semibold text-brand-800">
            {selectedIds.length} objek terpilih — seret salah satu untuk memindahkan bersama.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => distributeSelected('x')}
              disabled={selectedIds.length < 3}
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100 disabled:opacity-40"
            >
              Sebar horizontal
            </button>
            <button
              type="button"
              onClick={() => distributeSelected('y')}
              disabled={selectedIds.length < 3}
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100 disabled:opacity-40"
            >
              Sebar vertikal
            </button>
                                    {selectedIds.filter((id) => id.startsWith('path:')).length === 2 && (
              <button
                type="button"
                onClick={joinSelectedPaths}
                className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
              >
                Gabung path
              </button>
            )}
            {(() => {
              const selPaths = selectedIds
                .map((id) => (template.paths ?? []).find((item) => `path:${item.id}` === id))
                .filter((item): item is CardPathItem => !!item);
              if (selPaths.length !== 2 || !selPaths[0].closed || !selPaths[1].closed) return null;
              return (
                <>
                  <button type="button" onClick={() => void applyBooleanPath('union')} className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100">
                    Union
                  </button>
                  <button type="button" onClick={() => void applyBooleanPath('intersection')} className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100">
                    Irisan
                  </button>
                  <button type="button" onClick={() => void applyBooleanPath('difference')} className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100">
                    Potongan
                  </button>
                </>
              );
            })()}
<button
              type="button"
              onClick={groupSelectedObjects}
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
            >
              Grupkan
            </button>
            <button
              type="button"
              onClick={ungroupSelectedObjects}
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
            >
              Lepas grup
            </button>
<button
              type="button"
              onClick={() => {
                commitUpdate({
                  customTexts: (template.customTexts ?? []).filter((item) => !selectedIds.includes(`custom:${item.id}`)),
                  shapes: (template.shapes ?? []).filter((item) => !selectedIds.includes(`shape:${item.id}`)),
                  images: (template.images ?? []).filter((item) => !selectedIds.includes(`image:${item.id}`)),
                  strokes: (template.strokes ?? []).filter((item) => !selectedIds.includes(`stroke:${item.id}`)),
                  paths: (template.paths ?? []).filter((item) => !selectedIds.includes(`path:${item.id}`))
                });
                setSelectedIds([]);
              }}
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-50"
            >
              Hapus terpilih
            </button>
          </div>
        </div>
      ) : null;

    const flipState = ((): { x: boolean; y: boolean } | null => {
      if (selectedIds.length !== 1) return null;
      const kind = selectedDef.kind;
      if (kind === 'photo') return { x: !!template.photoFlipX, y: !!template.photoFlipY };
      if (kind === 'custom') {
        const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selectedDef.id);
        return ct ? { x: !!ct.flipX, y: !!ct.flipY } : null;
      }
      if (kind === 'shape') {
        const shape = (template.shapes ?? []).find((item) => `shape:${item.id}` === selectedDef.id);
        return shape ? { x: !!shape.flipX, y: !!shape.flipY } : null;
      }
      if (kind === 'image') {
        const image = (template.images ?? []).find((item) => `image:${item.id}` === selectedDef.id);
        return image ? { x: !!image.flipX, y: !!image.flipY } : null;
      }
      return null;
    })();
    const flipBtn = (active: boolean) =>
      `rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ring-1 transition ${
        active
          ? 'bg-brand-600 text-white ring-brand-600'
          : 'bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100'
      }`;
    const flipBar = flipState ? (
      <div className="mb-3">
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Balik &amp; rotasi objek</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => flipSelected('x')} className={flipBtn(flipState.x)}>
            Balik horizontal
          </button>
          <button type="button" onClick={() => flipSelected('y')} className={flipBtn(flipState.y)}>
            Balik vertikal
          </button>
          <button type="button" onClick={resetSelectedTransform} className={flipBtn(false)}>
            Atur ulang rotasi &amp; balik
          </button>
        </div>
      </div>
    ) : null;

    let content: ReactNode;
    if (selectedDef.kind === 'code') content = renderCodeProps();
    else if (selectedDef.kind === 'photo') content = renderPhotoProps();
    else if (selectedDef.kind === 'logo') content = renderLogoProps();
    else if (selectedDef.kind === 'shape') {
      const shape = (template.shapes ?? []).find((item) => `shape:${item.id}` === selectedDef.id);
      content = shape ? renderShapeProps(shape) : <p className="text-sm text-slate-500">Objek tidak ditemukan.</p>;
    } else if (selectedDef.kind === 'image') {
      const image = (template.images ?? []).find((item) => `image:${item.id}` === selectedDef.id);
      content = image ? renderImageProps(image) : <p className="text-sm text-slate-500">Objek tidak ditemukan.</p>;
    } else if (selectedDef.kind === 'stroke') {
      const stroke = (template.strokes ?? []).find((item) => `stroke:${item.id}` === selectedDef.id);
      content = stroke ? renderStrokeProps(stroke) : <p className="text-sm text-slate-500">Objek tidak ditemukan.</p>;
    } else if (selectedDef.kind === 'custom') {
      const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selectedDef.id);
      content = ct ? renderCustomProps(ct) : <p className="text-sm text-slate-500">Objek tidak ditemukan.</p>;
    } else if (selectedDef.kind === 'path') {
      const pathItem = (template.paths ?? []).find((item) => `path:${item.id}` === selectedDef.id);
      content = pathItem ? renderPathProps(pathItem) : <p className="text-sm text-slate-500">Objek tidak ditemukan.</p>;
    } else {
      content = renderTextProps(selectedDef.id as CardTextElement);
    }

    return (
      <div className="space-y-3">
        {multiBar}
        {alignBar}
        {flipBar}
        {content}
      </div>
    );
  };

  const duplicateShape = (shape: CardShapeItem) => {
    const copy: CardShapeItem = {
      ...shape,
      groupId: undefined,
      id: `shape-${Date.now()}`,
      x: clamp(shape.x + 4, 0, 300),
      y: clamp(shape.y + 4, 0, 300)
    };
    commitUpdate({ shapes: [...(template.shapes ?? []), copy] });
    setSelectedIds([`shape:${copy.id}`]);
  };

  const duplicateImage = (image: CardImageItem) => {
    const copy: CardImageItem = {
      ...image,
      groupId: undefined,
      id: `img-${Date.now()}`,
      x: clamp(image.x + 4, 0, 300),
      y: clamp(image.y + 4, 0, 300)
    };
    commitUpdate({ images: [...(template.images ?? []), copy] });
    setSelectedIds([`image:${copy.id}`]);
  };

  const addImageFromFile = async (file: File) => {
    setEditorError(null);
    try {
      const dataUrl = await imageFileToDataUrl(file);
      const item: CardImageItem = {
        id: `img-${Date.now()}`,
        dataUrl,
        x: clamp((dims.widthMm - 40) / 2, 0, 300),
        y: clamp((dims.heightMm - 30) / 2, 0, 300),
        widthMm: 40,
        heightMm: 30,
        rotation: 0,
        opacity: 1,
        border: false,
        visible: true,
        cropX: 50,
        cropY: 50
      };
      commitUpdate({ images: [...(template.images ?? []), item] });
      setSelectedIds([`image:${item.id}`]);
      setTab('properti');
    } catch (caught) {
      setEditorError(errorMessage(caught));
    }
  };

  const handleAddImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) await addImageFromFile(file);
  };

  /** Impor gambar dari perangkat sebagai tema latar kartu (depan), langsung terlihat di kanvas. */
  const handleThemeImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setEditorError(null);
    setBgBusy(true);
    try {
      const dataUrl = await imageFileToDataUrl(file);
      const keepingOpacity = template.backgroundStyle === 'image' && template.backgroundImageDataUrl;
      commitUpdate({
        backgroundImageDataUrl: dataUrl,
        backgroundStyle: 'image',
        backgroundImageOpacity: keepingOpacity ? template.backgroundImageOpacity : 1
      });
    } catch (caught) {
      setEditorError(errorMessage(caught));
    } finally {
      setBgBusy(false);
    }
  };

  // Tempel gambar dari clipboard langsung menjadi objek gambar (abaikan saat sedang mengetik di kolom teks).
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const file = Array.from(event.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
      if (!file) return;
      event.preventDefault();
      void addImageFromFile(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const handleReplaceImage = async (imageId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setEditorError(null);
    try {
      const dataUrl = await imageFileToDataUrl(file);
      commitUpdate(patchImage(imageId, { dataUrl, maskDataUrl: undefined, maskEnabled: false }));
    } catch (caught) {
      setEditorError(errorMessage(caught));
    }
  };

  const addShape = (type: CardShapeType) => {
    const shape: CardShapeItem = {
      id: `shape-${Date.now()}`,
      type,
      x: 10,
      y: 10,
      widthMm: 30,
      heightMm: type === 'line' || type === 'arrow' ? 4 : 20,
      rotation: 0,
      sides: type === 'polygon' || type === 'star' ? 5 : undefined,
      fill: '#1e4fd6',
      stroke: '#101e46',
      strokeWidth: 1,
      opacity: 1,
      visible: true
    };
    commitUpdate({ shapes: [...(template.shapes ?? []), shape] });
    setSelectedIds([`shape:${shape.id}`]);
    setTab('properti');
  };

  const duplicateCustom = (ct: CustomTextItem) => {
    const copy: CustomTextItem = {
      ...ct,
      groupId: undefined,
      id: `ct-${Date.now()}`,
      x: clamp(ct.x + 4, 0, 150),
      y: clamp(ct.y + 4, 0, 120)
    };
    commitUpdate({ customTexts: [...(template.customTexts ?? []), copy] });
    setSelectedIds([`custom:${copy.id}`]);
  };

  const EMOJI_SET = ['⭐', '🎓', '🏆', '📚', '✏️', '📌', '🎉', '❤️', '✅', '📢', '🎨', '🔬', '⚽', '🎵', '🕌', '🌟', '📷', '💡', '🎯', '🏅', '📝', '🕒', '🚀', '🌈'];

  /** Menambah emoji/stiker sebagai teks bebas besar yang bisa digeser dan diputar. */
  const addEmoji = (emoji: string) => {
    const item: CustomTextItem = {
      id: `ct-${Date.now()}`,
      text: emoji,
      font: 'sans',
      customFont: 'system-ui, -apple-system, "Segoe UI Emoji", sans-serif',
      color: template.textColor,
      fontSize: 18,
      rotation: 0,
      align: 'left',
      x: Math.max(0, dims.widthMm / 2 - 4),
      y: Math.max(0, dims.heightMm / 2 - 4),
      bold: false,
      italic: false,
      visible: true
    };
    commitUpdate({ customTexts: [...(template.customTexts ?? []), item] });
    setSelectedIds([`custom:${item.id}`]);
    setTab('properti');
  };

  /** Sisipkan diagram batang sederhana (ala Visme/Piktochart) sebagai kelompok bentuk + label. */
  const addBarChart = () => {
    const stamp = Date.now();
    const gid = `grp-chart-${stamp}`;
    const values = [42, 68, 95];
    const labels = ['A', 'B', 'C'];
    const colors = ['#1e4fd6', '#22c55e', '#f59e0b'];
    const startX = Math.max(2, Math.round((dims.widthMm / 2 - 16) * 10) / 10);
    const baselineY = Math.min(dims.heightMm - 12, Math.max(16, Math.round((dims.heightMm / 2 + 12) * 10) / 10));
    const chartBarHeight = (value: number) => Math.min(Math.round(value * 0.24 * 10) / 10, Math.max(4, baselineY - 6));
    const newShapes: CardShapeItem[] = values.map((value, i) => {
      const h = chartBarHeight(value);
      return {
        id: `shape-chart-${stamp}-${i}`,
        type: 'rect',
        x: startX + i * 10,
        y: Math.round((baselineY - h) * 10) / 10,
        widthMm: 7,
        heightMm: h,
        rotation: 0,
        fill: colors[i],
        stroke: colors[i],
        strokeWidth: 0,
        opacity: 1,
        visible: true,
        groupId: gid,
        z: 30
      };
    });
    newShapes.push({
      id: `shape-chart-${stamp}-axis`,
      type: 'line',
      x: Math.max(0, startX - 1.5),
      y: baselineY,
      widthMm: 33,
      heightMm: 2,
      rotation: 0,
      fill: '#64748b',
      stroke: '#64748b',
      strokeWidth: 1,
      opacity: 1,
      visible: true,
      groupId: gid,
      z: 30
    });
    const makeLabel = (suffix: string, text: string, x: number, y: number): CustomTextItem => ({
      id: `ct-chart-${stamp}-${suffix}`,
      text,
      font: 'sans',
      customFont: template.customFontStack,
      color: template.textColor,
      fontSize: 8,
      rotation: 0,
      align: 'left',
      x,
      y,
      bold: true,
      italic: false,
      visible: true,
      groupId: gid,
      z: 50
    });
    const newTexts: CustomTextItem[] = values.flatMap((value, i) => {
      const h = chartBarHeight(value);
      return [
        makeLabel(`v${i}`, `${value}%`, startX + i * 10, Math.round((baselineY - h - 4.5) * 10) / 10),
        makeLabel(`l${i}`, labels[i], startX + i * 10 + 2.5, baselineY + 1)
      ];
    });
    commitUpdate({
      shapes: [...(template.shapes ?? []), ...newShapes],
      customTexts: [...(template.customTexts ?? []), ...newTexts]
    });
    setSelectedIds([...newShapes.map((s) => `shape:${s.id}`), ...newTexts.map((ct) => `custom:${ct.id}`)]);
    setTab('properti');
  };

  const addCustomText = () => {
    const item: CustomTextItem = {
      id: `ct-${Date.now()}`,
      text: 'Teks baru',
      font: 'sans',
      customFont: 'Verdana, Geneva, sans-serif',
      color: template.textColor,
      fontSize: 10,
      rotation: 0,
      align: 'left',
      x: 4,
      y: 4,
      bold: false,
      italic: false,
      visible: true
    };
    commitUpdate({ customTexts: [...(template.customTexts ?? []), item] });
    setSelectedIds([`custom:${item.id}`]);
    setTab('properti');
  };

  /** Urutan tampil layer: elemen tetap dulu, lalu objek bebas dari paling depan (z tertinggi). */
  const layerDefs = (() => {
    const defsById = new Map(defs.map((def) => [def.id, def]));
    const free = freeObjectEntries()
      .map((entry) => defsById.get(entry.id))
      .filter((def): def is ObjDef => !!def)
      .reverse();
    const fixed = defs.filter((def) => def.kind !== 'custom' && def.kind !== 'shape' && def.kind !== 'image' && def.kind !== 'stroke');
    return [...fixed, ...free];
  })();
  const visibleLayerDefs = layerDefs.filter(
    (def) => !layerQuery.trim() || def.label.toLowerCase().includes(layerQuery.trim().toLowerCase())
  );

  const layersContent = (
    <div className="space-y-1.5">
      {side === 'back' && (
        <p className="rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-800 ring-1 ring-brand-200">
          Daftar layer ini berlaku untuk sisi depan. Sisi belakang memakai layout tetap — beralih lewat menu
          Depan/Belakang di atas.
        </p>
      )}
      <input
        value={layerQuery}
        onChange={(event) => setLayerQuery(event.target.value)}
        placeholder="Cari layer…"
        aria-label="Cari layer"
        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
      />
      {layerQuery.trim() && visibleLayerDefs.length === 0 && (
        <p className="text-xs text-slate-500">Tidak ada layer yang cocok.</p>
      )}
      <button
        type="button"
        aria-pressed={layerGroupView}
        onClick={() => setLayerGroupView((value) => !value)}
        className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${
          layerGroupView ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200 hover:text-brand-800'
        }`}
      >
        {layerGroupView ? 'Tampilan kelompok: aktif' : 'Tampilan kelompok: mati'}
      </button>
      {studentGroups && (
        <div className="rounded-xl border border-slate-200 bg-white/70">
          <button
            type="button"
            onClick={() => setStudentGroupsOpen((value) => !value)}
            aria-expanded={studentGroupsOpen}
            className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left text-xs font-bold text-slate-700"
          >
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Kelompok Siswa · {studentGroups.length}
            <ChevronDown className={`ml-auto h-3.5 w-3.5 shrink-0 transition ${studentGroupsOpen ? '' : '-rotate-90'}`} aria-hidden />
          </button>
          {studentGroupsOpen && (
            <div className="space-y-1 px-2 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  {activeStudentGroupId ? 'Kelompok ini yang dicetak.' : 'Semua siswa yang dicetak.'}
                </span>
                <button
                  type="button"
                  disabled={!onApplyStudentGroup}
                  onClick={() => onApplyStudentGroup?.(null)}
                  className="shrink-0 whitespace-nowrap rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold text-brand-700 ring-1 ring-slate-200 transition hover:bg-brand-50 disabled:opacity-40"
                >
                  Semua siswa
                </button>
              </div>
              {studentGroups.length === 0 && (
                <p className="text-[11px] text-slate-500">Belum ada kelompok siswa. Buat di tab Kelompok.</p>
              )}
              {studentGroups.map((group) => {
                const expanded = expandedStudentGroups.includes(group.id);
                const active = activeStudentGroupId === group.id;
                const viewed = previewGroup?.id === group.id || active;
                const viewGroup = () => {
                  onPreviewStudentGroup?.(group.id);
                  if (group.members.length > 0) onApplyStudentGroup?.(group.id);
                };
                return (
                  <div
                    key={group.id}
                    className={`rounded-lg px-2 py-1 ${
                      viewed
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 shadow-md shadow-brand-600/30'
                        : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStudentGroups((prev) =>
                            prev.includes(group.id) ? prev.filter((id) => id !== group.id) : [...prev, group.id]
                          )
                        }
                        aria-expanded={expanded}
                        aria-label={expanded ? `Tutup anggota ${group.name}` : `Buka anggota ${group.name}`}
                        className="shrink-0 rounded p-0.5"
                      >
                        <ChevronDown className={`h-3 w-3 shrink-0 transition ${viewed ? 'text-white' : 'text-slate-500'} ${expanded ? '' : '-rotate-90'}`} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={viewGroup}
                        aria-pressed={viewed}
                        title={`Lihat kelompok ${group.name} di kanvas`}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className={`text-[11px] font-semibold leading-snug ${viewed ? 'text-white' : 'text-slate-700'}`}>
                          {group.name} · {group.members.length} siswa
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={viewGroup}
                        aria-label={`Lihat kelompok ${group.name}`}
                        title={`Lihat kelompok ${group.name} di kanvas`}
                        aria-pressed={viewed}
                        className={`shrink-0 rounded p-1 transition ${viewed ? 'text-white hover:bg-white/15' : 'text-slate-500 hover:bg-brand-50 hover:text-brand-700'}`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      {active ? (
                        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${viewed ? 'bg-white text-brand-700' : 'bg-brand-600 text-white'}`}>Dipakai</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!onApplyStudentGroup || group.members.length === 0}
                          onClick={() => onApplyStudentGroup?.(group.id)}
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 transition disabled:opacity-40 ${
                            viewed
                              ? 'bg-white/15 text-white ring-white/40 hover:bg-white/25'
                              : 'bg-white text-brand-700 ring-slate-200 hover:bg-brand-50'
                          }`}
                        >
                          Pakai
                        </button>
                      )}
                    </div>
                    {expanded &&
                      (group.members.length > 0 ? (
                        <ul className={`mt-1 max-h-36 space-y-0.5 overflow-y-auto pl-4 text-[11px] ${viewed ? 'text-white/90' : 'text-slate-600'}`}>
                          {group.members.map((name, index) => (
                            <li key={`${name}-${index}`} className="truncate">
                              {name}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className={`mt-1 pl-4 text-[11px] ${viewed ? 'text-white/70' : 'text-slate-400'}`}>Belum ada anggota.</p>
                      ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {visibleLayerDefs.map((def) => {
        const gid = groupIdOf(def.id);
        const groupMembers = gid ? visibleLayerDefs.filter((item) => groupIdOf(item.id) === gid) : [];
        const firstOfGroup = gid ? groupMembers[0]?.id === def.id : false;
        const groupCollapsed = gid ? collapsedGroups.includes(gid) : false;
        if (layerGroupView && gid && !firstOfGroup && groupCollapsed) return null;
        const isSelected = selectedIds.includes(def.id);
        const isLocked = locked.includes(def.id);
        const ct = def.kind === 'custom' ? (template.customTexts ?? []).find((item) => `custom:${item.id}` === def.id) : undefined;
        const shape = def.kind === 'shape' ? (template.shapes ?? []).find((item) => `shape:${item.id}` === def.id) : undefined;
        const image = def.kind === 'image' ? (template.images ?? []).find((item) => `image:${item.id}` === def.id) : undefined;
        const stroke = def.kind === 'stroke' ? (template.strokes ?? []).find((item) => `stroke:${item.id}` === def.id) : undefined;
        const pathItem = def.kind === 'path' ? (template.paths ?? []).find((item) => `path:${item.id}` === def.id) : undefined;
        const groupId = ct?.groupId ?? shape?.groupId ?? image?.groupId ?? stroke?.groupId ?? pathItem?.groupId;
        return (
          <Fragment key={def.id}>
            {layerGroupView && gid && firstOfGroup && (
              <button
                type="button"
                aria-expanded={!groupCollapsed}
                onClick={() =>
                  setCollapsedGroups((prev) =>
                    prev.includes(gid) ? prev.filter((entry) => entry !== gid) : [...prev, gid]
                  )
                }
                className="mt-1 flex w-full items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600"
              >
                <ChevronDown className={`h-3 w-3 transition ${groupCollapsed ? '-rotate-90' : ''}`} />
                Grup · {groupMembers.length} objek
              </button>
            )}
          <div
            className={`${layerGroupView && gid ? 'ml-3 ' : ''}flex items-center gap-1 rounded-xl px-2 py-1.5 transition ${
              isSelected ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30' : 'text-slate-700 hover:bg-brand-50'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedIds(selectionForObject(def.id));
                setTab('properti');
              }}
              className="min-w-0 flex-1 truncate text-left text-xs font-semibold"
              title={def.label}
            >
              {def.label}
              {groupId && (
                <span className="ml-1 rounded bg-brand-100 px-1 py-px text-[9px] font-bold text-brand-800">GRUP</span>
              )}
            </button>
            {ct && (
              <>
                <button type="button" aria-label="Naikkan layer" title="Naikkan layer" onClick={() => moveFreeObject(`custom:${ct.id}`, 1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Turunkan layer" title="Turkan layer" onClick={() => moveFreeObject(`custom:${ct.id}`, -1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Duplikat teks" title="Duplikat" onClick={() => duplicateCustom(ct)} className="rounded-lg p-2 hover:bg-white/15">
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus teks bebas"
                  title="Hapus"
                  onClick={() => {
                    commitUpdate({ customTexts: (template.customTexts ?? []).filter((item) => item.id !== ct.id) });
                    setSelectedIds([]);
                  }}
                  className="rounded-lg p-2 hover:bg-white/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {shape && (
              <>
                <button type="button" aria-label="Naikkan layer bentuk" title="Naikkan layer" onClick={() => moveFreeObject(`shape:${shape.id}`, 1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Turunkan layer bentuk" title="Turunkan layer" onClick={() => moveFreeObject(`shape:${shape.id}`, -1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Duplikat bentuk" title="Duplikat" onClick={() => duplicateShape(shape)} className="rounded-lg p-2 hover:bg-white/15">
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus bentuk"
                  title="Hapus"
                  onClick={() => {
                    commitUpdate({ shapes: (template.shapes ?? []).filter((item) => item.id !== shape.id) });
                    setSelectedIds([]);
                  }}
                  className="rounded-lg p-2 hover:bg-white/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {image && (
              <>
                <button type="button" aria-label="Naikkan layer gambar" title="Naikkan layer" onClick={() => moveFreeObject(`image:${image.id}`, 1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Turunkan layer gambar" title="Turunkan layer" onClick={() => moveFreeObject(`image:${image.id}`, -1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Duplikat gambar" title="Duplikat" onClick={() => duplicateImage(image)} className="rounded-lg p-2 hover:bg-white/15">
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus gambar"
                  title="Hapus"
                  onClick={() => {
                    commitUpdate({ images: (template.images ?? []).filter((item) => item.id !== image.id) });
                    setSelectedIds([]);
                  }}
                  className="rounded-lg p-2 hover:bg-white/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {pathItem && (
              <>
                <button type="button" aria-label="Naikkan layer jalur" title="Naikkan layer" onClick={() => moveFreeObject(`path:${pathItem.id}`, 1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Turunkan layer jalur" title="Turunkan layer" onClick={() => moveFreeObject(`path:${pathItem.id}`, -1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus jalur"
                  title="Hapus"
                  onClick={() => {
                    commitUpdate({ paths: (template.paths ?? []).filter((item) => item.id !== pathItem.id) });
                    setSelectedIds([]);
                  }}
                  className="rounded-lg p-2 hover:bg-white/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {stroke && (
              <>
                <button type="button" aria-label="Naikkan layer goresan" title="Naikkan layer" onClick={() => moveFreeObject(`stroke:${stroke.id}`, 1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Turunkan layer goresan" title="Turunkan layer" onClick={() => moveFreeObject(`stroke:${stroke.id}`, -1)} className="rounded-lg p-2 hover:bg-white/15">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus goresan"
                title="Hapus goresan"
                onClick={() => {
                  commitUpdate({ strokes: (template.strokes ?? []).filter((item) => item.id !== stroke.id) });
                    setSelectedIds([]);
                  }}
                  className="rounded-lg p-2 hover:bg-white/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={isLocked ? 'Buka kunci' : 'Kunci'}
              title={isLocked ? 'Buka kunci' : 'Kunci'}
              onClick={() => setLocked((prev) => (isLocked ? prev.filter((id) => id !== def.id) : [...prev, def.id]))}
              className="rounded-lg p-2 hover:bg-white/15"
            >
              {isLocked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
            </button>
            {def.canToggle && (
              <button
                type="button"
                aria-label={def.visible ? 'Sembunyikan' : 'Tampilkan'}
                title={def.visible ? 'Sembunyikan' : 'Tampilkan'}
                onClick={() => setObjectVisible(def, !def.visible)}
                className="rounded-lg p-2 hover:bg-white/15"
              >
                {def.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
          </Fragment>
        );
      })}
    </div>
  );

  const persistCheckpoints = (next: Array<{ id: string; name: string; time: string; json: string }>) => {
    const limited = next.slice(0, 20);
    setCheckpoints(limited);
    try {
      localStorage.setItem('presensi-editor-checkpoints-v1', JSON.stringify(limited));
    } catch {
      // Penyimpanan lokal tidak tersedia; checkpoint hanya berlaku selama sesi ini.
    }
  };

  const createCheckpoint = () => {
    const name = checkpointName.trim();
    if (!name) return;
    persistCheckpoints([
      { id: `cp-${Date.now()}`, name, time: new Date().toISOString(), json: JSON.stringify(template) },
      ...checkpoints
    ]);
    setCheckpointName('');
  };

  const restoreCheckpoint = (json: string) => {
    try {
      commitUpdate(JSON.parse(json) as CardTemplate);
      setSelectedIds([]);
    } catch {
      setEditorError('Checkpoint tidak dapat dipulihkan.');
    }
  };

  const jumpToPast = (index: number) => {
    if (index < 0 || index >= past.length) return;
    const target = past[index];
    setFuture((prev) => [...prev, JSON.stringify(template), ...past.slice(index + 1).reverse()]);
    setPast(past.slice(0, index));
    update(JSON.parse(target) as CardTemplate);
    setSelectedIds([]);
  };

  const riwayatContent = (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Checkpoint bernama</p>
        <div className="flex gap-1.5">
          <div className="min-w-0 flex-1">
            <TextInput
              value={checkpointName}
              onChange={(event) => setCheckpointName(event.target.value)}
              placeholder="Nama checkpoint…"
              aria-label="Nama checkpoint"
            />
          </div>
          <Button variant="primary" onClick={createCheckpoint} disabled={!checkpointName.trim()}>
            Simpan
          </Button>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          Checkpoint tersimpan di perangkat ini dan bisa dipulihkan kapan saja — pemulihan ikut tercatat di undo.
        </p>
      </div>
      {checkpoints.length === 0 ? (
        <p className="text-xs text-slate-500">Belum ada checkpoint.</p>
      ) : (
        <div className="space-y-1.5">
          {checkpoints.map((checkpoint) => (
            <div
              key={checkpoint.id}
              className="flex items-center gap-1.5 rounded-xl bg-brand-50 px-2.5 py-2 ring-1 ring-brand-200"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-brand-900">{checkpoint.name}</p>
                <p className="text-[11px] text-slate-500">{formatDateTimeJakarta(checkpoint.time)}</p>
              </div>
              <button
                type="button"
                onClick={() => restoreCheckpoint(checkpoint.json)}
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
              >
                Pulihkan
              </button>
              <button
                type="button"
                aria-label={`Hapus checkpoint ${checkpoint.name}`}
                title="Hapus checkpoint"
                onClick={() => persistCheckpoints(checkpoints.filter((item) => item.id !== checkpoint.id))}
                className="rounded p-1 text-rose-600 hover:bg-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Langkah undo</p>
        {past.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada langkah undo.</p>
        ) : (
          <div className="space-y-1.5">
            {[...past].reverse().map((entry, revIdx) => {
              const idx = past.length - 1 - revIdx;
              return (
                <div
                  key={`${idx}-${entry.length}`}
                  className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 ring-1 ring-slate-200"
                >
                  <p className="min-w-0 flex-1 text-xs font-semibold text-slate-700">
                    Langkah {idx + 1}
                    {revIdx === 0 ? ' (paling baru)' : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => jumpToPast(idx)}
                    className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
                  >
                    Pulihkan ke sini
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {future.length > 0 && (
          <p className="mt-1.5 text-[11px] text-slate-500">
            {future.length} langkah tersedia untuk redo (Ctrl+Shift+Z).
          </p>
        )}
      </div>
    </div>
  );

  const tambahContent = side === 'back' ? (
    <div className="space-y-3">
      <p className="rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-800 ring-1 ring-brand-200">
        Sisi belakang memakai layout tetap — teks bebas, gambar, dan bentuk hanya berlaku di sisi depan. Atur latar,
        tema, teks, dan elemen belakang di bawah ini.
      </p>
      {renderBackProps()}
      {editorError && <p className="text-xs font-medium text-rose-600">{editorError}</p>}
    </div>
  ) : (
    <div className="space-y-3">
      <Button variant="primary" className="w-full" onClick={addCustomText}>
        <Type className="h-4 w-4" aria-hidden /> Tambah teks bebas
      </Button>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleAddImage(event)}
        aria-label="Pilih gambar untuk kartu"
      />
      <Button variant="secondary" className="w-full" onClick={() => imageInputRef.current?.click()}>
        <ImageIcon className="h-4 w-4" aria-hidden /> Tambah gambar dari perangkat
      </Button>
      {editorError && <p className="text-xs font-medium text-rose-600">{editorError}</p>}
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Tambah bentuk</p>
        <div className="grid grid-cols-2 gap-1.5">
          <Button variant="secondary" onClick={() => addShape('rect')}>
            <Square className="h-4 w-4" aria-hidden /> Persegi
          </Button>
          <Button variant="secondary" onClick={() => addShape('circle')}>
            <Circle className="h-4 w-4" aria-hidden /> Lingkaran
          </Button>
          <Button variant="secondary" onClick={() => addShape('ellipse')}>
            <Circle className="h-4 w-4" aria-hidden /> Elips
          </Button>
          <Button variant="secondary" onClick={() => addShape('line')}>
            <Minus className="h-4 w-4" aria-hidden /> Garis
          </Button>
          <Button variant="secondary" onClick={() => addShape('arrow')}>
            <ArrowRight className="h-4 w-4" aria-hidden /> Panah
          </Button>
          <Button variant="secondary" onClick={() => addShape('triangle')}>
            <Triangle className="h-4 w-4" aria-hidden /> Segitiga
          </Button>
          <Button variant="secondary" onClick={() => addShape('star')}>
            <Star className="h-4 w-4" aria-hidden /> Bintang
          </Button>
          <Button variant="secondary" onClick={() => addShape('diamond')}>
            <Diamond className="h-4 w-4" aria-hidden /> Berlian
          </Button>
          <Button variant="secondary" onClick={() => addShape('heart')}>
            <Heart className="h-4 w-4" aria-hidden /> Hati
          </Button>
          <Button variant="secondary" onClick={() => addShape('hexagon')}>
            <Hexagon className="h-4 w-4" aria-hidden /> Segi enam
          </Button>
          <Button variant="secondary" onClick={() => addShape('octagon')}>
            <Octagon className="h-4 w-4" aria-hidden /> Segi delapan
          </Button>
          <Button variant="secondary" onClick={() => addShape('polygon')}>
            <Pentagon className="h-4 w-4" aria-hidden /> Poligon
          </Button>
          <Button variant="secondary" onClick={() => addShape('callout')}>
            <MessageSquare className="h-4 w-4" aria-hidden /> Balon teks
          </Button>
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Diagram</p>
        <Button variant="secondary" className="w-full" onClick={addBarChart}>
          <LayoutGrid className="h-4 w-4" aria-hidden /> Tambah diagram batang
        </Button>
        <p className="mt-1 text-[11px] text-slate-500">Batang, sumbu, dan labelnya terpilih sebagai satu kelompok — ubah warnanya di Properti.</p>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Emoji &amp; stiker</p>
        <div className="grid grid-cols-8 gap-1">
          {EMOJI_SET.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => addEmoji(emoji)}
              aria-label={`Tambah ${emoji}`}
              className="rounded-lg py-1 text-lg transition hover:bg-brand-50"
            >
              {emoji}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">Klik untuk menaruh di kanvas, lalu atur ukuran/warnanya di Properti.</p>
      </div>
      <p className="text-xs leading-relaxed text-slate-500">
        Teks bebas bisa digeser, diputar, dan diatur font/warnanya langsung di kanvas. Gunakan untuk label tambahan,
        keterangan, atau catatan apa pun di atas kartu. Gambar juga bisa diseret ke kanvas (drag-and-drop) atau ditempel dari clipboard.
      </p>
      {defs.filter((def) => def.canToggle && !def.visible).length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Elemen tersembunyi</p>
          <div className="flex flex-wrap gap-1.5">
            {defs
              .filter((def) => def.canToggle && !def.visible)
              .map((def) => (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => setObjectVisible(def, true)}
                  className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
                >
                  + {def.label}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );

  const tabButton = (id: 'properti' | 'layer' | 'tambah' | 'aset' | 'riwayat', label: string, Icon: typeof Layers) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => { setTab(id); setPanelAutoHidden(false); }}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
        tab === id ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
    </button>
  );

  const exportTemplateJson = () => {
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchorEl = document.createElement('a');
    anchorEl.href = url;
    anchorEl.download = 'template-kartu.json';
    anchorEl.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importTemplateJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<CardTemplate>;
      commitUpdate(normalizeCardTemplate(parsed));
      setSelectedIds([]);
    } catch {
      setEditorError('Berkas template tidak valid.');
    }
  };

  const deleteSelectedObjects = () => {
    const deletable = selectedIds.filter(
      (id) => id.startsWith('custom:') || id.startsWith('shape:') || id.startsWith('image:') || id.startsWith('stroke:')
    );
    if (deletable.length === 0) return;
    commitUpdate(removeTemplateObjects(template, deletable));
    setSelectedIds([]);
  };

  type MenuEntry =
    | { label: string; shortcut?: string; checked?: boolean; disabled?: boolean; onClick: () => void }
    | 'sep';

  const menuSelImage =
    selectedDef?.kind === 'image'
      ? (template.images ?? []).find((item) => `image:${item.id}` === selectedDef.id)
      : undefined;
  const menuSelCustom =
    selectedDef?.kind === 'custom'
      ? (template.customTexts ?? []).find((item) => `custom:${item.id}` === selectedDef.id)
      : undefined;
  const menuSelShape =
    selectedDef?.kind === 'shape'
      ? (template.shapes ?? []).find((item) => `shape:${item.id}` === selectedDef.id)
      : undefined;
  const menuFxTarget = menuSelShape ?? menuSelImage;
  const applyMenuFx = (fields: Partial<ObjectFxFields>) => {
    if (menuSelShape) commitUpdate(patchShape(menuSelShape.id, fields as Partial<CardShapeItem>));
    else if (menuSelImage) commitUpdate(patchImage(menuSelImage.id, fields as Partial<CardImageItem>));
  };
  const menuFreeSelected =
    selected && selectedIds.length === 1 && ['custom:', 'shape:', 'image:', 'stroke:'].some((p) => selected.startsWith(p))
      ? selected
      : null;
  const hasDeletable = selectedIds.some(
    (id) => id.startsWith('custom:') || id.startsWith('shape:') || id.startsWith('image:') || id.startsWith('stroke:')
  );

  const computeAssistantFindings = (): string[] => {
    const findings: string[] = [];
    for (const warning of cardPrintWarnings(template)) {
      if (
        warning.includes('melewati batas') ||
        warning.includes('Kontras QR') ||
        warning.includes('Font khusus') ||
        warning.includes('resolusi rendah')
      ) {
        findings.push(warning);
      }
    }
    type Box = { x1: number; y1: number; x2: number; y2: number };
    const boxes: Box[] = [];
    for (const s of template.shapes ?? []) {
      if (s.visible) boxes.push({ x1: s.x, y1: s.y, x2: s.x + s.widthMm, y2: s.y + s.heightMm });
    }
    for (const im of template.images ?? []) {
      if (im.visible) boxes.push({ x1: im.x, y1: im.y, x2: im.x + im.widthMm, y2: im.y + im.heightMm });
    }
    for (const pt of template.paths ?? []) {
      if (pt.visible && pt.points.length > 0) {
        boxes.push({
          x1: Math.min(...pt.points.map((q) => q.x)),
          y1: Math.min(...pt.points.map((q) => q.y)),
          x2: Math.max(...pt.points.map((q) => q.x)),
          y2: Math.max(...pt.points.map((q) => q.y))
        });
      }
    }
    let overlaps = 0;
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1) overlaps += 1;
      }
    }
    if (overlaps > 0) findings.push(`${overlaps} pasang objek bebas saling tumpang tindih — periksa susunan layer.`);
    const bg = template.backgroundStyle === 'image' ? '#ffffff' : template.backgroundColor;
    for (const ct of (template.customTexts ?? []).filter(
      (item) => item.visible && item.text.trim() && contrastRatio(item.color, bg) < 3
    ).slice(0, 3)) {
      findings.push(`Teks "${ct.text.trim().slice(0, 24)}" kontrasnya rendah terhadap latar.`);
    }
    if (findings.length === 0) {
      findings.push('Tidak ada masalah terdeteksi dari pemeriksaan lokal (batas kartu, tumpang tindih, keterbacaan teks, QR).');
    }
    return findings;
  };

  const menus: Array<{ id: string; label: string; items: MenuEntry[] }> = [
    {
      id: 'file',
      label: 'File',
      items: [
        { label: 'Ekspor template (JSON)', onClick: exportTemplateJson },
        { label: 'Impor template (JSON)…', onClick: () => menuTemplateInputRef.current?.click() },
        'sep',
        { label: 'Tambah gambar dari perangkat…', onClick: () => menuImageInputRef.current?.click() }
      ]
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        { label: 'Urungkan', shortcut: 'Ctrl+Z', disabled: past.length === 0, onClick: undo },
        { label: 'Ulangi', shortcut: 'Ctrl+Shift+Z', disabled: future.length === 0, onClick: redo },
        'sep',
        {
          label: 'Salin',
          shortcut: 'Ctrl+C',
          disabled: selectedIds.length === 0,
          onClick: () => {
            copySelectedObjects(false);
          }
        },
        {
          label: 'Potong',
          shortcut: 'Ctrl+X',
          disabled: selectedIds.length === 0,
          onClick: () => {
            copySelectedObjects(true);
          }
        },
        { label: 'Tempel', shortcut: 'Ctrl+V', disabled: !clipboardRef.current, onClick: pasteCopiedObjects },
        {
          label: 'Duplikat',
          shortcut: 'Ctrl+D',
          disabled: selectedIds.length === 0,
          onClick: () => {
            if (copySelectedObjects(false)) pasteCopiedObjects();
          }
        },
        'sep',
        { label: 'Hapus terpilih', shortcut: 'Delete', disabled: !hasDeletable, onClick: deleteSelectedObjects }
      ]
    },
    {
      id: 'view',
      label: 'View',
      items: [
        { label: 'Pas ke layar', shortcut: 'Ctrl+0', onClick: fitView },
        { label: 'Zoom 100%', shortcut: 'Ctrl+1', onClick: () => setZoom(1) },
        { label: 'Perbesar', shortcut: 'Ctrl++', onClick: () => zoomCenter(1.2) },
        { label: 'Perkecil', shortcut: 'Ctrl+−', onClick: () => zoomCenter(0.8) },
        'sep',
        { label: 'Grid pembantu', checked: showGrid, onClick: () => setShowGrid((v) => !v) },
        { label: 'Magnet snap', checked: snapOn, onClick: () => setSnapOn((v) => !v) },
        {
          label: 'Batas aman (safe area)',
          checked: showSafeArea,
          disabled: !(template.safeAreaMm ?? 0),
          onClick: () => setShowSafeArea((v) => !v)
        },
        'sep',
        { label: 'Layar penuh', onClick: toggleFullscreen },
        { label: 'Mode fokus', checked: focusMode, onClick: () => setFocusMode((v) => !v) },
        {
          label: 'Rotasi sensor layar',
          checked: displaySettings.orientation === 'auto',
          onClick: () => updateDisplay({ orientation: 'auto' })
        },
        'sep',
        ...(
          [
            ['normal', 'Penglihatan warna: Normal'],
            ['protan', 'Penglihatan warna: Protanopia'],
            ['deutan', 'Penglihatan warna: Deuteranopia'],
            ['tritan', 'Penglihatan warna: Tritanopia'],
            ['mono', 'Penglihatan warna: Abu-abu']
          ] as const
        ).map(([id, label]) => ({
          label,
          checked: colorVision === id,
          onClick: () => setColorVision(id)
        })),
        'sep',
        { label: 'Tab Properti', checked: tab === 'properti', onClick: () => setTab('properti') },
        { label: 'Tab Layer', checked: tab === 'layer', onClick: () => setTab('layer') },
        { label: 'Tab Aset', checked: tab === 'aset', onClick: () => setTab('aset') },
        { label: 'Tab Tambah', checked: tab === 'tambah', onClick: () => setTab('tambah') },
        { label: 'Tab Riwayat', checked: tab === 'riwayat', onClick: () => setTab('riwayat') }
      ]
    },
    {
      id: 'insert',
      label: 'Insert',
      items: [
        { label: 'Tambah teks bebas', onClick: addCustomText },
        { label: 'Tambah gambar dari perangkat…', onClick: () => menuImageInputRef.current?.click() },
        'sep',
        ...(Object.entries(SHAPE_LABELS) as Array<[CardShapeType, string]>).map(([type, label]) => ({
          label: `Bentuk: ${label}`,
          onClick: () => addShape(type)
        }))
      ]
    },
    {
      id: 'arrange',
      label: 'Arrange',
      items: [
        {
          label: 'Ratakan ke kartu: kiri',
          disabled: !selectedDef || !['custom', 'shape', 'photo', 'image'].includes(selectedDef.kind),
          onClick: () => alignSelected('left')
        },
        {
          label: 'Ratakan ke kartu: tengah ×',
          disabled: !selectedDef || !['custom', 'shape', 'photo', 'image'].includes(selectedDef.kind),
          onClick: () => alignSelected('centerH')
        },
        {
          label: 'Ratakan ke kartu: kanan',
          disabled: !selectedDef || !['custom', 'shape', 'photo', 'image'].includes(selectedDef.kind),
          onClick: () => alignSelected('right')
        },
        {
          label: 'Ratakan ke kartu: atas',
          disabled: !selectedDef || !['custom', 'shape', 'photo', 'image'].includes(selectedDef.kind),
          onClick: () => alignSelected('top')
        },
        {
          label: 'Ratakan ke kartu: tengah Y',
          disabled: !selectedDef || !['custom', 'shape', 'photo', 'image'].includes(selectedDef.kind),
          onClick: () => alignSelected('centerV')
        },
        {
          label: 'Ratakan ke kartu: bawah',
          disabled: !selectedDef || !['custom', 'shape', 'photo', 'image'].includes(selectedDef.kind),
          onClick: () => alignSelected('bottom')
        },
        'sep',
        {
          label: 'Sebar horizontal',
          disabled: selectedIds.length < 3,
          onClick: () => distributeSelected('x')
        },
        {
          label: 'Sebar vertikal',
          disabled: selectedIds.length < 3,
          onClick: () => distributeSelected('y')
        },
        'sep',
        {
          label: 'Naikkan layer',
          shortcut: 'Panel Layer',
          disabled: !menuFreeSelected,
          onClick: () => {
            if (menuFreeSelected) moveFreeObject(menuFreeSelected, 1);
          }
        },
        {
          label: 'Turunkan layer',
          disabled: !menuFreeSelected,
          onClick: () => {
            if (menuFreeSelected) moveFreeObject(menuFreeSelected, -1);
          }
        },
        'sep',
        { label: 'Grupkan', shortcut: 'Ctrl+G', disabled: selectedIds.length < 2, onClick: groupSelectedObjects },
        { label: 'Lepas grup', shortcut: 'Ctrl+Shift+G', onClick: ungroupSelectedObjects }
      ]
    },
    {
      id: 'select',
      label: 'Select',
      items: [
        {
          label: 'Pilih semua',
          shortcut: 'Ctrl+A',
          onClick: () => setSelectedIds(defs.filter((def) => def.visible).map((def) => def.id))
        },
        { label: 'Alat pilih', checked: toolMode === 'select', onClick: () => setToolMode('select') },
        { label: 'Pilih area', checked: toolMode === 'marquee', onClick: () => setToolMode('marquee') },
        'sep',
        { label: 'Batalkan pilihan', disabled: selectedIds.length === 0, onClick: () => setSelectedIds([]) }
      ]
    },
    {
      id: 'image',
      label: 'Image',
      items: [
        {
          label: 'Ganti gambar…',
          disabled: !menuSelImage,
          onClick: () => menuReplaceInputRef.current?.click()
        },
        'sep',
        ...CARD_IMAGE_FILTER_PRESETS.filter((preset) =>
          ['normal', 'grayscale', 'sepia', 'vintage', 'invert'].includes(preset.id)
        ).map((preset) => ({
          label: `Filter: ${preset.label}`,
          disabled: !menuSelImage,
          checked: menuSelImage
            ? Object.entries(preset.patch).every(
                ([key, value]) => (menuSelImage as unknown as Record<string, unknown>)[key] === value
              )
            : false,
          onClick: () => {
            if (menuSelImage) commitUpdate(patchImage(menuSelImage.id, { ...preset.patch }));
          }
        })),
        'sep',
        {
          label: menuSelImage?.maskEnabled ? 'Nonaktifkan mask' : 'Aktifkan mask',
          disabled: !menuSelImage?.maskDataUrl,
          onClick: () => {
            if (menuSelImage) commitUpdate(patchImage(menuSelImage.id, { maskEnabled: !menuSelImage.maskEnabled }));
          }
        },
        {
          label: 'Hapus mask',
          disabled: !menuSelImage?.maskDataUrl,
          onClick: () => {
            if (menuSelImage) {
              commitUpdate(patchImage(menuSelImage.id, { maskDataUrl: undefined, maskEnabled: false }));
              setLabMaskPreview(null);
              labCanvasRef.current = null;
              labSourceRef.current = '';
            }
          }
        },
        {
          label: 'Buka Background Lab',
          disabled: !menuSelImage,
          onClick: () => setTab('properti')
        }
      ]
    },
    {
      id: 'text',
      label: 'Text',
      items: [
        {
          label: 'Tebal',
          checked: !!menuSelCustom?.bold,
          disabled: !menuSelCustom,
          onClick: () => {
            if (menuSelCustom) commitUpdate(patchCustom(menuSelCustom.id, { bold: !menuSelCustom.bold }));
          }
        },
        {
          label: 'Miring',
          checked: !!menuSelCustom?.italic,
          disabled: !menuSelCustom,
          onClick: () => {
            if (menuSelCustom) commitUpdate(patchCustom(menuSelCustom.id, { italic: !menuSelCustom.italic }));
          }
        },
        {
          label: 'Coret',
          checked: !!menuSelCustom?.strike,
          disabled: !menuSelCustom,
          onClick: () => {
            if (menuSelCustom) commitUpdate(patchCustom(menuSelCustom.id, { strike: !menuSelCustom.strike }));
          }
        },
        {
          label: 'Vertikal',
          checked: !!menuSelCustom?.vertical,
          disabled: !menuSelCustom,
          onClick: () => {
            if (menuSelCustom) commitUpdate(patchCustom(menuSelCustom.id, { vertical: !menuSelCustom.vertical }));
          }
        }
      ]
    },
    {
      id: 'effects',
      label: 'Effects',
      items: [
        {
          label: 'Bayangan jatuh',
          checked: (menuFxTarget?.fxShadowBlur ?? 0) > 0,
          disabled: !menuFxTarget,
          onClick: () => applyMenuFx({ fxShadowBlur: (menuFxTarget?.fxShadowBlur ?? 0) > 0 ? 0 : 1.5 })
        },
        {
          label: 'Pendaran (glow)',
          checked: (menuFxTarget?.fxGlowBlur ?? 0) > 0,
          disabled: !menuFxTarget,
          onClick: () => applyMenuFx({ fxGlowBlur: (menuFxTarget?.fxGlowBlur ?? 0) > 0 ? 0 : 3 })
        },
        {
          label: 'Atur ulang efek',
          disabled: !menuFxTarget,
          onClick: () => applyMenuFx({ fxShadowBlur: 0, fxGlowBlur: 0 })
        }
      ]
    },
    {
      id: 'layers',
      label: 'Layers',
      items: [
        { label: 'Buka panel Layer', onClick: () => setTab('layer') },
        {
          label: 'Naikkan layer terpilih',
          disabled: !menuFreeSelected,
          onClick: () => {
            if (menuFreeSelected) moveFreeObject(menuFreeSelected, 1);
          }
        },
        {
          label: 'Turunkan layer terpilih',
          disabled: !menuFreeSelected,
          onClick: () => {
            if (menuFreeSelected) moveFreeObject(menuFreeSelected, -1);
          }
        },
        'sep',
        { label: 'Grupkan', shortcut: 'Ctrl+G', disabled: selectedIds.length < 2, onClick: groupSelectedObjects },
        { label: 'Lepas grup', shortcut: 'Ctrl+Shift+G', onClick: ungroupSelectedObjects }
      ]
    },
    {
      id: 'help',
      label: 'Help',
      items: [
        { label: 'Panduan shortcut', onClick: () => setDialog('help') },
        { label: 'Cari alat…', shortcut: 'Ctrl+K', onClick: () => setDialog('search') },
        'sep',
        {
          label: 'Asisten desain (lokal)…',
          onClick: () => {
            setAssistantFindings(computeAssistantFindings());
            setDialog('assistant');
          }
        },
        'sep',
        { label: 'Mode fokus', checked: focusMode, onClick: () => setFocusMode((v) => !v) },
        { label: `Tentang — versi ${APP_VERSION}`, onClick: () => setDialog('help') }
      ]
    }
  ];

  const visionCss =
    colorVision === 'normal' ? undefined : colorVision === 'mono' ? 'grayscale(1)' : `url(#ep-${colorVision})`;

  const searchResults = menus
    .flatMap((menu) =>
      menu.items
        .filter((item): item is Exclude<MenuEntry, 'sep'> => item !== 'sep')
        .map((item) => ({ menuLabel: menu.label, item }))
    )
    .filter(
      (entry) => !searchQuery.trim() || entry.item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-brand-950 text-white">
      <header className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-brand-900 px-3 py-2 sm:gap-2 sm:px-4">
        <button type="button" onClick={onClose} aria-label="Kembali ke pengaturan" title="Kembali" className={toolBtn}>
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-sm font-bold">Editor Kartu</p>
          <p className="truncate text-xs text-slate-400">
            {sample.student.full_name} · {dims.widthMm} × {dims.heightMm} mm{side === 'back' ? ' · Belakang' : ''}
          </p>
        </div>
        <div
          className="flex shrink-0 items-center gap-0.5 rounded-lg bg-white/10 p-0.5"
          role="tablist"
          aria-label="Sisi kartu"
        >
          {(
            [
              ['front', 'Depan'],
              ['back', 'Belakang']
            ] as const
          ).map(([page, label]) => {
            const thumbScale = Math.min(58 / cardW, 34 / cardH);
            const thumbW = Math.max(10, Math.round(cardW * thumbScale));
            const thumbH = Math.max(10, Math.round(cardH * thumbScale));
            return (
              <button
                key={page}
                type="button"
                role="tab"
                aria-selected={side === page}
                aria-label={`Halaman ${label}`}
                title={`Halaman ${label}`}
                onClick={() => switchSide(page)}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold transition ${
                  side === page ? 'bg-white text-brand-800 shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                <span
                  aria-hidden
                  className="relative hidden shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/25 min-[480px]:block"
                  style={{ width: thumbW, height: thumbH }}
                >
                  <span
                    className="absolute left-0 top-0 origin-top-left"
                    style={{ width: cardW, height: cardH, transform: `scale(${thumbScale})`, pointerEvents: 'none' }}
                  >
                    {!headerThumbs || page === side ? (
                      <span
                        className="absolute inset-0"
                        style={{
                          background:
                            page === 'back'
                              ? 'linear-gradient(135deg, #0b255f, #5cc8f2)'
                              : 'linear-gradient(135deg, #1e4fd6, #5cc8f2)'
                        }}
                      />
                    ) : page === 'back' ? (
                      <StudentCardBack {...sample} groupName={effectiveGroupName} groupDescription={effectiveGroupDescription} groupMemberCount={effectiveGroupCount} template={template} schoolName={schoolName} logoUrl={logoUrl} />
                    ) : (
                      <StudentCard {...sample} groupName={effectiveGroupName} groupDescription={effectiveGroupDescription} groupMemberCount={effectiveGroupCount} template={template} schoolName={schoolName} logoUrl={logoUrl} />
                    )}
                  </span>
                </span>
                {label}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={undo} disabled={past.length === 0} aria-label="Urungkan" title="Urungkan (Ctrl+Z)" className={toolBtn}>
          <Undo2 className="h-5 w-5" />
        </button>
        <button type="button" onClick={redo} disabled={future.length === 0} aria-label="Ulangi" title="Ulangi (Ctrl+Shift+Z)" className={toolBtn}>
          <Redo2 className="h-5 w-5" />
        </button>
        <div className="hidden items-center gap-1 sm:flex" aria-label="Perbesaran kanvas">
          <button type="button" aria-label="Perkecil" onClick={() => setZoom((z) => clamp(z / 1.2, 0.2, 4))} className={toolBtn}>
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-11 text-center text-xs font-semibold text-slate-300">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Perbesar" onClick={() => setZoom((z) => clamp(z * 1.2, 0.2, 4))} className={toolBtn}>
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <button type="button" onClick={fitView} aria-label="Pas ke layar" title="Pas ke layar" className={toolBtn}>
          <Maximize className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => rotateWholeCard(3)}
          aria-label="Putar kartu berlawanan arah jarum jam"
          title="Putar kartu 90° berlawanan arah jarum jam (tukar orientasi)"
          className={toolBtn}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => rotateWholeCard(1)}
          aria-label="Putar kartu searah jarum jam"
          title="Putar kartu 90° searah jarum jam (tukar orientasi)"
          className={toolBtn}
        >
          <RotateCw className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setToolMode('select')} aria-label="Alat pilih" title="Pilih & geser objek" aria-pressed={toolMode === 'select'} className={`${toolBtn} ${toolMode === 'select' ? 'bg-white/15 text-cyan-soft' : ''}`}>
          <MousePointer2 className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setToolMode('marquee')}
          disabled={side === 'back'}
          aria-label="Pilih area"
          title="Pilih area — seret di kanvas untuk memilih banyak objek sekaligus"
          aria-pressed={toolMode === 'marquee'}
          className={`${toolBtn} ${toolMode === 'marquee' ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <BoxSelect className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setToolMode('brush')} disabled={side === 'back'} aria-label="Kuas" title="Kuas — gambar bebas di kanvas" aria-pressed={toolMode === 'brush'} className={`${toolBtn} ${toolMode === 'brush' ? 'bg-white/15 text-cyan-soft' : ''}`}>
          <Brush className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => setToolMode('eraser')} disabled={side === 'back'} aria-label="Penghapus" title="Penghapus goresan" aria-pressed={toolMode === 'eraser'} className={`${toolBtn} ${toolMode === 'eraser' ? 'bg-white/15 text-cyan-soft' : ''}`}>
          <Eraser className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setToolMode('pen')}
          disabled={side === 'back'}
          aria-label="Pena"
          title="Pena — gambar jalur bebas di kanvas"
          aria-pressed={toolMode === 'pen'}
          className={`${toolBtn} ${toolMode === 'pen' ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <PenTool className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setShowGrid((v) => !v)} aria-label="Tampilkan grid" title="Grid pembantu" aria-pressed={showGrid} className={`${toolBtn} ${showGrid ? 'bg-white/15 text-cyan-soft' : ''}`}>
          <LayoutGrid className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => setSnapOn((v) => !v)} aria-label="Magnet snap" title="Snap 0,5 mm" aria-pressed={snapOn} className={`${toolBtn} ${snapOn ? 'bg-white/15 text-cyan-soft' : ''}`}>
          <Magnet className="h-5 w-5" />
        </button>
        <span className="hidden items-center gap-1 text-xs font-medium text-emerald-300 md:inline-flex" title="Template tersimpan otomatis di perangkat">
          <Check className="h-4 w-4" aria-hidden /> {savedAt ? `Tersimpan ${savedAt}` : 'Autosave'}
        </span>
        <button type="button" onClick={toggleFullscreen} aria-label="Layar penuh" title="Layar penuh" className={toolBtn}>
          <Expand className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Menu editor"
          title="Menu editor"
          className={`${toolBtn} ${menuOpen ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <MenuIcon className="h-5 w-5" />
        </button>
        {onViewStudents && (
          <Button variant="secondary" onClick={onViewStudents} className="ml-1 inline-flex" title="Lihat pengaturan siswa & kelompok di halaman utama">
            <Eye className="h-4 w-4" aria-hidden /> View
          </Button>
        )}
        <Button onClick={() => (onPrintRequest ? onPrintRequest(side) : window.print())} className="ml-1 inline-flex">
          <Printer className="h-4 w-4" aria-hidden /> Cetak
        </Button>
      </header>
      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Tutup menu"
            className="fixed inset-0 z-[60] cursor-default bg-brand-950/40"
            onClick={() => setMenuOpen(false)}
          />
          <div
            className="fixed top-16 right-2 z-[65] max-h-[78vh] w-[min(88vw,320px)] overflow-y-auto rounded-2xl bg-white p-2 text-slate-800 shadow-2xl ring-1 ring-slate-200"
            role="menu"
            aria-label="Menu editor"
          >
            <input
              ref={menuTemplateInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void importTemplateJson(event)}
              aria-label="Impor template JSON"
            />
            <input
              ref={menuImageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleAddImage(event)}
              aria-label="Tambah gambar dari menu"
            />
            <input
              ref={menuReplaceInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                if (menuSelImage) void handleReplaceImage(menuSelImage.id, event);
              }}
              aria-label="Ganti gambar dari menu"
            />
            {menus.map((menu) => (
              <div key={menu.id} className="mb-1.5">
                <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {menu.label}
                </p>
                {menu.items.map((item, itemIdx) =>
                  item === 'sep' ? (
                    <div key={itemIdx} className="my-1 border-t border-slate-100" />
                  ) : (
                    <button
                      key={itemIdx}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        item.onClick();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="w-4 shrink-0 text-center font-bold text-brand-700">
                        {item.checked ? '✓' : ''}
                      </span>
                      <span className="flex-1">{item.label}</span>
                      {item.shortcut && <span className="text-[10px] text-slate-400">{item.shortcut}</span>}
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
        </>
      )}
      {panelAutoHidden && narrowView && !focusMode && (
        <button
          type="button"
          onClick={() => setPanelAutoHidden(false)}
          className="fixed right-3 bottom-16 z-40 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-2 text-xs font-semibold text-white shadow-xl"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden /> Panel
        </button>
      )}
      {dialog !== null && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-brand-950/60 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={dialog === 'help' ? 'Panduan editor visual' : dialog === 'search' ? 'Cari alat' : 'Asisten desain lokal'}
          onClick={() => setDialog(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 text-slate-800 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-heading text-base font-bold text-slate-900">
                {dialog === 'help' ? 'Panduan Editor Visual' : dialog === 'search' ? 'Cari Alat' : 'Asisten Desain (lokal)'}
              </p>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setDialog(null)}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {dialog === 'help' && (
              <div className="space-y-2 text-sm text-slate-600">
                {(
                  [
                    ['Ctrl+Z / Ctrl+Shift+Z', 'Urungkan / Ulangi'],
                    ['Ctrl+C / Ctrl+X / Ctrl+V / Ctrl+D', 'Salin / Potong / Tempel / Duplikat objek'],
                    ['Ctrl+A', 'Pilih semua objek yang tampak'],
                    ['Ctrl+G / Ctrl+Shift+G', 'Grupkan / Lepas grup'],
                    ['Delete', 'Hapus objek terpilih'],
                    ['Panah (Alt = halus)', 'Geser objek terpilih'],
                    ['Ctrl+0 / Ctrl+1 / Ctrl++ / Ctrl+−', 'Pas ke layar / Zoom 100% / Perbesar / Perkecil'],
                    ['Ctrl+K', 'Cari alat'],
                    ['Esc', 'Batalkan seleksi area / tutup dialog'],
                    ['Scroll / cubit', 'Zoom kanvas'],
                    ['Dua jari seret', 'Geser kanvas (HP)']
                  ] as Array<[string, string]>
                ).map(([key, desc]) => (
                  <div key={key} className="flex gap-3">
                    <span className="w-48 shrink-0 font-semibold text-slate-800">{key}</span>
                    <span>{desc}</span>
                  </div>
                ))}
                <p className="pt-2 text-xs text-slate-500">
                  E-PRESENSI Visual Editor — versi {APP_VERSION}. Semua alat di menu bar menjalankan fungsi editor
                  yang sama dengan panel dan toolbar.
                </p>
              </div>
            )}
            {dialog === 'search' && (
              <div className="space-y-2">
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari alat atau perintah…"
                  aria-label="Cari alat"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="space-y-1">
                  {searchResults.length === 0 ? (
                    <p className="text-xs text-slate-500">Tidak ada alat yang cocok.</p>
                  ) : (
                    searchResults.map((entry, entryIdx) => (
                      <button
                        key={entryIdx}
                        type="button"
                        disabled={entry.item.disabled}
                        onClick={() => {
                          entry.item.onClick();
                          setDialog(null);
                          setSearchQuery('');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span className="flex-1">{entry.item.label}</span>
                        <span className="text-[10px] text-slate-400">{entry.menuLabel}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
            {dialog === 'assistant' && (
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-slate-500">
                  Pemeriksaan lokal langsung di perangkat (tanpa mengirim data ke mana pun).
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  {assistantFindings.map((finding) => (
                    <li key={finding}>{finding}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
      <div
        className={`flex min-h-0 flex-1 flex-col lg:grid ${
          focusMode
            ? 'lg:grid-cols-1'
            : tab === 'aset'
            ? assetTab === 'siswa'
              ? 'lg:grid-cols-[480px_minmax(0,1fr)_340px] xl:grid-cols-[560px_minmax(0,1fr)_380px]'
              : 'lg:grid-cols-[380px_minmax(0,1fr)_340px] xl:grid-cols-[460px_minmax(0,1fr)_380px]'
            : 'lg:grid-cols-[320px_minmax(0,1fr)_340px] xl:grid-cols-[400px_minmax(0,1fr)_380px]'
        }`}
      >
        <section
          ref={viewportRef}
          data-canvas-bg="1"
          className={`relative order-1 min-h-[240px] flex-1 touch-none overflow-hidden select-none lg:order-2 lg:min-h-0 ${showGrid ? 'bg-blueprint' : ''}`}
          style={{ backgroundColor: '#0a1533' }}
          onPointerDownCapture={onViewportPointerDownCapture}
          onPointerDown={onViewportPointerDown}
          onPointerMove={onViewportPointerMove}
          onPointerUp={onViewportPointerUp}
          onPointerCancel={onViewportPointerUp}
          onWheel={(event) => {
            const factor = Math.exp(-event.deltaY * 0.001);
            zoomAt(event.clientX, event.clientY, zoom * factor);
          }}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes('Files')) {
              event.preventDefault();
              setDropActive(true);
            }
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropActive(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDropActive(false);
            const file = event.dataTransfer.files?.[0];
            if (file) void addImageFromFile(file);
          }}
        >
          {dropActive && (
            <div
              className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-cyan-300 bg-brand-950/70 text-sm font-semibold text-cyan-100"
              aria-hidden
            >
              Lepaskan gambar untuk menambahkan ke kartu
            </div>
          )}
          {marquee && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-40 border border-cyan-300 bg-cyan-300/20"
              style={{
                left: Math.min(marquee.startX, marquee.currentX),
                top: Math.min(marquee.startY, marquee.currentY),
                width: Math.abs(marquee.currentX - marquee.startX),
                height: Math.abs(marquee.currentY - marquee.startY)
              }}
            />
          )}
          {showGrid && (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-5 border-b border-white/10 opacity-70"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)',
                  backgroundSize: `${10 * BASE * zoom}px 100%`,
                  backgroundPositionX: `${pan.x}px`
                }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-5 border-r border-white/10 opacity-70"
                style={{
                  backgroundImage:
                    'linear-gradient(0deg, rgba(255,255,255,0.35) 1px, transparent 1px)',
                  backgroundSize: `100% ${10 * BASE * zoom}px`,
                  backgroundPositionY: `${pan.y}px`
                }}
              />
            </>
          )}
          {toolMode === 'pen' && side === 'front' && (
            <div className="absolute top-3 left-1/2 z-30 flex max-w-[94%] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full bg-white/90 px-3 py-1.5 shadow-lg">
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                Garis
                <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} aria-label="Warna garis pena" className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
              </label>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                Isi
                <input type="color" value={penFill} onChange={(e) => setPenFill(e.target.value)} aria-label="Warna isi pena" className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
              </label>
              <input type="range" min={0.3} max={8} step={0.5} value={penWidth} onChange={(e) => setPenWidth(Number(e.target.value))} aria-label="Ketebalan pena" className="w-20 accent-brand-600" />
              <span className="text-[11px] font-semibold whitespace-nowrap text-slate-600">{penWidth} mm</span>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <input type="checkbox" checked={penSmooth} onChange={(e) => setPenSmooth(e.target.checked)} className="h-3.5 w-3.5 accent-brand-700" /> Halus
              </label>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <input type="checkbox" checked={penClosed} onChange={(e) => setPenClosed(e.target.checked)} className="h-3.5 w-3.5 accent-brand-700" /> Tertutup
              </label>
            </div>
          )}
          {toolMode === 'brush' && (
            <div className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 shadow-lg">
              <input
                type="color"
                value={brushColor}
                onChange={(event) => setBrushColor(event.target.value)}
                aria-label="Warna goresan"
                className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
              />
              <input
                type="range"
                min={0.5}
                max={8}
                step={0.5}
                value={brushWidth}
                onChange={(event) => setBrushWidth(Number(event.target.value))}
                aria-label="Ketebalan goresan"
                className="w-24 accent-brand-600"
              />
              <span className="text-xs font-semibold whitespace-nowrap text-slate-600">{brushWidth} mm</span>
            </div>
          )}
                <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          {(['protan', 'deutan', 'tritan'] as const).map((kind) => (
            <filter key={kind} id={`ep-${kind}`}>
              <feColorMatrix type="matrix" values={COLOR_VISION_MATRICES[kind]} />
            </filter>
          ))}
        </defs>
      </svg>
<div
            className="absolute shadow-2xl shadow-black/60"
            style={{
              left: pan.x,
              top: pan.y,
              width: cardW,
              height: cardH,
              transform: `scale(${zoom})`,
              transformOrigin: '0 0', ...(visionCss ? { filter: visionCss } : {})
            }}
          >
            <div ref={measureRef} className="relative" style={{ width: cardW, height: cardH }}>
              {side === 'back' ? (
                <StudentCardBack
                  student={sample.student}
                  qr={sample.qr}
                  classNameLabel={sample.classNameLabel}
                  groupName={effectiveGroupName}
                  groupDescription={effectiveGroupDescription}
                  groupMemberCount={effectiveGroupCount}
                  template={template}
                  schoolName={schoolName}
                  logoUrl={logoUrl}
                />
              ) : (
                <StudentCard {...sample} groupName={effectiveGroupName} groupDescription={effectiveGroupDescription} groupMemberCount={effectiveGroupCount} template={template} schoolName={schoolName} logoUrl={logoUrl} />
              )}
              {showSafeArea && (template.safeAreaMm ?? 0) > 0 && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute z-40 border border-dashed border-amber-400"
                  style={{ inset: `${template.safeAreaMm}mm` }}
                />
              )}
              {guides.v && (
                <div aria-hidden className="pointer-events-none absolute top-0 bottom-0 w-px bg-gold/80" style={{ left: cardW / 2, zIndex: 40 }} />
              )}
              {guides.h && (
                <div aria-hidden className="pointer-events-none absolute left-0 right-0 h-px bg-gold/80" style={{ top: cardH / 2, zIndex: 40 }} />
              )}
              {side === 'front' && livePoints.length > 1 && (
                <svg
                  aria-hidden
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox={`0 0 ${dims.widthMm} ${dims.heightMm}`}
                  preserveAspectRatio="none"
                  style={{ zIndex: 35 }}
                >
                  <polyline
                    points={livePoints.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke={brushColor}
                    strokeWidth={brushWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              {side === 'front' &&
                selPathItem &&
                selPathItem.points.map((pt, nodeIdx) => (
                  <button
                    key={nodeIdx}
                    type="button"
                    aria-label={`Simpul jalur ${nodeIdx + 1}`}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      captureViewport(event);
                      setSelectedNodeIndex(nodeIdx);
                      setSelectedIds([`path:${selPathItem.id}`]);
                      nodeDragRef.current = {
                        id: selPathItem.id,
                        index: nodeIdx,
                        startX: event.clientX,
                        startY: event.clientY,
                        origX: pt.x,
                        origY: pt.y,
                        anchor: JSON.stringify(template),
                        committed: false
                      };
                    }}
                    className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full ${
                      selectedNodeIndex === nodeIdx ? 'border-brand-600 bg-white' : 'border-brand-500 bg-brand-400'
                    }`}
                    style={{ left: pt.x * BASE, top: pt.y * BASE, zIndex: 45 }}
                  />
                ))}
              {side === 'front' &&
                selPathItem?.bezier &&
                selectedNodeIndex != null &&
                selPathItem.points[selectedNodeIndex] &&
                (() => {
                  const pt = selPathItem.points[selectedNodeIndex];
                  const handles: Array<{ field: 'c1' | 'c2'; x: number; y: number; label: string }> = [
                    { field: 'c1', x: pt.c1x ?? pt.x, y: pt.c1y ?? pt.y, label: 'Gagang masuk simpul' },
                    { field: 'c2', x: pt.c2x ?? pt.x, y: pt.c2y ?? pt.y, label: 'Gagang keluar simpul' }
                  ];
                  return (
                    <>
                      <svg
                        aria-hidden
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        viewBox={`0 0 ${dims.widthMm} ${dims.heightMm}`}
                        preserveAspectRatio="none"
                        style={{ zIndex: 44 }}
                      >
                        <line x1={pt.x} y1={pt.y} x2={handles[0].x} y2={handles[0].y} stroke="#f59e0b" strokeWidth={0.4} />
                        <line x1={pt.x} y1={pt.y} x2={handles[1].x} y2={handles[1].y} stroke="#f59e0b" strokeWidth={0.4} />
                      </svg>
                      {handles.map((handle) => (
                        <button
                          key={handle.field}
                          type="button"
                          aria-label={handle.label}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            captureViewport(event);
                            nodeDragRef.current = {
                              id: selPathItem.id,
                              index: selectedNodeIndex,
                              field: handle.field,
                              startX: event.clientX,
                              startY: event.clientY,
                              origX: handle.x,
                              origY: handle.y,
                              anchor: JSON.stringify(template),
                              committed: false
                            };
                          }}
                          className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-amber-500 bg-amber-300 shadow"
                          style={{ left: handle.x * BASE, top: handle.y * BASE, zIndex: 46 }}
                        />
                      ))}
                    </>
                  );
                })()}
              {side === 'front' && defs.map((def) => {
                const rect = rects[def.id];
                if (!rect) return null;
                const isSelected = selectedIds.includes(def.id);
                const isLocked = locked.includes(def.id);
                return (
                  <div
                    key={def.id}
                    role="button"
                    tabIndex={-1}
                    aria-label={def.label}
                    onPointerDown={(event) => {
                      if (event.ctrlKey || event.metaKey) {
                        event.stopPropagation();
                        setSelectedIds((prev) =>
                          prev.includes(def.id) ? prev.filter((item) => item !== def.id) : [...prev, def.id]
                        );
                        return;
                      }
                      startDrag(event, def.id, 'move');
                    }}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      handleDoubleClick(def.id);
                    }}
                    className="absolute touch-none"
                    style={{
                      left: rect.x,
                      top: rect.y,
                      width: Math.max(10, rect.w),
                      height: Math.max(8, rect.h),
                      padding: 6,
                      margin: -6,
                      boxSizing: 'border-box',
                      cursor: isLocked ? 'not-allowed' : 'move',
                      transform:
                        def.id === 'code' && dragRef.current?.id === 'code'
                          ? `translate(${codeDelta.x}px, ${codeDelta.y}px)`
                          : undefined,
                      zIndex: isSelected ? 30 : 10
                    }}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute"
                      style={{
                        top: 6,
                        left: 6,
                        right: -6,
                        bottom: -6,
                        outline: isSelected ? '2px solid #5cc8f2' : '1px dashed rgba(92,200,242,0.35)',
                        outlineOffset: 1,
                        background: isSelected ? 'rgba(92,200,242,0.08)' : 'transparent'
                      }}
                    />
                    {isSelected && (
                      <>
                        {def.kind !== 'code' && (
                          <>
                            <button
                              type="button"
                              aria-label={`Putar ${def.label}`}
                              title="Putar (seret)"
                              onPointerDown={(event) => startDrag(event, def.id, 'rotate')}
                              className="absolute -top-11 left-1/2 flex h-9 w-9 -translate-x-1/2 touch-none items-center justify-center rounded-full bg-white text-brand-700 shadow-md ring-1 ring-cyan-soft"
                            >
                              <RotateCw className="h-4 w-4" />
                            </button>
                            <span aria-hidden className="absolute -top-2 left-1/2 h-2 w-px -translate-x-1/2 bg-cyan-soft" />
                          </>
                        )}
                        {(def.kind === 'text' || def.kind === 'custom') && (
                          <span
                            aria-hidden
                            className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900/85 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                          >
                            {Math.round((rect.w / BASE) * 10) / 10} × {Math.round((rect.h / BASE) * 10) / 10} mm
                          </span>
                        )}
                        {(def.kind === 'text' || def.kind === 'custom') && (
                          <>
                            <button
                              type="button"
                              aria-label={`Tarik tepi kanan ${def.label}`}
                              title="Tarik tepi kanan (seret)"
                              onPointerDown={(event) => startDrag(event, def.id, 'edge-right')}
                              className="absolute top-1/2 -right-3.5 flex h-7 w-7 -translate-y-1/2 touch-none cursor-ew-resize items-center justify-center"
                            >
                              <span className="block h-3.5 w-1.5 rounded-full bg-cyan-500 shadow" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Tarik tepi kiri ${def.label}`}
                              title="Tarik tepi kiri (seret)"
                              onPointerDown={(event) => startDrag(event, def.id, 'edge-left')}
                              className="absolute top-1/2 -left-3.5 flex h-7 w-7 -translate-y-1/2 touch-none cursor-ew-resize items-center justify-center"
                            >
                              <span className="block h-3.5 w-1.5 rounded-full bg-cyan-500 shadow" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Tarik tepi atas ${def.label}`}
                              title="Tarik tepi atas (seret)"
                              onPointerDown={(event) => startDrag(event, def.id, 'edge-top')}
                              className="absolute -top-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 touch-none cursor-ns-resize items-center justify-center"
                            >
                              <span className="block h-1.5 w-3.5 rounded-full bg-cyan-500 shadow" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Tarik tepi bawah ${def.label}`}
                              title="Tarik tepi bawah (seret)"
                              onPointerDown={(event) => startDrag(event, def.id, 'edge-bottom')}
                              className="absolute -bottom-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 touch-none cursor-ns-resize items-center justify-center"
                            >
                              <span className="block h-1.5 w-3.5 rounded-full bg-cyan-500 shadow" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={`Ubah ukuran ${def.label}`}
                          title="Ubah ukuran (seret)"
                          onPointerDown={(event) => startDrag(event, def.id, 'resize')}
                          className="absolute -right-3.5 -bottom-3.5 h-7 w-7 touch-none cursor-nwse-resize rounded-md border-2 border-cyan-soft bg-white shadow"
                        />
                      </>
                    )}
                  </div>
                );
              })}
              {inlineEdit &&
                rects[inlineEdit.id] &&
                (() => {
                  const r = rects[inlineEdit.id];
                  const kind = kindOf(inlineEdit.id);
                  const ct =
                    kind === 'custom'
                      ? (template.customTexts ?? []).find((item) => `custom:${item.id}` === inlineEdit.id)
                      : undefined;
                  const eid = inlineEdit.id as CardTextElement;
                  const textField = ELEMENT_TEXT_FIELD[eid];
                  const value =
                    kind === 'custom' ? ct?.text ?? '' : textField ? String(template[textField] ?? '') : '';
                  const fontPx =
                    kind === 'custom'
                      ? ct?.fontSize ?? 10
                      : template.textStyles[eid] && template.textStyles[eid].fontSize > 0
                        ? template.textStyles[eid].fontSize
                        : baseFontSize(eid);
                  return (
                    <textarea
                      autoFocus
                      value={value}
                      aria-label="Edit teks langsung di kanvas"
                      onPointerDown={(event) => event.stopPropagation()}
                      onChange={(event) => {
                        if (kind === 'custom' && ct) update(patchCustom(ct.id, { text: event.target.value }));
                        else if (textField)
                          update({ [textField]: event.target.value } as Partial<CardTemplate>);
                      }}
                      onBlur={commitInlineEdit}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          event.preventDefault();
                          cancelInlineEdit();
                        }
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }
                      }}
                      className="absolute z-40 resize-none overflow-hidden rounded bg-white/90 p-1 outline outline-2 outline-cyan-soft"
                      style={{
                        left: r.x,
                        top: r.y,
                        width: Math.max(80, r.w),
                        minHeight: Math.max(24, r.h),
                        fontSize: fontPx * cardFontScale(template),
                        lineHeight: 1.2,
                        textAlign: kind === 'custom' ? (ct?.align ?? 'left') : (template.textStyles[eid]?.align ?? 'left'),
                        fontFamily:
                          kind === 'custom' && ct ? customTextFontStack(ct) : cardTextFontStack(template, eid)
                      }}
                    />
                  );
                })()}
            </div>
          </div>
          <div
            className="absolute right-3 bottom-3 z-30 flex items-center gap-0.5 rounded-full bg-brand-900/95 px-1.5 py-1 shadow-lg ring-1 ring-white/15 backdrop-blur"
            aria-label="Kontrol kanvas"
          >
            <button type="button" onClick={() => zoomCenter(1 / 1.2)} aria-label="Perkecil kanvas" title="Perkecil" className={toolBtn}>
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomCenter(1 / zoom)}
              aria-label="Zoom 100%"
              title="Klik untuk 100%"
              className="min-w-10 rounded-md px-1 text-center text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" onClick={() => zoomCenter(1.2)} aria-label="Perbesar kanvas" title="Perbesar" className={toolBtn}>
              <Plus className="h-4 w-4" />
            </button>
            <span aria-hidden className="mx-0.5 h-4 w-px bg-white/15" />
            <button type="button" onClick={fitView} aria-label="Pas ke layar" title="Pas ke layar" className={toolBtn}>
              <Maximize className="h-4 w-4" />
            </button>
          </div>
          <span className="pointer-events-none absolute top-6 left-3 rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-slate-300 sm:text-[11px]">
            {toolMode === 'marquee' ? 'Seret di kanvas untuk memilih area · Esc untuk batal' : 'Geser area kosong · cubit/scroll untuk zoom'}
          </span>
        </section>

        <div className="order-4 flex gap-1 border-t border-slate-200 bg-white px-3 py-2 lg:hidden" role="tablist" aria-label="Panel editor" style={{ display: focusMode ? 'none' : undefined }}>
          {tabButton('properti', 'Properti', SlidersHorizontal)}
          {tabButton('layer', 'Layer', Layers)}
          {tabButton('aset', 'Aset', LayoutGrid)}
          {tabButton('tambah', 'Tambah', Plus)}
          {tabButton('riwayat', 'Riwayat', HistoryIcon)}
        </div>

        <aside
          className={`order-3 h-[38vh] shrink-0 flex-col gap-2 overflow-y-auto border-t border-slate-200 bg-white p-3 text-slate-800 lg:order-1 lg:h-auto lg:border-r lg:border-t-0 ${
            tab === 'layer' || tab === 'aset' || tab === 'riwayat' ? 'flex' : 'hidden'
          } lg:flex`}
          style={{ display: focusMode || (panelAutoHidden && narrowView) ? 'none' : undefined }}
          aria-label={tab === 'aset' ? 'Aset desain' : tab === 'riwayat' ? 'Riwayat' : 'Layers'}
        >
          <div className="hidden gap-1 lg:flex">
            {tabButton('layer', 'Layer', Layers)}
            {tabButton('aset', 'Aset', LayoutGrid)}
            {tabButton('riwayat', 'Riwayat', HistoryIcon)}
          </div>
          {tab === 'aset' ? (
            <>
              <p className="font-heading text-sm font-bold">Aset Desain</p>
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Jenis aset">
                {(
                  [
                    ['template', 'Template'],
                    ['model', 'Model'],
                    ['siswa', 'Siswa'],
                    ['kelompok', 'Kelompok'],
                    ['cetak', 'Cetak']
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={assetTab === id}
                    onClick={() => setAssetTab(id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      assetTab === id ? 'bg-brand-600 text-white shadow' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="min-w-0">
                {assetTab === 'template' && (workspace?.template ?? <p className="text-xs text-slate-500">Belum ada panel template.</p>)}
                {assetTab === 'model' && (workspace?.models ?? <p className="text-xs text-slate-500">Belum ada model.</p>)}
                {assetTab === 'siswa' && (
                  <>
                    {workspace?.students ?? <p className="text-xs text-slate-500">Belum ada daftar siswa.</p>}
                    {workspace?.studentList}
                  </>
                )}
                {assetTab === 'kelompok' && (workspace?.groups ?? <p className="text-xs text-slate-500">Belum ada kelompok.</p>)}
                {assetTab === 'cetak' && (workspace?.print ?? <p className="text-xs text-slate-500">Pengaturan cetak ada di halaman.</p>)}
              </div>
            </>
          ) : tab === 'riwayat' ? (
            <>
              <p className="font-heading text-sm font-bold">Riwayat</p>
              {riwayatContent}
            </>
          ) : (
            <>
              <p className="font-heading text-sm font-bold">Layer</p>
              {layersContent}
            </>
          )}
        </aside>

        <aside
          className={`order-3 h-[38vh] shrink-0 flex-col overflow-y-auto border-t border-slate-200 bg-white lg:order-3 lg:h-auto lg:border-l lg:border-t-0 ${
            tab === 'layer' || tab === 'aset' || tab === 'riwayat' ? 'hidden' : 'flex'
          } lg:flex`}
          style={{ display: focusMode || (panelAutoHidden && narrowView) ? 'none' : undefined }}
          aria-label="Properti"
        >
          <div className="hidden gap-1 border-b border-slate-100 px-3 py-2 lg:flex">
            {tabButton('properti', 'Properti', SlidersHorizontal)}
            {tabButton('tambah', 'Tambah', Plus)}
          </div>
          <div className="p-3">
            {selectedDef && (
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="font-heading text-sm font-bold text-slate-900">{selectedDef.label}</p>
                <Badge>{selectedDef.kind === 'code' ? 'Kode' : selectedDef.kind === 'photo' ? 'Foto' : selectedDef.kind === 'custom' ? 'Teks bebas' : 'Teks'}</Badge>
              </div>
            )}
            {tab === 'tambah' ? tambahContent : renderProps()}
          </div>
        </aside>
      </div>
    </div>
  );
}
