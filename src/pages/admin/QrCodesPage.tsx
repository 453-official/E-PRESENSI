import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Expand,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FlipHorizontal2,
  History,
  Image as ImageIcon,
  Minus,
  Palette,
  PenLine,
  PenTool,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Maximize,
  Redo2,
  Ruler,
  Search,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2,
  Upload,
  Users
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { CardPrintSheet } from '../../components/CardPrintSheet';
import { CardProjectSection } from '../../components/CardProjectSection';
import { archiveToDriveInBackground } from '../../lib/googleDrive';
import { datedDriveFileName } from '../../lib/driveTaxonomy';
import { StudentCard, type CardPrintItem } from '../../components/StudentCard';
import { StudentCardBack } from '../../components/StudentCardBack';
import {
  Badge,
  Button,
  Card,
  ColorField,
  EmptyState,
  ErrorBanner,
  Field,
  InfoBanner,
  LoadingState,
  Modal,
  NumberField,
  PageHeader,
  SelectInput,
  TextInput
} from '../../components/ui';
import { readText } from '../../lib/storage';
import { loadCardModels, saveCardModels, type CardModelPreset } from '../../lib/templateCollections';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useCardTemplate } from '../../hooks/useCardTemplate';
import { useMeasuredWidth } from '../../lib/useMeasuredWidth';
import { useSchoolSettings } from '../../hooks/useSchoolSettings';
import {
  CARD_DATE_FORMATS,
  CARD_FONTS,
  CARD_PER_PAGE_OPTIONS,
  CARD_TEMPLATE_PRESETS,
  CARD_SIZE_PRESETS,
  CARD_TEXT_ELEMENTS,
  FONT_GROUPS,
  PAGE_FORMATS,
  PAPER_TYPES,
  calculateCodeLayout,
  cardDimensions,
  effectiveCodeSize,
  effectiveGrid,
  normalizeCardTemplate,
  cardPrintWarnings,
  gridForCount,
  pageDimensions,
  printMargins,
  printUsableSize,
  printScaleOf,
  previewPixelScale,
  withPrintFontSettings,
  scaledCardDimensions,
  resolveCodePosition,
  rotateCardTemplate,
  type CardFont,
  type CardTemplate,
  type CardTemplatePreset,
  type CardTextElement,
  type CustomTextItem,
  type TextAlign
} from '../../lib/cardTemplate';
import { groupCodesByStudentGroup, resolveStudentGroup } from '../../lib/groups';
import { recordActivity } from '../../lib/audit';
import { decodeTemplateShare, encodeTemplateShare } from '../../lib/templateShare';
import {
  fetchSyncedTemplate,
  getSyncedMarker,
  noteSyncedTemplate,
  pushSyncedTemplate,
  shouldApplyRemote
} from '../../lib/templateSync';
import {
  addGroupMember,
  createStudentGroup,
  deleteStudentGroup,
  getClasses,
  getQrCodes,
  getStudentGroups,
  getStudents,
  getTeachers,
  removeGroupMember,
  updateStudentGroup
} from '../../lib/api';
import { errorMessage, requireSupabase } from '../../lib/supabase';
import { cardTemplateFonts, ensureGoogleFonts } from '../../lib/fontLoader';
import { formatDateTimeJakarta } from '../../lib/time';

import { studentPhotoUrl } from '../../lib/school';
import {
  STUDENT_IMPORT_MAX_BYTES,
  STUDENT_IMPORT_SAMPLE_CSV,
  parseDelimited,
  parseStudentRows,
  parseStudentImportFile,
  studentWriteRows,
  type StudentImportPreview
} from '../../lib/studentImport';
import { StudioTemplatePreview } from '../../components/StudioTemplatePreview';
import { QrTokenPrintSheet, type QrTokenItem } from '../../components/QrTokenPrintSheet';
import {
  DEFAULT_STUDIO_DATA,
  STUDIO_CATEGORIES,
  STUDIO_TEMPLATES,
  studioTheme,
  type StudioCategory,
  type StudioData,
  type StudioTemplateSpec
} from '../../lib/designStudio';
import type { QrCodeRow, StudentGroupMemberRow, StudentGroupRow } from '../../lib/types';

function presetSizeLabel(preset: CardTemplatePreset): string {
  const dims =
    preset.patch.sizePreset && preset.patch.sizePreset !== 'custom'
      ? CARD_SIZE_PRESETS[preset.patch.sizePreset]
      : undefined;
  if (dims) return `${dims.widthMm} × ${dims.heightMm} mm`;
  if (preset.patch.widthMm && preset.patch.heightMm) return `${preset.patch.widthMm} × ${preset.patch.heightMm} mm`;
  return 'ukuran bebas';
}

const EDITOR_TOOLS = [
  { id: 'ukuran', label: 'Ukuran', icon: Ruler },
  { id: 'teks', label: 'Teks', icon: Type },
  { id: 'warna', label: 'Warna', icon: Palette },
  { id: 'foto', label: 'Pas foto', icon: ImageIcon },
  { id: 'kode', label: 'Kode & Font', icon: QrCode },
  { id: 'elemen', label: 'Elemen', icon: SlidersHorizontal },
  { id: 'bebas', label: 'Teks bebas', icon: PenLine },
  { id: 'belakang', label: 'Belakang', icon: FlipHorizontal2 },
  { id: 'cetak', label: 'Cetak', icon: Printer }
] as const;

const STUDIO_PICK_KEY = 'presensi-studio-current-v1';
const QR_PAGE_SIZE = 10;

interface StudioPick {
  spec: StudioTemplateSpec;
  data: StudioData;
}

/** Template Design Studio terakhir yang dipilih (dibagikan lewat localStorage). */
function readStudioPick(): StudioPick | null {
  try {
    const raw = readText(STUDIO_PICK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioPick>;
    if (!parsed.spec || typeof parsed.spec.widthMm !== 'number' || typeof parsed.spec.name !== 'string') return null;
    return {
      spec: parsed.spec,
      data: { ...DEFAULT_STUDIO_DATA, ...(parsed.data ?? {}) }
    };
  } catch {
    return null;
  }
}

type MyPreset = CardModelPreset;

function ToggleField({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-9 items-center gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-brand-700"
      />
      {label}
    </label>
  );
}

function FontField({
  label,
  family,
  customStack,
  color,
  onFamilyChange,
  onCustomStackChange,
  onColorChange
}: {
  label: string;
  family: CardFont;
  customStack: string;
  color?: string;
  onFamilyChange: (family: CardFont) => void;
  onCustomStackChange: (stack: string) => void;
  onColorChange?: (color: string) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <Field label={label}>
        <SelectInput value={family} onChange={(event) => onFamilyChange(event.target.value as CardFont)}>
          {FONT_GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {Object.entries(CARD_FONTS)
                .filter(([, font]) => font.group === group)
                .map(([key, font]) => (
                  <option key={key} value={key}>
                    {font.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </SelectInput>
      </Field>
      {family === 'custom' && (
        <div className="mt-2">
          <Field label="Stack font sendiri" hint="Contoh: Bookman Old Style, Garamond, serif.">
            <TextInput
              value={customStack}
              onChange={(event) => onCustomStackChange(event.target.value)}
              placeholder="Verdana, Geneva, sans-serif"
              maxLength={200}
            />
          </Field>
        </div>
      )}
      {color && onColorChange && (
        <div className="mt-2 flex items-center gap-2">
          <span className="whitespace-nowrap text-xs text-slate-600">Warna</span>
          <input
            type="color"
            aria-label={`Warna ${label}`}
            value={color}
            onChange={(event) => onColorChange(event.target.value)}
            className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
          <TextInput
            aria-label={`Kode warna ${label}`}
            value={color}
            onChange={(event) => onColorChange(event.target.value)}
            spellCheck={false}
            maxLength={7}
          />
        </div>
      )}
    </div>
  );
}

function TemplateSection({
  open,
  children
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-4">{children}</div>;
}


/** Pratinjau tile template: digambar hanya saat terlihat di layar agar tab Aset tidak membeku. */
function PresetTilePreview({
  merged,
  sampleItem,
  schoolName,
  logoUrl,
  scale,
  swatch
}: {
  merged: CardTemplate;
  sampleItem: CardPrintItem | null;
  schoolName: string;
  logoUrl: string | null;
  scale: number;
  swatch: [string, string];
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <span ref={ref} className="relative block overflow-hidden rounded-lg bg-slate-100" style={{ height: 84 }}>
      {visible && sampleItem ? (
        <span className="absolute top-1/2 left-1/2 origin-center" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          <StudentCard {...sampleItem} template={merged} schoolName={schoolName} logoUrl={logoUrl} />
        </span>
      ) : (
        <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${swatch[0]}, ${swatch[1]})` }} />
      )}
    </span>
  );
}

/** Daftar tile model kartu — hanya dijalankan saat tab Aset benar-benar dibuka. */
function ModelLibraryTiles({
  template,
  myPresets,
  templateSearch,
  sampleItem,
  schoolName,
  logoUrl,
  presetPick,
  onApply
}: {
  template: CardTemplate;
  myPresets: MyPreset[];
  templateSearch: string;
  sampleItem: CardPrintItem | null;
  schoolName: string;
  logoUrl: string | null;
  presetPick: string;
  onApply: (value: string) => void;
}) {
  const tiles = useMemo(() => {
    const term = templateSearch.trim().toLowerCase();
    const builtins = CARD_TEMPLATE_PRESETS.filter(
      (preset) => !term || `${preset.label} ${preset.description}`.toLowerCase().includes(term)
    );
    const mines = myPresets.filter((preset) => !term || preset.name.toLowerCase().includes(term));
    return [
      ...builtins.map((preset) => ({
        id: `preset:${preset.id}`,
        label: preset.label,
        sub: presetSizeLabel(preset),
        swatch: preset.swatch,
        merged: { ...template, ...preset.patch }
      })),
      ...mines.map((preset) => ({
        id: `mine:${preset.id}`,
        label: preset.name,
        sub: 'Model saya',
        swatch: [preset.patch.backgroundColor ?? '#1e4fd6', preset.patch.backgroundGradientTo ?? '#5cc8f2'] as [string, string],
        merged: { ...template, ...preset.patch }
      }))
    ];
  }, [template, myPresets, templateSearch]);

  if (tiles.length === 0) {
    return <p className="col-span-full py-3 text-center text-xs text-slate-500">Tidak ada template yang cocok.</p>;
  }
  return (
    <>
      {tiles.map((tile) => {
        const dims = cardDimensions(tile.merged);
        const scale = Math.min(132 / (dims.widthMm * 3.7795), 80 / (dims.heightMm * 3.7795));
        const active = presetPick === tile.id;
        return (
          <button
            key={tile.id}
            type="button"
            onClick={() => onApply(tile.id)}
            title={tile.label}
            aria-pressed={active}
            className={`rounded-2xl border p-1.5 text-left transition hover:shadow-card ${
              active ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/40' : 'border-slate-200 bg-white/80'
            }`}
          >
            <PresetTilePreview merged={tile.merged} sampleItem={sampleItem} schoolName={schoolName} logoUrl={logoUrl} scale={scale} swatch={tile.swatch} />
            <span className="mt-1 block truncate text-[11px] font-bold text-slate-800">{tile.label}</span>
            <span className="block truncate text-[10px] text-slate-400">{tile.sub}</span>
          </button>
        );
      })}
    </>
  );
}

/** Editor visual besar (7 ribu baris) dimuat hanya saat tombol edit ditekan. */
const CardVisualEditor = lazy(() =>
  import('../../components/CardVisualEditor').then((module) => ({ default: module.CardVisualEditor }))
);

export function QrCodesPage() {
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [students, codes, classes, teachers] = await Promise.all([
      getStudents(),
      getQrCodes(),
      getClasses(),
      getTeachers().catch(() => [])
    ]);
    const groupData = await getStudentGroups().catch(
      () => ({ groups: [] as StudentGroupRow[], members: [] as StudentGroupMemberRow[] })
    );
    return { students, codes, classes, teachers, groups: groupData.groups, members: groupData.members };
  }, []);
  const { schoolName, logoUrl } = useSchoolSettings();
  const { template, update, reset } = useCardTemplate();
  const templateRef = useRef(template);
  templateRef.current = template;

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [positionTouched, setPositionTouched] = useState(false);
  const [search, setSearch] = useState('');
  const [openSection, setOpenSection] = useState('ukuran');
  const [elementKey, setElementKey] = useState<CardTextElement>(CARD_TEXT_ELEMENTS[0].key);
  const [presetName, setPresetName] = useState('');
  const [presetPick, setPresetPick] = useState('');
  const [zoom, setZoom] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.6 : 1
  );
  // Kanvas pratinjau otomatis menyesuaikan lebar layar (termasuk saat HP diputar);
  // tombol +/- mematikan mode otomatis, tombol Fit mengaktifkannya lagi.
  const [autoFit, setAutoFit] = useState(true);
  const [previewWidth, setPreviewWidth] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const canvasTool =
    'rounded-lg bg-white/80 p-1.5 text-slate-600 ring-1 ring-slate-200 transition hover:text-brand-800 disabled:cursor-not-allowed disabled:opacity-40';
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [managingGroupId, setManagingGroupId] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [groupBusy, setGroupBusy] = useState(false);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [previewGroupId, setPreviewGroupId] = useState<string | null>(null);
  const [pickerGroupView, setPickerGroupView] = useState(false);
  const [collapsedPickerGroups, setCollapsedPickerGroups] = useState<string[]>([]);
  const [fontError, setFontError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [pickedStudents, setPickedStudents] = useState<Set<string>>(new Set());
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [classFilter, setClassFilter] = useState('');
  const [studentSort, setStudentSort] = useState<'nama' | 'kelas' | 'nis'>('nama');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [studioPick, setStudioPick] = useState<StudioPick | null>(() => readStudioPick());
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState<'semua' | 'aktif' | 'nonaktif' | 'tanpa'>('semua');
  const [listPage, setListPage] = useState(1);
  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardPresetId, setWizardPresetId] = useState('current');
  const [wizardSearch, setWizardSearch] = useState('');
  const [wizardClass, setWizardClass] = useState('all');
  const [wizardSelected, setWizardSelected] = useState<Set<string>>(new Set());
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [printPageIndex, setPrintPageIndex] = useState(0);
  // Lembar cetak berisi SEMUA kartu; baru dimount saat benar-benar dicetak
  // agar ratusan QR/foto tidak dimuat saat halaman sedang diedit.
  const [printSheetActive, setPrintSheetActive] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [printLayoutMode, setPrintLayoutMode] = useState<'auto' | 'manual'>('auto');
  const [printCols, setPrintCols] = useState(2);
  const [printRows, setPrintRows] = useState(4);
  const [printMarginsState, setPrintMarginsState] = useState({ top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0, corner: 0 });
  const [printScaleState, setPrintScaleState] = useState(100);
  const [printFontScaleState, setPrintFontScaleState] = useState(100);
  const [printFontColorState, setPrintFontColorState] = useState<'design' | 'white' | 'black'>('design');
  const [printSideState, setPrintSideState] = useState<'front' | 'back' | 'both'>('front');
  const [dialogPreviewRef, dialogPreviewW] = useMeasuredWidth();
  const [printGap, setPrintGap] = useState(0);
  const [printPaperFormat, setPrintPaperFormat] = useState<CardTemplate['pageFormat']>('A4');
  const [printPaperType, setPrintPaperType] = useState<NonNullable<CardTemplate['paperType']>>('hvs');
  const [bgResolution, setBgResolution] = useState<{
    front?: { width: number; height: number };
    back?: { width: number; height: number };
  }>({});

  useEffect(() => {
    let alive = true;
    const load = (url: string | null, slot: 'front' | 'back') => {
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        if (alive) {
          setBgResolution((prev) => ({ ...prev, [slot]: { width: img.naturalWidth, height: img.naturalHeight } }));
        }
      };
      img.src = url;
    };
    load(template.backgroundImageDataUrl, 'front');
    load(template.backBackgroundImageDataUrl, 'back');
    return () => {
      alive = false;
    };
  }, [template.backgroundImageDataUrl, template.backBackgroundImageDataUrl]);
  const [toasts, setToasts] = useState<Array<{ id: number; message: string; tone: 'success' | 'error' | 'info' }>>(
    []
  );
  const [confirmState, setConfirmState] = useState<null | {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void;
  }>(null);
  const [qrPrintIds, setQrPrintIds] = useState<string[]>([]);
  const [qrPrintCols, setQrPrintCols] = useState(4);
  const [qrPrintSize, setQrPrintSize] = useState(30);
  const [templateSearch, setTemplateSearch] = useState('');
  const [libraryTab, setLibraryTab] = useState<'kartu' | 'studio'>('kartu');
  const [previewSide, setPreviewSide] = useState<'depan' | 'belakang'>('depan');
  const [previewOnly, setPreviewOnly] = useState(false);
  const [studioCategory, setStudioCategory] = useState<StudioCategory>('kartu');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [historyTick, setHistoryTick] = useState(0);
  const cardExportRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<{ past: CardTemplate[]; future: CardTemplate[] }>({ past: [], future: [] });
  const historyLastRef = useRef<CardTemplate>(template);
  const historySkipRef = useRef(false);
  const [myPresets, setMyPresets] = useState<MyPreset[]>(loadCardModels);
  const previewRef = useRef<HTMLDivElement>(null);

  const studentsById = useMemo(
    () => new Map((data?.students ?? []).map((s) => [s.id, s])),
    [data?.students]
  );
  const classesById = useMemo(
    () => new Map((data?.classes ?? []).map((c) => [c.id, c])),
    [data?.classes]
  );
  const activeCodes = useMemo(() => data?.codes.filter((code) => code.is_active) ?? [], [data?.codes]);
  const resolvedGroupByStudent = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveStudentGroup>>();
    for (const code of activeCodes) {
      if (!map.has(code.student_id)) {
        map.set(code.student_id, resolveStudentGroup(code.student_id, data?.groups ?? [], data?.members ?? [], activeGroupId));
      }
    }
    return map;
  }, [activeCodes, data?.groups, data?.members, activeGroupId]);
  const printItems: CardPrintItem[] = useMemo(
    () =>
      activeCodes.flatMap((code) => {
        if (excluded.includes(code.id)) return [];
        const student = studentsById.get(code.student_id);
        if (!student) return [];
        const grp = resolvedGroupByStudent.get(student.id) ?? undefined;
        return [
          {
            student,
            qr: code,
            classNameLabel: classesById.get(student.class_id ?? '')?.name ?? '',
            groupName: grp?.name,
            groupDescription: grp?.description,
            groupMemberCount: grp?.memberCount
          }
        ];
      }),
    [activeCodes, excluded, studentsById, classesById, resolvedGroupByStudent]
  );

  const sampleItem: CardPrintItem | null =
    printItems[0] ??
    (() => {
      const student = data?.students.find((item) => item.is_active) ?? data?.students[0];
      if (!student) return null;
      const grp = resolveStudentGroup(student.id, data?.groups ?? [], data?.members ?? [], activeGroupId);
      return {
        student,
        qr: {
          id: 'preview',
          student_id: student.id,
          payload: 'SiKANDA 45-3',
          is_active: true,
          issued_at: new Date().toISOString()
        } as unknown as QrCodeRow,
        classNameLabel: data?.classes.find((item) => item.id === student.class_id)?.name ?? '',
        groupName: grp?.name,
        groupDescription: grp?.description,
        groupMemberCount: grp?.memberCount
      } satisfies CardPrintItem;
    })();

  const activeGroup = (data?.groups ?? []).find((group) => group.id === activeGroupId) ?? null;
  const activeStudentsForGroup = useMemo(() => {
    const term = memberSearch.trim().toLowerCase();
    return (data?.students ?? []).filter((student) => {
      if (!student.is_active) return false;
      if (!term) return true;
      return (
        student.full_name.toLowerCase().includes(term) ||
        (student.nis ?? '').toLowerCase().includes(term) ||
        (student.nisn ?? '').toLowerCase().includes(term)
      );
    });
  }, [data?.students, memberSearch]);

  const keyword = search.trim().toLowerCase();
  const studentMatches = (studentId: string) => {
    if (!keyword) return true;
    const student = studentsById.get(studentId);
    if (!student) return false;
    return (
      student.full_name.toLowerCase().includes(keyword) ||
      (student.nis ?? '').toLowerCase().includes(keyword) ||
      (student.nisn ?? '').toLowerCase().includes(keyword)
    );
  };
  const codesByStudent = useMemo(() => {
    const map = new Map<string, QrCodeRow[]>();
    for (const code of data?.codes ?? []) {
      const list = map.get(code.student_id) ?? [];
      list.push(code);
      map.set(code.student_id, list);
    }
    for (const list of map.values()) list.sort((a, b) => b.issued_at.localeCompare(a.issued_at));
    return map;
  }, [data]);
  const latestCode = (studentId: string) => codesByStudent.get(studentId)?.[0] ?? null;
  const activeCodeFor = (studentId: string) => codesByStudent.get(studentId)?.find((code) => code.is_active) ?? null;
  const qrStatusOf = (studentId: string): 'aktif' | 'nonaktif' | 'tanpa' =>
    activeCodeFor(studentId) ? 'aktif' : latestCode(studentId) ? 'nonaktif' : 'tanpa';

  const filteredCodes = useMemo(
    () =>
      activeCodes.filter((code) => {
        if (removedIds.includes(code.student_id)) return false;
        if (!keyword) return true;
        const student = studentsById.get(code.student_id);
        if (!student) return false;
        return (
          student.full_name.toLowerCase().includes(keyword) ||
          (student.nis ?? '').toLowerCase().includes(keyword) ||
          (student.nisn ?? '').toLowerCase().includes(keyword)
        );
      }),
    [activeCodes, studentsById, keyword, removedIds]
  );
  const pickerGroupSections = useMemo(
    () => groupCodesByStudentGroup(filteredCodes, data?.groups ?? [], data?.members ?? []),
    [filteredCodes, data?.groups, data?.members]
  );
  const togglePickerGroup = (key: string) =>
    setCollapsedPickerGroups((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  const renderPickerCode = (code: QrCodeRow) => {
    const student = studentsById.get(code.student_id);
    const checked = !excluded.includes(code.id);
    return (
      <label key={code.id} className="flex items-center gap-2.5 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={checked}
          onChange={() => {
            setActiveGroupId(null);
            setPreviewGroupId(null);
            setExcluded((current) => (checked ? [...current, code.id] : current.filter((id) => id !== code.id)));
          }}
          className="h-4 w-4 shrink-0 accent-brand-700"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{student?.full_name ?? code.student_id}</span>
          <span className="block text-[11px] text-slate-400">
            NIS {student?.nis ?? '-'} · Terbit {formatDateTimeJakarta(code.issued_at)}
          </span>
        </span>
      </label>
    );
  };
  const filteredStudents = (data?.students ?? [])
    .filter(
      (student) =>
        student.is_active &&
        studentMatches(student.id) &&
        !removedIds.includes(student.id) &&
        (!classFilter || student.class_id === classFilter) &&
        (statusFilter === 'semua' || qrStatusOf(student.id) === statusFilter)
    )
    .sort((a, b) => {
      if (studentSort === 'kelas') {
        const ca = data?.classes.find((item) => item.id === a.class_id)?.name ?? '';
        const cb = data?.classes.find((item) => item.id === b.class_id)?.name ?? '';
        return ca.localeCompare(cb) || a.full_name.localeCompare(b.full_name);
      }
      if (studentSort === 'nis') return (a.nisn ?? a.nis ?? '').localeCompare(b.nisn ?? b.nis ?? '');
      return a.full_name.localeCompare(b.full_name);
    });
  const removedStudents = (data?.students ?? []).filter((student) => removedIds.includes(student.id));
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / QR_PAGE_SIZE));
  const safePage = Math.min(listPage, totalPages);
  const pagedStudents = filteredStudents.slice((safePage - 1) * QR_PAGE_SIZE, safePage * QR_PAGE_SIZE);
  const allFilteredPicked =
    filteredStudents.length > 0 && filteredStudents.every((student) => pickedStudents.has(student.id));

  const togglePick = (id: string) =>
    setPickedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const togglePickAll = () =>
    setPickedStudents((prev) => {
      const next = new Set(prev);
      if (allFilteredPicked) filteredStudents.forEach((student) => next.delete(student.id));
      else filteredStudents.forEach((student) => next.add(student.id));
      return next;
    });

  useEffect(() => {
    setListPage(1);
  }, [search, classFilter, statusFilter, studentSort, removedIds.length]);

  const previewStudent = (data?.students ?? []).find((student) => student.id === previewStudentId) ?? null;
  const revokedCodes = useMemo(
    () =>
      (data?.codes ?? [])
        .filter((code) => !code.is_active)
        .sort((a, b) => (b.revoked_at ?? b.issued_at).localeCompare(a.revoked_at ?? a.issued_at)),
    [data]
  );
  const qrPrintItems: QrTokenItem[] = qrPrintIds.flatMap((id) => {
    const student = data?.students.find((item) => item.id === id);
    const code = activeCodeFor(id);
    if (!student || !code) return [];
    return [
      {
        payload: code.payload,
        name: student.full_name,
        idNumber: student.nisn ?? student.nis ?? '-',
        classLabel: data?.classes.find((item) => item.id === student.class_id)?.name ?? '',
        category: 'Kartu Presensi'
      }
    ];
  });

  const importMemo = useMemo<{ preview: StudentImportPreview | null; error: string | null }>(() => {
    if (!data || !importText.trim()) return { preview: null, error: null };
    try {
      return {
        preview: parseStudentRows(parseDelimited(importText), {
          classes: data.classes,
          existing: data.students,
          updateExisting
        }),
        error: null
      };
    } catch (caught) {
      return { preview: null, error: caught instanceof Error ? caught.message : 'Berkas impor tidak valid.' };
    }
  }, [importText, data, updateExisting]);

  const card = cardDimensions(template);
  const page = pageDimensions(template);
  const grid = effectiveGrid(template);

  // Lebar kanvas diukur ulang saat layar berubah/rotasi.
  useEffect(() => {
    const element = previewRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setPreviewWidth(element.clientWidth));
    observer.observe(element);
    setPreviewWidth(element.clientWidth);
    return () => observer.disconnect();
  }, [data]);

  const previewCardWidth = card.widthMm * 3.7795;
  const previewCardHeight = card.heightMm * 3.7795;
  // Kanvas hanya menggambar SATU kartu agar ringan; kartu lain digenerate saat cetak.
  const activePreviewIndex = printItems.length > 0 ? Math.min(previewIndex, printItems.length - 1) : 0;
  const previewItem = printItems[activePreviewIndex] ?? null;
  const templateFontsKey = cardTemplateFonts(template).sort().join('|');
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    ensureGoogleFonts(cardTemplateFonts(template));
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) setFontTick((tick) => tick + 1);
    });
    return () => {
      alive = false;
    };
    // Cukup saat daftar font yang dipakai berubah, bukan tiap gerakan kanvas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateFontsKey]);
  const previewNaturalWidth = previewCardWidth;
  const fitZoom =
    previewWidth > 0 && previewNaturalWidth > 0
      ? Math.max(0.2, Math.min(2.5, (previewWidth - 32) / previewNaturalWidth))
      : 1;
  const effectiveZoom = autoFit ? fitZoom : zoom;

  const selectedPreset = CARD_TEMPLATE_PRESETS.find((preset) => presetPick === `preset:${preset.id}`) ?? null;
  const codeLayout = calculateCodeLayout(template);
  const codeEffectiveSize = effectiveCodeSize(template);
  const resolvedPosition = resolveCodePosition(template);

  useEffect(() => {
    setPreviewIndex((current) => (printItems.length === 0 ? 0 : Math.min(current, printItems.length - 1)));
  }, [printItems.length]);
  const positionLabel =
    resolvedPosition === 'left'
      ? 'kiri'
      : resolvedPosition === 'right'
        ? 'kanan'
        : resolvedPosition === 'top'
          ? 'atas'
          : 'bawah';

  // Bila posisi diubah dari panel pengaturan, tampilkan pratinjau yang berubah.
  useEffect(() => {
    if (!positionTouched) return;
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [template.codePosition, positionTouched]);

  const handleCustomFont = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFontError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    const format =
      ext === 'woff2' ? 'woff2' : ext === 'woff' ? 'woff' : ext === 'ttf' ? 'truetype' : ext === 'otf' ? 'opentype' : null;
    if (!format) {
      setFontError('Format font harus .woff, .woff2, .ttf, atau .otf.');
      return;
    }
    if (file.size > 1_500_000) {
      setFontError('Berkas font terlalu besar (maksimal 1,5 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl.startsWith('data:')) {
        setFontError('Font tidak dapat dibaca.');
        return;
      }
      update({
        customFontFace: { family: 'KartuCustom', format, dataUrl },
        fontFamily: 'custom',
        customFontStack: "'KartuCustom', sans-serif"
      });
    };
    reader.onerror = () => setFontError('Font tidak dapat dibaca.');
    reader.readAsDataURL(file);
  };

  const persistMyPresets = (list: MyPreset[]) => {
    setMyPresets(list);
    saveCardModels(list);
  };

  const saveMyPreset = () => {
    const name = presetName.trim();
    if (!name) return;
    const { backgroundImageDataUrl: _bg, backBackgroundImageDataUrl: _backBg, customFontFace: _font, ...patch } = template;
    persistMyPresets([...myPresets, { id: `mine-${Date.now()}`, name, patch }]);
    setPresetName('');
  };

  const applyPresetValue = (value: string) => {
    setPresetPick(value);
    const builtin = value.startsWith('preset:')
      ? CARD_TEMPLATE_PRESETS.find((preset) => `preset:${preset.id}` === value)
      : undefined;
    const patch = builtin?.patch ?? (value.startsWith('mine:')
      ? myPresets.find((preset) => `mine:${preset.id}` === value)?.patch
      : undefined);
    if (!patch) return;
    if (builtin && patch.fontFamily) {
      // Font bawaan tema diterapkan ke seluruh elemen teks (payload tetap monospace).
      const font = patch.fontFamily;
      const textFonts = Object.fromEntries(
        CARD_TEXT_ELEMENTS.map((element) => [element.key, element.key === 'payload' ? 'mono' : font])
      ) as CardTemplate['textFonts'];
      update({ ...patch, textFonts });
    } else {
      update(patch);
    }
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Model yang dipilih dari Pustaka Desain dibuka lewat ?model=<id>.
  const modelQueryApplied = useRef(false);
  useEffect(() => {
    if (modelQueryApplied.current) return;
    const modelId = new URLSearchParams(window.location.search).get('model');
    if (!modelId) return;
    modelQueryApplied.current = true;
    if (myPresets.some((preset) => preset.id === modelId)) applyPresetValue(`mine:${modelId}`);
    const clean = new URL(window.location.href);
    clean.searchParams.delete('model');
    window.history.replaceState({}, '', clean.toString());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myPresets]);

  const pickTool = (id: string) => {
    setOpenSection(openSection === id ? '' : id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      requestAnimationFrame(() =>
        document.getElementById('editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      );
    }
  };

  const createGroup = async () => {
    const name = groupName.trim();
    if (!name) return;
    setGroupError(null);
    setGroupBusy(true);
    try {
      await createStudentGroup({ name, description: groupDesc.trim() });
      setGroupName('');
      setGroupDesc('');
      reload();
    } catch (caught) {
      setGroupError(errorMessage(caught));
    } finally {
      setGroupBusy(false);
    }
  };

  /** Simpan nama/keterangan kelompok sekali untuk semua kartu anggotanya (variabel {group}). */
  const saveGroupEdit = async (event: FormEvent<HTMLFormElement>, groupId: string) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('group-name') ?? '').trim();
    const description = String(data.get('group-desc') ?? '').trim();
    if (!name) return;
    setGroupError(null);
    setGroupBusy(true);
    try {
      await updateStudentGroup(groupId, { name, description });
      reload();
    } catch (caught) {
      setGroupError(errorMessage(caught));
    } finally {
      setGroupBusy(false);
    }
  };

  const toggleMember = async (groupId: string, studentId: string, isMember: boolean) => {
    setGroupError(null);
    try {
      if (isMember) await removeGroupMember(groupId, studentId);
      else await addGroupMember(groupId, studentId);
      reload();
    } catch (caught) {
      setGroupError(errorMessage(caught));
    }
  };

  const removeGroup = async (groupId: string) => {
    setGroupError(null);
    try {
      await deleteStudentGroup(groupId);
      if (activeGroupId === groupId) setActiveGroupId(null);
      if (previewGroupId === groupId) setPreviewGroupId(null);
      reload();
    } catch (caught) {
      setGroupError(errorMessage(caught));
    }
  };

  const applyGroup = (groupId: string) => {
    const memberIds = new Set(
      (data?.members ?? []).filter((member) => member.group_id === groupId).map((member) => member.student_id)
    );
    setExcluded(activeCodes.filter((code) => !memberIds.has(code.student_id)).map((code) => code.id));
    setActiveGroupId(groupId);
    setPreviewGroupId(groupId);
  };

  const clearGroup = () => {
    setActiveGroupId(null);
    setPreviewGroupId(null);
    setExcluded([]);
  };

  /** Tutup editor lalu gulir ke bagian pengaturan siswa/kelompok di halaman utama. */
  const goToMainSettings = (id: string) => {
    setEditorOpen(false);
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
    );
  };

  const issue = async (studentId: string) => {
    setBusyId(studentId);
    setActionError(null);
    try {
      const { error: rpcError } = await requireSupabase().rpc('issue_student_qr_code', {
        p_student_id: studentId
      });
      if (rpcError) throw new Error(errorMessage(rpcError));
      reload();
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  // Deteksi ulang data & template Studio saat kembali ke tab ini.
  useEffect(() => {
    const onFocus = () => {
      setStudioPick(readStudioPick());
      reload();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [reload]);

  const issueMany = async (ids: string[]) => {
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setActionError(null);
    setNotice(null);
    let done = 0;
    let failed = 0;
    try {
      const client = requireSupabase();
      for (const id of ids) {
        const { error: rpcError } = await client.rpc('issue_student_qr_code', { p_student_id: id });
        if (rpcError) failed += 1;
        else done += 1;
      }
      reload();
      setNotice(`${done} kartu diterbitkan${failed ? `, ${failed} gagal` : ''}.`);
      setPickedStudents(new Set());
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setBulkBusy(false);
    }
  };

  // Riwayat template untuk Undo/Redo: satu entri per jeda pengeditan (bukan per gerakan).
  useEffect(() => {
    if (historySkipRef.current) {
      historySkipRef.current = false;
      historyLastRef.current = template;
      return;
    }
    const timeout = window.setTimeout(() => {
      const last = historyLastRef.current;
      if (JSON.stringify(last) === JSON.stringify(template)) return;
      historyRef.current.past.push(last);
      if (historyRef.current.past.length > 30) historyRef.current.past.shift();
      historyRef.current.future = [];
      historyLastRef.current = template;
      setSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      setHistoryTick((tick) => tick + 1);
    }, 600);
    return () => window.clearTimeout(timeout);
  }, [template]);

  const canUndo = historyTick >= 0 && historyRef.current.past.length > 0;
  const canRedo = historyTick >= 0 && historyRef.current.future.length > 0;

  const undo = () => {
    const prev = historyRef.current.past.pop();
    if (!prev) return;
    historyRef.current.future.push(template);
    historySkipRef.current = true;
    historyLastRef.current = prev;
    update(prev);
    setHistoryTick((tick) => tick + 1);
  };

  const redo = () => {
    const next = historyRef.current.future.pop();
    if (!next) return;
    historyRef.current.past.push(template);
    historySkipRef.current = true;
    historyLastRef.current = next;
    update(next);
    setHistoryTick((tick) => tick + 1);
  };

  const togglePreviewOnly = () => {
    setPreviewOnly((value) => {
      const next = !value;
      if (next) requestAnimationFrame(() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      return next;
    });
  };

  const fitCanvas = () => setAutoFit(true);

  const toggleCanvasFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void previewRef.current?.requestFullscreen?.().catch(() => setAutoFit(true));
  };

  const exportCardImage = async (kind: 'png' | 'jpeg') => {
    const node = cardExportRef.current;
    if (!node) return;
    try {
      const { toPng, toJpeg } = await import('html-to-image');
      const options = { pixelRatio: 3, cacheBust: true, quality: 0.92 };
      const url = kind === 'png' ? await toPng(node, options) : await toJpeg(node, options);
      const anchor = document.createElement('a');
      anchor.href = url;
      const name = previewItem?.student.full_name ?? printItems[0]?.student.full_name ?? 'kartu';
      anchor.download = `kartu-${name.replace(/[^\w.-]+/g, '_')}.${kind === 'jpeg' ? 'jpg' : 'png'}`;
      anchor.click();
      pushToast(`Kartu diekspor sebagai ${kind === 'jpeg' ? 'JPG' : 'PNG'}.`);
    } catch {
      pushToast('Ekspor gambar gagal di perangkat ini. Gunakan Cetak → Simpan sebagai PDF.', 'error');
    }
  };

  /** Pengaturan cetak bawaan sedia kala (sebelum perubahan margin halaman penuh). */
  const printResetPatch: Partial<CardTemplate> = {
    pageFormat: 'A4',
    paperType: 'hvs',
    pageOrientation: 'portrait',
    cardsPerPageAuto: true,
    cardsPerPage: 4,
    gridColumns: undefined,
    gridRows: undefined,
    pageMarginMm: 10,
    pageMarginTopMm: 10,
    pageMarginRightMm: 10,
    pageMarginBottomMm: 10,
    pageMarginLeftMm: 10,
    pageHeaderMm: 0,
    pageFooterMm: 0,
    pageCornerRadiusMm: 0,
    printScale: 100,
    gapMm: 5,
    bleedMm: 0,
    safeAreaMm: 0,
    cutMarks: true,
    printMode: 'front'
  };

  const openPrintDialog = (preferredSide?: 'front' | 'back') => {
    const g = effectiveGrid(template);
    setPrintLayoutMode(template.cardsPerPageAuto ? 'auto' : 'manual');
    setPrintCols(Math.max(1, Math.min(8, g.columns)));
    setPrintRows(Math.max(1, Math.min(12, g.rows)));
    {
      const m = printMargins(template);
      setPrintMarginsState({ top: m.topMm, right: m.rightMm, bottom: m.bottomMm, left: m.leftMm, header: m.headerMm, footer: m.footerMm, corner: m.cornerRadiusMm });
    }
    setPrintGap(template.gapMm);
    setPrintPaperFormat(template.pageFormat);
    setPrintPaperType(template.paperType ?? 'hvs');
    setPrintScaleState(template.printScale ?? 100);
    setPrintFontScaleState(template.printFontScale ?? 100);
    setPrintFontColorState(template.printFontColor ?? 'design');
    setPrintSideState(
      preferredSide ?? (template.printMode === 'back' ? 'back' : template.printMode === 'front-back' ? 'both' : 'front')
    );
    setPrintPageIndex(0);
    setPrintDialogOpen(true);
  };

  // Cetak lewat tombol aplikasi MAUPUN Ctrl/Cmd+P: lembar cetak berisi semua
  // kartu dimount lebih dulu, ditunggu satu render, baru dialog cetak dibuka.
  const printPendingRef = useRef(false);
  const printAllCards = () => {
    if (printPendingRef.current) return;
    printPendingRef.current = true;
    // Tampilkan lembar cetak di luar layar SEBELUM dimount: teks kartu
    // (FittingText) wajib diukur dengan lebar nyata. Bila dimount dalam
    // keadaan display:none, pengukuran menganggap semua teks muat pada
    // ukuran font dasar dan hasilnya meluber di kertas — berbeda dengan
    // pratinjau dialog. CSS @media print menolkan posisi offscreen ini.
    document.body.classList.add('pdf-exporting');
    setPrintSheetActive(true);
    const release = () => {
      printPendingRef.current = false;
      window.removeEventListener('afterprint', release);
      document.body.classList.remove('pdf-exporting');
      setPrintSheetActive(false);
    };
    window.addEventListener('afterprint', release);
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => window.setTimeout(() => window.print(), 120))
    );
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'p') return;
      if (printItems.length === 0) return;
      event.preventDefault();
      printAllCards();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // printAllCards hanya memakai setter/ref yang stabil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printItems.length]);

  const applyPrintLayout = (action: 'print' | 'pdf') => {
    const clampSide = (v: number) => Math.max(0, Math.min(60, Math.round(v * 2) / 2));
    const clampBand = (v: number) => Math.max(0, Math.min(100, Math.round(v * 2) / 2));
    const marginsPatch = {
      pageMarginTopMm: clampSide(printMarginsState.top),
      pageMarginRightMm: clampSide(printMarginsState.right),
      pageMarginBottomMm: clampSide(printMarginsState.bottom),
      pageMarginLeftMm: clampSide(printMarginsState.left),
      pageHeaderMm: clampBand(printMarginsState.header),
      pageFooterMm: clampBand(printMarginsState.footer),
      pageCornerRadiusMm: Math.max(0, Math.min(40, Math.round(printMarginsState.corner * 2) / 2)),
      pageMarginMm: clampSide(printMarginsState.left),
      printScale: Math.max(50, Math.min(200, Math.round(printScaleState))),
      printFontScale: Math.max(50, Math.min(150, Math.round(printFontScaleState))),
      printFontColor: printFontColorState
    };
    const gapMm = Math.max(0, Math.min(20, Math.round(printGap * 2) / 2));
    const printMode: CardTemplate['printMode'] = printSideState === 'both' ? 'front-back' : printSideState;
    if (printLayoutMode === 'auto') {
      update({ cardsPerPageAuto: true, gapMm, pageFormat: printPaperFormat, paperType: printPaperType, printMode, ...marginsPatch });
    } else {
      update({
        cardsPerPageAuto: false,
        gridColumns: printCols,
        gridRows: printRows,
        cardsPerPage: printCols * printRows,
        gapMm,
        pageFormat: printPaperFormat,
        paperType: printPaperType,
        printMode,
        ...marginsPatch
      });
    }
    setPrintDialogOpen(false);
    if (action === 'print') {
      printAllCards();
      return;
    }
    // Tunggu lembar cetak selesai di-render ulang dengan pengaturan baru
    // (dua frame), baru ekspor agar tidak memakai tata letak lama.
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => window.setTimeout(() => void exportCardsPdf(), 120))
    );
  };

  const openWizard = () => {
    setWizardStep(1);
    setWizardPresetId('current');
    setWizardSearch('');
    setWizardClass('all');
    setWizardSelected(new Set(printItems.map((item) => item.student.id)));
    setWizardOpen(true);
  };

  const finishWizard = () => {
    setExcluded(activeCodes.filter((code) => !wizardSelected.has(code.student_id)).map((code) => code.id));
    setWizardOpen(false);
    openPrintDialog(previewSide === 'belakang' ? 'back' : 'front');
  };

  const copyShareLink = async () => {
    const code = encodeTemplateShare(template);
    if (!code) {
      pushToast('Template terlalu besar untuk tautan (ada gambar latar/font besar). Gunakan Ekspor JSON di editor visual.', 'error');
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}#t=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Tautan template disalin — siapa pun yang membukanya langsung menerapkan template ini.');
    } catch {
      pushToast('Tidak dapat menyalin tautan di perangkat ini.', 'error');
    }
  };

  const exportCardsPdf = async () => {
    if (pdfBusy || printItems.length === 0) return;
    setPdfBusy(true);
    // Sama seperti jalur cetak: lembar harus terlihat (di luar layar) sejak
    // dimount agar teksnya diukur dengan lebar nyata sebelum diabadikan.
    document.body.classList.add('pdf-exporting');
    const addedClass = true;
    setPrintSheetActive(true);
    try {
      await new Promise<void>((resolve) =>
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => setTimeout(resolve, 40)))
      );
      const [{ jsPDF }, { toJpeg }] = await Promise.all([import('jspdf'), import('html-to-image')]);
      const pageSize = pageDimensions(templateRef.current);
      await new Promise((resolve) => setTimeout(resolve, 80));
      const pageEls = Array.from(document.querySelectorAll<HTMLElement>('.print-page'));
      if (pageEls.length === 0) throw new Error('Lembar cetak tidak ditemukan. Coba muat ulang halaman.');
      const bleed = templateRef.current.bleedMm ?? 0;
      const totalW = pageSize.widthMm + bleed * 2;
      const totalH = pageSize.heightMm + bleed * 2;
      const orientation = totalW >= totalH ? 'landscape' : 'portrait';
      const doc = new jsPDF({ orientation, unit: 'mm', format: [totalW, totalH] });
      for (let i = 0; i < pageEls.length; i += 1) {
        if (i > 0) doc.addPage([totalW, totalH], orientation);
        const dataUrl = await toJpeg(pageEls[i], { pixelRatio: 3, quality: 0.92, backgroundColor: '#ffffff' });
        doc.addImage(dataUrl, 'JPEG', bleed, bleed, pageSize.widthMm, pageSize.heightMm);
      }
      const stamp = new Date().toISOString().slice(0, 10);
      doc.save(`kartu-${template.pageFormat.toLowerCase()}-${stamp}.pdf`);
      archiveToDriveInBackground(
        doc.output('blob'),
        `Presensi & Akademik/Ekspor Cetak/${stamp.slice(0, 7)}`,
        datedDriveFileName(stamp, `kartu-${template.pageFormat.toLowerCase()}-${stamp}.pdf`)
      );
      pushToast(`PDF kartu (${pageEls.length} halaman) dibuat.`);
    } catch (caught) {
      pushToast(errorMessage(caught) || 'Pembuatan PDF gagal.', 'error');
    } finally {
      if (addedClass) document.body.classList.remove('pdf-exporting');
      setPdfBusy(false);
      setPrintSheetActive(false);
    }
  };

  useEffect(() => {
    const match = window.location.hash.match(/#t=([A-Za-z0-9_-]+)/);
    if (!match) return;
    const shared = decodeTemplateShare(match[1]);
    if (shared) {
      update(shared);
      pushToast('Template dari tautan diterapkan.');
    }
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    // Hanya sekali saat halaman pertama dimuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronisasi template antar perangkat: tarik versi server yang lebih baru saat halaman dibuka,
  // dorong perubahan lokal (debounce) ke server. Kegagalan offline dilewati diam-diam.
  const firstSyncRenderRef = useRef(true);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const remote = await fetchSyncedTemplate('card');
      if (!alive || !remote || !shouldApplyRemote(getSyncedMarker('card'), remote.updatedAt)) return;
      const remoteTemplate = normalizeCardTemplate(remote.payload as Partial<CardTemplate>);
      if (JSON.stringify(remoteTemplate) !== JSON.stringify(template)) update(remoteTemplate);
      noteSyncedTemplate('card', remoteTemplate, remote.updatedAt);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (firstSyncRenderRef.current) {
      firstSyncRenderRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void pushSyncedTemplate('card', template);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [template]);

  const pushToast = (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), 4500);
  };

  const downloadQrPng = async (payload: string, fileName: string) => {
    try {
      const { default: QRCode } = await import('qrcode');
      const dataUrl = await QRCode.toDataURL(payload, {
        width: 720,
        margin: 2,
        color: { dark: '#0a1533', light: '#ffffff' }
      });
      const anchor = document.createElement('a');
      anchor.href = dataUrl;
      anchor.download = fileName;
      anchor.click();
      pushToast(`QR ${fileName} diunduh.`);
    } catch (caught) {
      pushToast(errorMessage(caught), 'error');
    }
  };

  const downloadQrZip = async (ids: string[]) => {
    if (ids.length === 0 || zipBusy) return;
    setZipBusy(true);
    try {
      const [{ default: QRCode }, { default: JSZip }] = await Promise.all([import('qrcode'), import('jszip')]);
      const zip = new JSZip();
      const skipped: string[] = [];
      let ok = 0;
      for (const id of ids) {
        const student = data?.students.find((item) => item.id === id);
        const code = activeCodeFor(id);
        if (!student || !code) {
          skipped.push(student?.full_name ?? id);
          continue;
        }
        const dataUrl = await QRCode.toDataURL(code.payload, {
          width: 720,
          margin: 2,
          color: { dark: '#0a1533', light: '#ffffff' }
        });
        const safeName = (student.nisn ?? student.nis ?? student.full_name).replace(/[^\w.-]+/g, '_');
        zip.file(`QR-${safeName}.png`, dataUrl.split(',')[1], { base64: true });
        ok += 1;
      }
      if (ok === 0) {
        pushToast('Tidak ada QR aktif untuk diunduh.', 'error');
        return;
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `qr-siswa-${new Date().toISOString().slice(0, 10)}.zip`;
      anchor.click();
      URL.revokeObjectURL(url);
      pushToast(
        `${ok} QR diunduh${skipped.length ? `, ${skipped.length} dilewati karena belum punya QR aktif` : ''}.`,
        skipped.length ? 'info' : 'success'
      );
    } catch (caught) {
      pushToast(errorMessage(caught), 'error');
    } finally {
      setZipBusy(false);
    }
  };

  const askRegenerate = (ids: string[]) => {
    if (ids.length === 0) return;
    const names = ids.map((id) => data?.students.find((student) => student.id === id)?.full_name ?? id);
    setConfirmState({
      title: ids.length > 1 ? `Regenerate QR ${ids.length} siswa?` : 'Regenerate QR?',
      body: `QR lama milik ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` dan ${names.length - 3} lainnya` : ''} akan dicabut sehingga tidak bisa dipakai lagi, lalu QR baru dibuat. Kartu lama harus ditarik dari peredaran.`,
      confirmLabel: 'Regenerate QR',
      onConfirm: () => void issueMany(ids)
    });
  };

  const openQrPrint = (ids: string[]) => {
    const valid = ids.filter((id) => activeCodeFor(id));
    if (valid.length === 0) {
      pushToast('Tidak ada QR aktif untuk dicetak.', 'error');
      return;
    }
    setQrPrintIds(valid);
  };

  const removePicked = () => {
    setRemovedIds((prev) => [...new Set([...prev, ...pickedStudents])]);
    setPickedStudents(new Set());
    setNotice('Siswa dikeluarkan dari daftar editor ini (data tetap aman di database).');
  };

  const restoreAll = () => {
    setRemovedIds([]);
  };

  const focusPickedForPrint = () => {
    const ids = new Set(pickedStudents);
    setExcluded(activeCodes.filter((code) => !ids.has(code.student_id)).map((code) => code.id));
    setActiveGroupId(null);
    setPreviewGroupId(null);
    requestAnimationFrame(() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImportError(null);
    setImportResult(null);
    if (file.size > STUDENT_IMPORT_MAX_BYTES) {
      setImportError('Berkas terlalu besar (maksimal 2 MB).');
      return;
    }
    try {
      setImportText(await parseStudentImportFile(file));
      setImportFileName(file.name);
    } catch (caught) {
      setImportError(`Gagal membaca berkas: ${errorMessage(caught)}`);
    }
  };

  const downloadImportSample = () => {
    const blob = new Blob(['\uFEFF', STUDENT_IMPORT_SAMPLE_CSV], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'contoh-import-siswa.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const saveImport = async () => {
    const preview = importMemo.preview;
    if (!preview || importBusy) return;
    const rows = studentWriteRows(preview);
    if (rows.length === 0) return;

    setImportBusy(true);
    setImportError(null);
    setImportResult(null);
    const client = requireSupabase();
    let inserted = 0;
    let updated = 0;
    const failures: string[] = [];

    for (const row of rows.filter((item) => item.matchId)) {
      const { error: updateError } = await client.from('students').update(row.payload).eq('id', row.matchId);
      if (updateError) failures.push(`Baris ${row.rowNumber}: ${updateError.message}`);
      else updated += 1;
    }

    const inserts = rows.filter((item) => !item.matchId);
    for (let index = 0; index < inserts.length; index += 100) {
      const batch = inserts.slice(index, index + 100);
      const { error: batchError } = await client.from('students').insert(batch.map((row) => row.payload));
      if (!batchError) {
        inserted += batch.length;
        continue;
      }
      for (const row of batch) {
        const { error: rowError } = await client.from('students').insert(row.payload);
        if (rowError) failures.push(`Baris ${row.rowNumber}: ${rowError.message}`);
        else inserted += 1;
      }
    }

    reload();
    setImportBusy(false);
    void recordActivity('siswa-impor', `${inserted} ditambah, ${updated} diperbarui, ${failures.length} gagal`);
    setImportResult(
      `${inserted} siswa ditambahkan, ${updated} diperbarui${failures.length ? `, ${failures.length} gagal` : ''}.`
    );
    if (failures.length > 0) setImportError(failures.slice(0, 4).join('\n'));
  };

  const applyStudioPick = (openEditor = false) => {
    if (!studioPick) return;
    applyStudioSpec(studioPick.spec, studioPick.data, openEditor);
  };

  const applyStudioSpec = (specToApply: StudioTemplateSpec, dataToApply: StudioData, openEditor = false) => {
    const theme = studioTheme(specToApply);
    const widthMm = Math.min(150, Math.max(30, Math.round(specToApply.widthMm * 10) / 10));
    const heightMm = Math.min(120, Math.max(25, Math.round(specToApply.heightMm * 10) / 10));
    const textFonts = Object.fromEntries(
      CARD_TEXT_ELEMENTS.map((element) => [element.key, element.key === 'payload' ? 'mono' : theme.font])
    ) as CardTemplate['textFonts'];
    const isCard = specToApply.category === 'kartu';
    const title = dataToApply.title.trim();
    update({
      sizePreset: 'custom',
      widthMm,
      heightMm,
      orientation: widthMm >= heightMm ? 'landscape' : 'portrait',
      backgroundStyle: 'gradient',
      backgroundColor: theme.background,
      backgroundGradientTo: theme.secondary,
      accentColor: theme.primary,
      borderColor: theme.accent,
      textColor: theme.text,
      mutedTextColor: theme.muted,
      fontFamily: theme.font,
      textFonts,
      borderRadius: Math.min(30, Math.max(0, Math.round(theme.radius))),
      // Elemen kartu mengikuti isi template Studio, dan tetap bisa diubah lagi di editor.
      showPhoto: isCard || template.showPhoto,
      photoShape: isCard ? 'rounded' : template.photoShape,
      codePosition: isCard ? 'auto' : 'bottom',
      qrColor: '#0a1533',
      qrBackgroundColor: '#ffffff',
      ...(title ? { titleText: title.toUpperCase() } : {}),
      ...(dataToApply.footer.trim() ? { footerText: dataToApply.footer } : {})
    });
    setNotice(
      `Template Studio "${specToApply.name}" diterapkan ke kartu (${widthMm} × ${heightMm} mm). Semua pengaturan tetap bisa diedit di bawah atau lewat editor visual.`
    );
    if (openEditor) setEditorOpen(true);
  };


  const modelLibrarySlot = (
    <>
      <div className="mt-4">
              <h3 className="font-heading text-sm font-bold text-slate-800">Model kartu</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Pilih model — ukuran kartu baku dan desainnya langsung diterapkan. Semua model berbasis data (tanpa
                gambar berat) dan tetap bisa diubah lagi di bawah.
              </p>
              <div className="mt-2 flex gap-1 rounded-full bg-slate-100 p-1" role="tablist" aria-label="Jenis template">
                {([['kartu', 'Model Kartu'], ['studio', 'Pustaka Studio']] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={libraryTab === id}
                    onClick={() => setLibraryTab(id)}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      libraryTab === id
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/25'
                        : 'text-slate-600 hover:text-brand-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="relative min-w-[180px] flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden
                  />
                  <TextInput
                    value={templateSearch}
                    onChange={(event) => setTemplateSearch(event.target.value)}
                    placeholder="Cari template kartu…"
                    className="pl-10"
                    aria-label="Cari template kartu"
                  />
                </div>
                {presetPick.startsWith('mine:') && (
                  <Button variant="secondary" onClick={() => navigate('/admin/studio/pustaka')}>
                    Kelola di Pustaka
                  </Button>
                )}
                <Button variant="secondary" onClick={() => void copyShareLink()}>
                  Salin tautan template
                </Button>
              </div>
              {selectedPreset && <p className="mt-1.5 text-xs text-slate-500">{selectedPreset.description}</p>}
              {libraryTab === 'kartu' && (
                <div className="mt-2 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                  <ModelLibraryTiles
                    template={template}
                    myPresets={myPresets}
                    templateSearch={templateSearch}
                    sampleItem={sampleItem}
                    schoolName={schoolName}
                    logoUrl={logoUrl}
                    presetPick={presetPick}
                    onApply={applyPresetValue}
                  />
                </div>
              )}
              {libraryTab === 'studio' && (
                <div className="mt-2">
                  <div className="flex flex-wrap gap-1.5">
                    {STUDIO_CATEGORIES.filter((cat) => cat.id !== 'semua').map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setStudioCategory(cat.id as StudioCategory)}
                        aria-pressed={studioCategory === cat.id}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          studioCategory === cat.id
                            ? 'bg-brand-600 text-white shadow'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                    {STUDIO_TEMPLATES.filter(
                      (item) =>
                        item.category === studioCategory &&
                        (!templateSearch.trim() || item.name.toLowerCase().includes(templateSearch.trim().toLowerCase()))
                    ).map((item) => {
                      const scale = Math.min(132 / (item.widthMm * 3.7795), 80 / (item.heightMm * 3.7795));
                      const previewData = { ...DEFAULT_STUDIO_DATA, org: schoolName };
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => applyStudioSpec(item, previewData)}
                          title={item.name}
                          className="rounded-2xl border border-slate-200 bg-white/80 p-1.5 text-left transition hover:shadow-card"
                        >
                          <span className="relative block overflow-hidden rounded-lg bg-slate-100" style={{ height: 84 }}>
                            <span
                              className="absolute top-1/2 left-1/2 origin-center"
                              style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
                            >
                              <StudioTemplatePreview spec={item} data={previewData} theme={studioTheme(item)} />
                            </span>
                          </span>
                          <span className="mt-1 block truncate text-[11px] font-bold text-slate-800">{item.name}</span>
                          <span className="block truncate text-[10px] text-slate-400">
                            {item.widthMm}×{item.heightMm} mm · {studioTheme(item).label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <h3 className="mt-5 font-heading text-sm font-bold text-slate-800">Model saya</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Simpan desain saat ini (tanpa gambar latar & font unggahan) untuk dipakai lagi di perangkat ini.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="min-w-[180px] flex-1">
                  <TextInput
                    value={presetName}
                    onChange={(event) => setPresetName(event.target.value)}
                    placeholder="Nama model, mis. Kelas 7A"
                    aria-label="Nama model saya"
                    maxLength={40}
                  />
                </div>
                <Button variant="secondary" onClick={saveMyPreset} disabled={!presetName.trim()}>
                  Simpan model
                </Button>
              </div>
            </div>

            
    </>
  );
  const studentPickerSlot = data ? (
    <>
      <Card className="xl:col-start-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">Pilih kartu siswa</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Centang kartu yang ikut dicetak. Pratinjau selalu terlihat di samping — di HP, tepat di bawah daftar
                  ini.
                </p>
              </div>
              <Badge tone="info">
                {printItems.length}/{activeCodes.length} dipilih
              </Badge>
              {activeGroup && (
                <button
                  type="button"
                  onClick={clearGroup}
                  title="Hapus filter kelompok (pilih semua)"
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 px-3 py-1 text-[11px] font-bold text-white shadow-md shadow-brand-600/30 transition hover:brightness-110"
                >
                  Kelompok: {activeGroup.name} ×
                </button>
              )}
            </div>
            {activeCodes.length === 0 ? (
              <EmptyState
                title="Belum ada kartu QR aktif"
                description="Terbitkan kartu melalui daftar siswa di bawah, lalu kartu dapat dicetak di sini."
              />
            ) : (
              <>
                <div className="relative mt-3">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden
                  />
                  <TextInput
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari nama siswa atau NIS/NISN…"
                    className="pl-10"
                    aria-label="Cari siswa"
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setActiveGroupId(null);
                      setPreviewGroupId(null);
                      setExcluded([]);
                    }}
                  >
                    Pilih semua
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setActiveGroupId(null);
                      setPreviewGroupId(null);
                      setExcluded(activeCodes.map((code) => code.id));
                    }}
                  >
                    Kosongkan
                  </Button>
                  <SelectInput
                    value={activeGroupId ?? ''}
                    onChange={(event) => {
                      if (event.target.value) applyGroup(event.target.value);
                      else clearGroup();
                    }}
                    aria-label="Kelompok siswa"
                    className="max-w-56"
                  >
                    <option value="">Semua kelompok siswa</option>
                    {(data.groups ?? []).map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name} ({(data.members ?? []).filter((member) => member.group_id === group.id).length} anggota)
                      </option>
                    ))}
                  </SelectInput>
                  <Button
                    variant="ghost"
                    aria-pressed={pickerGroupView}
                    onClick={() => setPickerGroupView((value) => !value)}
                  >
                    Tampilan kelompok: {pickerGroupView ? 'aktif' : 'mati'}
                  </Button>
                  {search.trim() && (
                    <span className="text-xs text-slate-500">
                      {filteredCodes.length} hasil untuk “{search.trim()}”
                    </span>
                  )}
                </div>
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-slate-200">
                  {pickerGroupView ? (
                    <div className="divide-y divide-slate-100">
                      {pickerGroupSections.map((section) => {
                        const collapsed = collapsedPickerGroups.includes(section.key);
                        return (
                          <div key={section.key}>
                            <button
                              type="button"
                              onClick={() => togglePickerGroup(section.key)}
                              aria-expanded={!collapsed}
                              className="flex w-full items-center gap-1.5 bg-brand-50 px-3 py-2 text-left text-sm font-bold text-slate-800"
                            >
                              <ChevronDown className={`h-4 w-4 shrink-0 transition ${collapsed ? '-rotate-90' : ''}`} aria-hidden />
                              {section.name ? `Kelompok ${section.name}` : 'Tanpa kelompok'} · {section.items.length} kartu
                            </button>
                            {!collapsed && (
                              <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
                                {section.items.map((code) => renderPickerCode(code))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {pickerGroupSections.length === 0 && (
                        <p className="px-3 py-3 text-center text-sm text-slate-500">
                          Tidak ada kartu pada kelompok mana pun. Buat kelompok di tab Kelompok.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredCodes.map((code) => renderPickerCode(code))}
                    </div>
                  )}
                  {filteredCodes.length === 0 && (
                    <p className="border-t border-slate-200 px-3 py-3 text-center text-sm text-slate-500">
                      Tidak ada kartu yang cocok dengan pencarian.
                    </p>
                  )}
                </div>
              </>
            )}
          </Card>
    </>
  ) : null;
  const groupSlot = data ? (
    <>
      <Card className={`xl:col-start-1 ${previewOnly ? 'hidden' : ''}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-heading font-semibold text-slate-900">Kelompok Siswa</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Buat kelompok, kelola anggotanya, lalu terapkan sebagai pilihan cetak dalam sekali klik.
                </p>
              </div>
              <Badge tone="info">{data.groups.length} kelompok</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <div className="min-w-[180px] flex-1">
                <TextInput
                  value={groupName}
                  onChange={(event) => setGroupName(event.target.value)}
                  placeholder="Nama kelompok, mis. Kelas 7A / OSIS"
                  aria-label="Nama kelompok"
                  maxLength={60}
                />
              </div>
              <div className="min-w-[180px] flex-1">
                <TextInput
                  value={groupDesc}
                  onChange={(event) => setGroupDesc(event.target.value)}
                  placeholder="Keterangan (opsional)"
                  aria-label="Keterangan kelompok"
                  maxLength={120}
                />
              </div>
              <Button onClick={() => void createGroup()} loading={groupBusy} disabled={!groupName.trim()}>
                <Users className="h-4 w-4" aria-hidden /> Tambah kelompok
              </Button>
            </div>
            {data.groups.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Belum ada kelompok. Buat kelompok pertama untuk mencetak kartu per kelompok.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {data.groups.map((group) => {
                  const memberIds = new Set(
                    (data.members ?? []).filter((member) => member.group_id === group.id).map((member) => member.student_id)
                  );
                  const managing = managingGroupId === group.id;
                  return (
                    <div key={group.id} className="rounded-2xl border border-slate-200 bg-white/80 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-800">{group.name}</p>
                          <p className="text-xs text-slate-500">
                            {memberIds.size} anggota{group.description ? ` · ${group.description}` : ''}
                          </p>
                        </div>
                        {activeGroupId === group.id && <Badge tone="success">Dipakai</Badge>}
                        <Button variant="secondary" onClick={() => applyGroup(group.id)} disabled={memberIds.size === 0}>
                          Pakai untuk cetak
                        </Button>
                        <Button variant="ghost" onClick={() => setManagingGroupId(managing ? null : group.id)}>
                          {managing ? 'Tutup anggota' : 'Kelola anggota'}
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-rose-700 hover:bg-rose-50"
                          aria-label={`Hapus kelompok ${group.name}`}
                          title="Hapus kelompok"
                          onClick={() => void removeGroup(group.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {managing && (
                        <div className="mt-3 border-t border-slate-100 pt-3">
                          <form
                            className="mb-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                            onSubmit={(event) => void saveGroupEdit(event, group.id)}
                          >
                            <TextInput
                              key={`name:${group.id}:${group.name}`}
                              name="group-name"
                              defaultValue={group.name}
                              placeholder="Nama kelompok"
                              aria-label="Nama kelompok"
                              maxLength={60}
                            />
                            <TextInput
                              key={`desc:${group.id}:${group.description}`}
                              name="group-desc"
                              defaultValue={group.description}
                              placeholder="Keterangan kelompok (untuk {groupDescription})"
                              aria-label="Keterangan kelompok"
                              maxLength={120}
                            />
                            <Button type="submit" variant="secondary" loading={groupBusy}>
                              Simpan nama
                            </Button>
                          </form>
                          <TextInput
                            value={memberSearch}
                            onChange={(event) => setMemberSearch(event.target.value)}
                            placeholder="Cari siswa untuk ditambahkan…"
                            aria-label="Cari siswa anggota"
                          />
                          <div className="mt-2 grid max-h-52 gap-1 overflow-y-auto rounded-xl border border-slate-200 p-2 sm:grid-cols-2">
                            {activeStudentsForGroup.map((student) => {
                              const isMember = memberIds.has(student.id);
                              return (
                                <label
                                  key={student.id}
                                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-brand-50"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isMember}
                                    onChange={() => void toggleMember(group.id, student.id, isMember)}
                                    className="h-4 w-4 shrink-0 accent-brand-700"
                                    aria-label={student.full_name}
                                  />
                                  <span className="min-w-0 flex-1 truncate">{student.full_name}</span>
                                  <span className="shrink-0 text-[11px] text-slate-400">{student.nis ?? student.nisn ?? '-'}</span>
                                </label>
                              );
                            })}
                            {activeStudentsForGroup.length === 0 && (
                              <p className="px-2 py-3 text-sm text-slate-500">Tidak ada siswa yang cocok.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
    </>
  ) : null;
  const studentViewSlot = data ? (
    <Card>
      <h3 className="mb-1 font-heading text-sm font-bold text-slate-900">Siswa terpilih untuk dicetak</h3>
      <p className="mb-2 text-xs text-slate-500">
        {printItems.length} dari {activeCodes.length} kartu. Pengaturan lengkap (terbitkan QR, impor, riwayat)
        ada di halaman utama bersama pengaturan absensi.
      </p>
      <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl bg-slate-50 p-2 text-sm text-slate-700">
        {printItems.slice(0, 30).map((item) => (
          <li key={item.qr.id} className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate font-medium">{item.student.full_name}</span>
            <span className="shrink-0 text-[11px] text-slate-400">{item.classNameLabel}</span>
          </li>
        ))}
        {printItems.length === 0 && <li className="text-slate-400">Belum ada kartu terpilih.</li>}
      </ul>
      {printItems.length > 30 && <p className="mt-1 text-[11px] text-slate-400">+{printItems.length - 30} kartu lainnya ikut dicetak.</p>}
      <Button variant="secondary" className="mt-3 w-full" onClick={() => goToMainSettings('pengaturan-siswa')}>
        Kelola siswa di halaman utama
      </Button>
    </Card>
  ) : null;

  const groupViewSlot = data ? (
    <Card>
      <h3 className="mb-1 font-heading text-sm font-bold text-slate-900">Kelompok siswa</h3>
      <p className="mb-2 text-xs text-slate-500">Ketuk kelompok untuk melihat teksnya di kanvas. Pengelolaan anggota ada di halaman utama.</p>
      <div className="space-y-1">
        {(data.groups ?? []).map((group) => {
          const memberCount = (data.members ?? []).filter((m) => m.group_id === group.id).length;
          const viewed = previewGroupId === group.id || activeGroupId === group.id;
          return (
            <div
              key={group.id}
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${viewed ? 'bg-brand-50 ring-1 ring-brand-200' : 'bg-slate-50'}`}
            >
              <button
                type="button"
                aria-pressed={viewed}
                onClick={() => {
                  setPreviewGroupId(group.id);
                  if (memberCount > 0) applyGroup(group.id);
                }}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block truncate text-xs font-semibold text-slate-800">{group.name}</span>
                <span className="block text-[11px] text-slate-400">{memberCount} siswa</span>
              </button>
              {activeGroupId === group.id && <Badge tone="success">Dipakai</Badge>}
            </div>
          );
        })}
        {(data.groups ?? []).length === 0 && <p className="text-xs text-slate-500">Belum ada kelompok siswa.</p>}
      </div>
      <Button variant="secondary" className="mt-3 w-full" onClick={() => goToMainSettings('pengaturan-kelompok')}>
        Kelola kelompok di halaman utama
      </Button>
    </Card>
  ) : null;

  const printPreview = (() => {
    const pageDims = pageDimensions(template);
    const gridDims = effectiveGrid(template);
    const cardDims = cardDimensions(template);
    const usable = printUsableSize(template);
    const usableW = usable.widthMm;
    const usableH = usable.heightMm;
    const userScale = printScaleOf(template);
    const scaledDims = scaledCardDimensions(template);
    const gridW = gridDims.columns * scaledDims.widthMm + (gridDims.columns - 1) * template.gapMm;
    const gridH = gridDims.rows * scaledDims.heightMm + (gridDims.rows - 1) * template.gapMm;
    const scale = Math.min(1, usableW / gridW, usableH / gridH);
    return { pageDims, gridDims, cardDims, scaledDims, userScale, scale, margins: printMargins(template), slotW: scaledDims.widthMm * scale, slotH: scaledDims.heightMm * scale };
  })();

  const dialogTemplate: CardTemplate = {
    ...template,
    pageFormat: printPaperFormat,
    pageMarginMm: printMarginsState.left,
    pageMarginTopMm: printMarginsState.top,
    pageMarginRightMm: printMarginsState.right,
    pageMarginBottomMm: printMarginsState.bottom,
    pageMarginLeftMm: printMarginsState.left,
    pageHeaderMm: printMarginsState.header,
    pageFooterMm: printMarginsState.footer,
    pageCornerRadiusMm: printMarginsState.corner,
    printScale: printScaleState,
    printFontScale: printFontScaleState,
    printFontColor: printFontColorState,
    gapMm: printGap
  };
  const dialogPrintTemplate = useMemo(
    () =>
      withPrintFontSettings({
        ...template,
        printFontScale: printFontScaleState,
        printFontColor: printFontColorState
      }),
    [template, printFontScaleState, printFontColorState]
  );
  const dialogPageDims = pageDimensions(dialogTemplate);
  const dialogPixelScale = previewPixelScale(dialogPreviewW, dialogPageDims.widthMm);
  const dialogGrid =
    printLayoutMode === 'auto'
      ? effectiveGrid(dialogTemplate)
      : { columns: printCols, rows: printRows, count: printCols * printRows };
  const dialogPageCount = Math.max(1, Math.ceil(printItems.length / Math.max(1, dialogGrid.count)));
  const dialogPageIndex = Math.min(printPageIndex, dialogPageCount - 1);
  const dialogPageItems = printItems.slice(
    dialogPageIndex * dialogGrid.count,
    (dialogPageIndex + 1) * dialogGrid.count
  );
  const dialogUserScale = printScaleState / 100;
  const dialogScale = (() => {
    const usableW = Math.max(10, dialogPageDims.widthMm - printMarginsState.left - printMarginsState.right);
    const usableH = Math.max(
      10,
      dialogPageDims.heightMm - printMarginsState.top - printMarginsState.bottom - printMarginsState.header - printMarginsState.footer
    );
    const gw = dialogGrid.columns * printPreview.cardDims.widthMm * dialogUserScale + (dialogGrid.columns - 1) * printGap;
    const gh = dialogGrid.rows * printPreview.cardDims.heightMm * dialogUserScale + (dialogGrid.rows - 1) * printGap;
    return Math.min(1, usableW / gw, usableH / gh);
  })();

  const wizardEligible = (data?.students ?? []).filter(
    (student) =>
      student.is_active &&
      activeCodes.some((code) => code.student_id === student.id) &&
      !removedIds.includes(student.id)
  );
  const wizardVisible = wizardEligible.filter((student) => {
    const q = wizardSearch.trim().toLowerCase();
    const matchQ = !q || student.full_name.toLowerCase().includes(q) || (student.nis ?? '').includes(q);
    const matchC = wizardClass === 'all' || student.class_id === wizardClass;
    return matchQ && matchC;
  });

  const printWarnings = cardPrintWarnings(template, bgResolution);

  const printSettingsSlot = (
    <div className="space-y-2">
      <TemplateSection
                  title="Format cetak"
                  open={openSection === 'cetak'}
                  onToggle={() => setOpenSection(openSection === 'cetak' ? '' : 'cetak')}
                >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    label="Sisi yang dicetak"
                    hint="Bolak-balik: halaman belakang menyusul setiap halaman depan."
                  >
                    <SelectInput
                      value={template.printMode}
                      onChange={(event) => update({ printMode: event.target.value as typeof template.printMode })}
                    >
                      <option value="front">Satu sisi (depan saja)</option>
                      <option value="back">Satu sisi (belakang saja)</option>
                      <option value="front-back">Bolak-balik (depan + belakang)</option>
                    </SelectInput>
                  </Field>
                  <Field label="Ukuran kertas">
                    <SelectInput
                      value={template.pageFormat}
                      onChange={(event) => update({ pageFormat: event.target.value as typeof template.pageFormat })}
                    >
                      {Object.entries(PAGE_FORMATS).map(([key, format]) => (
                        <option key={key} value={key}>
                          {format.label}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Jenis kertas" hint="Referensi produksi cetak fisik.">
                    <SelectInput
                      value={template.paperType ?? 'hvs'}
                      onChange={(event) => update({ paperType: event.target.value as typeof template.paperType })}
                    >
                      {Object.entries(PAPER_TYPES).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Orientasi kertas">
                    <SelectInput
                      value={template.pageOrientation}
                      onChange={(event) =>
                        update({ pageOrientation: event.target.value as typeof template.pageOrientation })
                      }
                    >
                      <option value="portrait">Potret</option>
                      <option value="landscape">Lanskap</option>
                    </SelectInput>
                  </Field>
                  <Field
                    label="Jumlah kartu per halaman"
                    hint={
                      template.cardsPerPageAuto
                        ? `Otomatis: ${grid.count} kartu (${grid.columns} × ${grid.rows}) mengikuti kertas dan ukuran kartu.`
                        : undefined
                    }
                  >
                    <SelectInput
                      value={template.cardsPerPageAuto ? 'auto' : String(template.cardsPerPage)}
                      onChange={(event) => {
                        if (event.target.value === 'auto') update({ cardsPerPageAuto: true });
                        else update({ cardsPerPageAuto: false, cardsPerPage: Number(event.target.value), gridColumns: undefined, gridRows: undefined });
                      }}
                    >
                      <option value="auto">Otomatis (penuh satu halaman)</option>
                      {CARD_PER_PAGE_OPTIONS.map((count) => (
                        <option key={count} value={count}>
                          {count} kartu ({gridForCount(count).columns} × {gridForCount(count).rows})
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <NumberField
                    label="Margin atas"
                    unit="mm"
                    min={0}
                    max={60}
                    step={0.5}
                    value={template.pageMarginTopMm ?? template.pageMarginMm}
                    onChange={(pageMarginTopMm) => update({ pageMarginTopMm })}
                  />
                  <NumberField
                    label="Margin kanan"
                    unit="mm"
                    min={0}
                    max={60}
                    step={0.5}
                    value={template.pageMarginRightMm ?? template.pageMarginMm}
                    onChange={(pageMarginRightMm) => update({ pageMarginRightMm })}
                  />
                  <NumberField
                    label="Margin bawah"
                    unit="mm"
                    min={0}
                    max={60}
                    step={0.5}
                    value={template.pageMarginBottomMm ?? template.pageMarginMm}
                    onChange={(pageMarginBottomMm) => update({ pageMarginBottomMm })}
                  />
                  <NumberField
                    label="Margin kiri"
                    unit="mm"
                    min={0}
                    max={60}
                    step={0.5}
                    value={template.pageMarginLeftMm ?? template.pageMarginMm}
                    onChange={(pageMarginLeftMm) => update({ pageMarginLeftMm })}
                  />
                  <NumberField
                    label="Header halaman"
                    unit="mm"
                    min={0}
                    max={100}
                    step={0.5}
                    value={template.pageHeaderMm ?? 0}
                    onChange={(pageHeaderMm) => update({ pageHeaderMm })}
                  />
                  <NumberField
                    label="Footer halaman"
                    unit="mm"
                    min={0}
                    max={100}
                    step={0.5}
                    value={template.pageFooterMm ?? 0}
                    onChange={(pageFooterMm) => update({ pageFooterMm })}
                  />
                  <NumberField
                    label="Sudut halaman"
                    unit="mm"
                    min={0}
                    max={40}
                    step={0.5}
                    value={template.pageCornerRadiusMm ?? 0}
                    onChange={(pageCornerRadiusMm) => update({ pageCornerRadiusMm })}
                  />
                  <NumberField
                    label="Bleed (tambahan tepi PDF)"
                    unit="mm"
                    min={0}
                    max={10}
                    step={0.5}
                    value={template.bleedMm ?? 0}
                    onChange={(bleedMm) => update({ bleedMm })}
                  />
                  <NumberField
                    label="Batas aman (safe area)"
                    unit="mm"
                    min={0}
                    max={15}
                    step={0.5}
                    value={template.safeAreaMm ?? 0}
                    onChange={(safeAreaMm) => update({ safeAreaMm })}
                  />
                  <NumberField
                    label="Jarak antar kartu"
                    unit="mm"
                    min={0}
                    max={20}
                    step={0.5}
                    value={template.gapMm}
                    onChange={(gapMm) => update({ gapMm })}
                  />
                  <NumberField
                    label="Skala cetak"
                    unit="%"
                    min={50}
                    max={200}
                    step={5}
                    value={template.printScale ?? 100}
                    onChange={(printScale) => update({ printScale })}
                  />
                  <ToggleField
                    label="Tampilkan garis potong"
                    checked={template.cutMarks}
                    onChange={(cutMarks) => update({ cutMarks })}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => update({ pageMarginMm: 0, pageMarginTopMm: 0, pageMarginRightMm: 0, pageMarginBottomMm: 0, pageMarginLeftMm: 0, pageHeaderMm: 0, pageFooterMm: 0, pageCornerRadiusMm: 0, gapMm: 0 })}>
                    Maksimalkan halaman (margin &amp; jarak 0)
                  </Button>
                  <Button variant="secondary" onClick={() => update(printResetPatch)}>
                    Reset pengaturan cetak (seperti sedia kala)
                  </Button>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Cetak gambar memakai seluruh luas kertas: margin 0 dan jarak 0. Naikkan bila printer fisik tidak bisa mencetak sampai tepi.
                  Reset mengembalikan A4, margin 10 mm, jarak 5 mm, dan grid otomatis.
                </p>
                <InfoBanner>
                  Klik <strong>Cetak</strong> pada dialog browser dan pilih kertas sesuai template. Kartu yang tidak muat
                  otomatis diperkecil agar tetap berada dalam halaman. Nonaktifkan “Headers and footers” pada dialog cetak
                  bila ingin hasil tanpa header browser.
                </InfoBanner>
                {printWarnings.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                    <p className="font-semibold">Periksa sebelum mencetak:</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {printWarnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </TemplateSection>
      {printItems.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">
            Rencana lembar cetak — {Math.max(1, Math.ceil(printItems.length / Math.max(1, printPreview.gridDims.count)))} halaman ·{' '}
            {printPreview.gridDims.count} kartu per halaman ({printPreview.gridDims.columns} × {printPreview.gridDims.rows})
            {template.printMode === 'back' ? ' · belakang saja' : template.printMode === 'front-back' ? ' · bolak-balik' : ''}
          </p>
          <div
            className="relative w-full overflow-hidden rounded-lg bg-slate-50 ring-1 ring-slate-300"
            style={{
              aspectRatio: `${printPreview.pageDims.widthMm} / ${printPreview.pageDims.heightMm}`,
              containerType: 'inline-size',
              borderRadius:
                printPreview.margins.cornerRadiusMm > 0
                  ? `${(printPreview.margins.cornerRadiusMm / printPreview.pageDims.widthMm) * 100}cqw`
                  : undefined
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: `${((printPreview.margins.topMm + printPreview.margins.headerMm) / printPreview.pageDims.heightMm) * 100}%`,
                right: `${(printPreview.margins.rightMm / printPreview.pageDims.widthMm) * 100}%`,
                bottom: `${((printPreview.margins.bottomMm + printPreview.margins.footerMm) / printPreview.pageDims.heightMm) * 100}%`,
                left: `${(printPreview.margins.leftMm / printPreview.pageDims.widthMm) * 100}%`,
                display: 'grid',
                gridTemplateColumns: `repeat(${printPreview.gridDims.columns}, 1fr)`,
                gridTemplateRows: `repeat(${printPreview.gridDims.rows}, 1fr)`,
                gap: `${(template.gapMm / Math.max(1, printPreview.pageDims.widthMm)) * 100}cqw`
              }}
            >
              {Array.from({ length: printPreview.gridDims.count }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-[2px] border border-dashed border-slate-300 bg-white/80"
                  style={{ outline: template.cutMarks ? undefined : 'none' }}
                />
              ))}
            </div>
            <span className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[10px] font-semibold tracking-wide text-slate-400">
              sketsa tata letak · kartu asli dibuat saat pratinjau
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => openPrintDialog(template.printMode === 'back' ? 'back' : 'front')}
              disabled={!printItems.length}
            >
              Buat semua kartu &amp; pratinjau cetak
            </Button>
            <span className="text-[11px] text-slate-500">
              Kartu lengkap dengan QR digenerate di pratinjau, satu halaman setiap kali.
            </span>
          </div>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Tombol <strong>Cetak kartu</strong> ada di header halaman ini dan di header editor visual. Atur kertas dan tata
        letak di sini sebelum mencetak.
      </p>
    </div>
  );


  const templatePanelSlot = (
    <div className="min-w-0">
      <Card className={`xl:col-start-1 ${previewOnly ? 'hidden' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">Template kartu</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Pengaturan tersimpan di perangkat ini dan langsung dipakai untuk pratinjau serta cetak.
                </p>
              </div>
              <Button variant="secondary" onClick={reset}>
                Kembalikan bawaan
              </Button>
            </div>

            {studioPick && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-3">
                <div
                  className="shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-brand-200"
                  style={{
                    width: 104,
                    height: Math.min(140, 104 * (studioPick.spec.heightMm / Math.max(1, studioPick.spec.widthMm)))
                  }}
                >
                  <div
                    style={{
                      transform: `scale(${104 / (studioPick.spec.widthMm * 3.7795)})`,
                      transformOrigin: 'top left'
                    }}
                  >
                    <StudioTemplatePreview
                      spec={studioPick.spec}
                      data={studioPick.data}
                      theme={studioTheme(studioPick.spec)}
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold tracking-wider text-brand-700 uppercase">Dari Design Studio</p>
                  <p className="truncate text-sm font-bold text-slate-800">{studioPick.spec.name}</p>
                  <p className="text-xs text-slate-500">
                    {studioPick.spec.widthMm} × {studioPick.spec.heightMm} mm · tema {studioTheme(studioPick.spec).label}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onClick={() => applyStudioPick(true)} disabled={!sampleItem}>
                    <PenTool className="h-4 w-4" aria-hidden /> Terapkan &amp; edit
                  </Button>
                  <Button variant="secondary" onClick={() => applyStudioPick()}>
                    <CheckCheck className="h-4 w-4" aria-hidden /> Terapkan ke kartu
                  </Button>
                  <Button variant="ghost" onClick={() => navigate('/admin/studio/pustaka')}>
                    <ExternalLink className="h-4 w-4" aria-hidden /> Buka Studio
                  </Button>
                </div>
              </div>
            )}

            <div id="editor-panel" className="mt-4 scroll-mt-[320px] lg:scroll-mt-6">
              <div className="flex flex-col gap-2 xl:flex-row xl:items-start xl:gap-3">
              <div
                className="flex gap-1 overflow-x-auto pb-1 xl:w-20 xl:shrink-0 xl:flex-col xl:overflow-visible xl:pb-0"
                role="tablist"
                aria-label="Menu editor kartu"
              >
                {EDITOR_TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  const active = openSection === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={tool.label}
                      title={tool.label}
                      onClick={() => pickTool(tool.id)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[11px] font-semibold transition-all duration-200 xl:w-full xl:px-1 xl:py-2.5 ${
                        active
                          ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
                          : 'bg-white/85 text-slate-600 ring-1 ring-slate-200 hover:-translate-y-0.5 hover:text-brand-800 hover:shadow-card hover:ring-brand-300'
                      }`}
                    >
                      <Icon className="h-6 w-6 shrink-0" aria-hidden />
                      <span className={active ? 'block' : 'hidden'}>{tool.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 space-y-3 xl:mt-0 xl:min-w-0 xl:flex-1">
              <TemplateSection
                  title="Ukuran & orientasi kartu"
                  open={openSection === 'ukuran'}
                  onToggle={() => setOpenSection(openSection === 'ukuran' ? '' : 'ukuran')}
                >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    label="Ukuran kartu"
                    hint={`Hasil: ${card.widthMm.toFixed(1)} × ${card.heightMm.toFixed(1)} mm`}
                  >
                    <SelectInput
                      value={template.sizePreset}
                      onChange={(event) =>
                        update({ sizePreset: event.target.value as typeof template.sizePreset })
                      }
                    >
                      {Object.entries(CARD_SIZE_PRESETS).map(([key, preset]) => (
                        <option key={key} value={key}>
                          {preset.label}
                        </option>
                      ))}
                      <option value="custom">Ukuran sendiri (custom)</option>
                    </SelectInput>
                  </Field>
                  <Field label="Orientasi kartu" hint="Kartu diputar beserta seluruh objeknya.">
                    <SelectInput
                      value={template.orientation}
                      onChange={(event) => {
                        const next = event.target.value as typeof template.orientation;
                        if (next !== template.orientation) update(rotateCardTemplate(template, 1));
                      }}
                    >
                      <option value="landscape">Lanskap (lebar)</option>
                      <option value="portrait">Potret (tinggi)</option>
                    </SelectInput>
                  </Field>
                  {template.sizePreset === 'custom' && (
                    <>
                      <NumberField
                        label="Lebar"
                        unit="mm"
                        min={30}
                        max={150}
                        step={0.5}
                        value={template.widthMm}
                        onChange={(widthMm) => update({ widthMm })}
                      />
                      <NumberField
                        label="Tinggi"
                        unit="mm"
                        min={25}
                        max={120}
                        step={0.5}
                        value={template.heightMm}
                        onChange={(heightMm) => update({ heightMm })}
                      />
                    </>
                  )}
                </div>
              </TemplateSection>

              <TemplateSection
                  title="Teks yang tampil di kartu"
                  open={openSection === 'teks'}
                  onToggle={() => setOpenSection(openSection === 'teks' ? '' : 'teks')}
                >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Teks nama sekolah" hint="Variabel: {school}, {date}, {startDate}, {endDate}, {group}">
                    <TextInput
                      value={template.schoolNameText}
                      onChange={(event) => update({ schoolNameText: event.target.value })}
                    />
                  </Field>
                  <Field label="Judul kartu" hint="Variabel: {school}, {name}, {class}, {group}, {startDate}, {endDate}">
                    <TextInput value={template.titleText} onChange={(event) => update({ titleText: event.target.value })} />
                  </Field>
                  <Field label="Teks bawah kartu" hint="Variabel: {date}, {startDate}, {endDate}">
                    <TextInput value={template.footerText} onChange={(event) => update({ footerText: event.target.value })} />
                  </Field>
                  <Field label="Label di bawah kode">
                    <TextInput value={template.qrLabelText} onChange={(event) => update({ qrLabelText: event.target.value })} />
                  </Field>
                  <Field label="Format tanggal" hint="Dipakai untuk {startDate} dan {endDate}.">
                    <SelectInput
                      value={template.dateFormat}
                      onChange={(event) => update({ dateFormat: event.target.value as typeof template.dateFormat })}
                    >
                      {CARD_DATE_FORMATS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label} · {option.example}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Tanggal mulai berlaku">
                    <TextInput
                      type="date"
                      value={template.startDate}
                      onChange={(event) => update({ startDate: event.target.value })}
                    />
                  </Field>
                  <Field label="Tanggal berakhir">
                    <TextInput
                      type="date"
                      value={template.endDate}
                      onChange={(event) => update({ endDate: event.target.value })}
                    />
                  </Field>
                  <Field label="Teks tambahan 1" hint="Variabel sama seperti teks bawah.">
                    <TextInput
                      value={template.extraText1}
                      onChange={(event) => update({ extraText1: event.target.value })}
                      placeholder="Contoh: Berlaku untuk tahun pelajaran {startDate} - {endDate}"
                    />
                  </Field>
                  <Field label="Teks tambahan 2">
                    <TextInput
                      value={template.extraText2}
                      onChange={(event) => update({ extraText2: event.target.value })}
                    />
                  </Field>
                  <Field label="Teks tambahan 3">
                    <TextInput
                      value={template.extraText3}
                      onChange={(event) => update({ extraText3: event.target.value })}
                    />
                  </Field>
                </div>
                <div className="mt-4 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
                  <ToggleField
                    label="Tampilkan logo sekolah"
                    checked={template.showLogo}
                    onChange={(showLogo) => update({ showLogo })}
                  />
                  <ToggleField
                    label="Tampilkan nama sekolah"
                    checked={template.showSchoolName}
                    onChange={(showSchoolName) => update({ showSchoolName })}
                  />
                  <ToggleField
                    label="Tampilkan judul kartu"
                    checked={template.showTitle}
                    onChange={(showTitle) => update({ showTitle })}
                  />
                  <ToggleField
                    label="Tampilkan nama siswa"
                    checked={template.showName}
                    onChange={(showName) => update({ showName })}
                  />
                  <ToggleField label="Tampilkan NIS" checked={template.showNis} onChange={(showNis) => update({ showNis })} />
                  <ToggleField
                    label="Tampilkan NISN"
                    checked={template.showNisn}
                    onChange={(showNisn) => update({ showNisn })}
                  />
                  <ToggleField
                    label="Tampilkan kelas"
                    checked={template.showClass}
                    onChange={(showClass) => update({ showClass })}
                  />
                  <ToggleField
                    label="Tampilkan kelompok (bila siswa berkelompok)"
                    checked={template.showGroup}
                    onChange={(showGroup) => update({ showGroup })}
                  />
                  <ToggleField
                    label="Tampilkan label kode"
                    checked={template.showQrLabel}
                    onChange={(showQrLabel) => update({ showQrLabel })}
                  />
                  <ToggleField
                    label="Tampilkan isi payload kode"
                    checked={template.showPayload}
                    onChange={(showPayload) => update({ showPayload })}
                  />
                  <ToggleField
                    label="Tampilkan QR/barcode"
                    checked={template.showCode}
                    onChange={(showCode) => update({ showCode })}
                  />
                  <ToggleField
                    label="Tampilkan teks tambahan 1"
                    checked={template.showExtra1}
                    onChange={(showExtra1) => update({ showExtra1 })}
                  />
                  <ToggleField
                    label="Tampilkan teks tambahan 2"
                    checked={template.showExtra2}
                    onChange={(showExtra2) => update({ showExtra2 })}
                  />
                  <ToggleField
                    label="Tampilkan teks tambahan 3"
                    checked={template.showExtra3}
                    onChange={(showExtra3) => update({ showExtra3 })}
                  />
                </div>
              </TemplateSection>

              <TemplateSection
                  title="Warna & background"
                  open={openSection === 'warna'}
                  onToggle={() => setOpenSection(openSection === 'warna' ? '' : 'warna')}
                >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Jenis background">
                    <SelectInput
                      value={template.backgroundStyle}
                      onChange={(event) =>
                        update({ backgroundStyle: event.target.value as typeof template.backgroundStyle })
                      }
                    >
                      <option value="gradient">Gradasi (2 warna atau lebih)</option>
                        <option value="radial">Gradasi lingkaran (radial)</option>
                      <option value="solid">Warna polos</option>
                      <option value="image">Gambar dari perangkat</option>
                    </SelectInput>
                  </Field>
                  <ColorField
                    label="Warna background utama"
                    value={template.backgroundColor}
                    onChange={(backgroundColor) => update({ backgroundColor })}
                  />
                  {(template.backgroundStyle === 'gradient' || template.backgroundStyle === 'radial') && (
                    <ColorField
                      label="Warna background akhir"
                      value={template.backgroundGradientTo}
                      onChange={(backgroundGradientTo) => update({ backgroundGradientTo })}
                    />
                  )}
                                    <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">Gambar latar (tema) diatur satu tempat di Editor Visual → Properti → Latar kartu.</p>
                  <ColorField
                    label="Warna aksen (judul)"
                    value={template.accentColor}
                    onChange={(accentColor) => update({ accentColor })}
                  />
                  <ColorField
                    label="Warna teks utama"
                    value={template.textColor}
                    onChange={(textColor) => update({ textColor })}
                  />
                  <ColorField
                    label="Warna teks pendukung"
                    value={template.mutedTextColor}
                    onChange={(mutedTextColor) => update({ mutedTextColor })}
                  />
                  <ColorField
                    label="Warna garis tepi"
                    value={template.borderColor}
                    onChange={(borderColor) => update({ borderColor })}
                  />
                  <ColorField
                    label="Warna latar kode"
                    value={template.qrBackgroundColor}
                    onChange={(qrBackgroundColor) => update({ qrBackgroundColor })}
                  />
                  <ColorField label="Warna kode" value={template.qrColor} onChange={(qrColor) => update({ qrColor })} />
                  <NumberField
                    label="Ketebalan garis tepi"
                    unit="px"
                    min={0}
                    max={8}
                    value={template.borderWidth}
                    onChange={(borderWidth) => update({ borderWidth })}
                  />
                  <NumberField
                    label="Lengkung sudut"
                    unit="px"
                    min={0}
                    max={30}
                    value={template.borderRadius}
                    onChange={(borderRadius) => update({ borderRadius })}
                  />
                </div>
              </TemplateSection>

              <TemplateSection
                  title="Pas foto siswa"
                  open={openSection === 'foto'}
                  onToggle={() => setOpenSection(openSection === 'foto' ? '' : 'foto')}
                >
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <ToggleField
                      label="Tampilkan pas foto"
                      checked={template.showPhoto}
                      onChange={(showPhoto) => update({ showPhoto })}
                    />
                    <NumberField
                      label="Lebar foto"
                      unit="mm"
                      min={8}
                      max={60}
                      step={0.5}
                      value={template.photoWidthMm}
                      onChange={(photoWidthMm) => update({ photoWidthMm })}
                    />
                    <NumberField
                      label="Jarak dari kanan"
                      unit="mm"
                      min={0}
                      max={80}
                      step={0.5}
                      value={template.photoOffsetXmm}
                      onChange={(photoOffsetXmm) => update({ photoOffsetXmm })}
                    />
                    <NumberField
                      label="Jarak dari atas"
                      unit="mm"
                      min={0}
                      max={80}
                      step={0.5}
                      value={template.photoOffsetYmm}
                      onChange={(photoOffsetYmm) => update({ photoOffsetYmm })}
                    />
                    <Field label="Bentuk foto">
                      <SelectInput
                        value={template.photoShape}
                        onChange={(event) => update({ photoShape: event.target.value as typeof template.photoShape })}
                      >
                        <option value="rounded">Kotak membulat</option>
                        <option value="circle">Lingkaran</option>
                        <option value="square">Kotak</option>
                      </SelectInput>
                    </Field>
                    <ToggleField
                      label="Tampilkan bingkai foto"
                      checked={template.photoBorder}
                      onChange={(photoBorder) => update({ photoBorder })}
                    />
                  </div>
                  <InfoBanner>
                    Pas foto diambil dari kolom foto di <strong>Data Siswa</strong> (tombol Foto). Siswa tanpa foto
                    tampil dengan inisial nama. Ukuran tampil mengikuti rasio pas foto 3:4.
                  </InfoBanner>
                </TemplateSection>

                <TemplateSection
                  title="Jenis kode, font & ukuran teks"
                  open={openSection === 'kode'}
                  onToggle={() => setOpenSection(openSection === 'kode' ? '' : 'kode')}
                >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    label="Jenis kode pada kartu"
                    hint="Barcode Code 128 berisi NIS siswa; scanner sudah mengenali NIS/NISN maupun payload QR."
                  >
                    <SelectInput
                      value={template.codeType}
                      onChange={(event) => update({ codeType: event.target.value as typeof template.codeType })}
                    >
                      <option value="qr">QR code</option>
                      <option value="barcode">Barcode 1D (Code 128)</option>
                    </SelectInput>
                  </Field>
                  <Field
                    label="Ukuran kode"
                    hint={`Otomatis ${codeLayout.autoSize} px · maksimal ${codeLayout.maxSize} px · dipakai ${codeEffectiveSize} px`}
                  >
                    <SelectInput
                      value={template.codeSizing}
                      onChange={(event) => update({ codeSizing: event.target.value as typeof template.codeSizing })}
                    >
                      <option value="auto">Otomatis mengikuti kartu</option>
                      <option value="fixed">Ukuran manual</option>
                    </SelectInput>
                  </Field>
                  <Field
                    label="Posisi kode"
                    hint={
                      !template.showCode
                        ? 'Kode sedang dinonaktifkan.'
                        : template.codePosition === 'auto'
                          ? `Otomatis memilih ${positionLabel} sesuai ukuran kartu (${card.widthMm} × ${card.heightMm} mm).`
                          : `Kode ditempatkan di ${positionLabel} kartu.`
                    }
                  >
                    <SelectInput
                      value={template.codePosition}
                      onChange={(event) => {
                        update({ codePosition: event.target.value as typeof template.codePosition });
                        setPositionTouched(true);
                      }}
                    >
                      <option value="auto">Otomatis (ikuti desain)</option>
                      <option value="left">Kiri</option>
                      <option value="right">Kanan</option>
                      <option value="top">Atas</option>
                      <option value="bottom">Bawah</option>
                    </SelectInput>
                  </Field>
                  <FontField
                    label="Font bawaan"
                    family={template.fontFamily}
                    customStack={template.customFontStack}
                    onFamilyChange={(fontFamily) => update({ fontFamily })}
                    onCustomStackChange={(customFontStack) => update({ customFontStack })}
                  />
                  <Field
                    label="Font khusus dari berkas (opsional)"
                    hint="Unggah .woff/.woff2/.ttf/.otf (maks 1,5 MB). Langsung dipakai sebagai font bawaan kartu."
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        accept=".woff,.woff2,.ttf,.otf"
                        aria-label="Unggah font khusus"
                        onChange={handleCustomFont}
                        className="w-full text-xs text-slate-600 file:mr-2 file:min-h-9 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:text-sm file:font-semibold file:text-white"
                      />
                      {template.customFontFace && (
                        <>
                          <span className="text-xs font-medium text-brand-800">Font khusus aktif di kartu</span>
                          <Button variant="secondary" onClick={() => update({ customFontFace: null })}>
                            Hapus font
                          </Button>
                        </>
                      )}
                    </div>
                  </Field>
                  <NumberField
                    label="Ukuran judul"
                    unit="px"
                    min={7}
                    max={22}
                    value={template.titleFontSize}
                    onChange={(titleFontSize) => update({ titleFontSize })}
                  />
                  <NumberField
                    label="Ukuran nama siswa"
                    unit="px"
                    min={9}
                    max={28}
                    value={template.nameFontSize}
                    onChange={(nameFontSize) => update({ nameFontSize })}
                  />
                  <NumberField
                    label="Ukuran teks detail"
                    unit="px"
                    min={7}
                    max={18}
                    value={template.detailFontSize}
                    onChange={(detailFontSize) => update({ detailFontSize })}
                  />
                  <NumberField
                    label="Ukuran kode (manual)"
                    unit="px"
                    min={16}
                    max={codeLayout.maxSize}
                    step={1}
                    value={Math.min(template.qrSize, codeLayout.maxSize)}
                    onChange={(qrSize) => update({ qrSize })}
                  />
                  <Field label="Tingkat koreksi QR" hint="M default; H lebih tahan rusak tapi lebih padat.">
                    <SelectInput
                      value={template.qrErrorCorrection}
                      onChange={(event) =>
                        update({ qrErrorCorrection: event.target.value as typeof template.qrErrorCorrection })
                      }
                    >
                      <option value="L">L · rendah</option>
                      <option value="M">M · sedang</option>
                      <option value="Q">Q · tinggi</option>
                      <option value="H">H · sangat tinggi</option>
                    </SelectInput>
                  </Field>
                </div>
                <InfoBanner>
                  Mode <strong>Otomatis</strong> menyesuaikan kode dengan ukuran kartu, orientasi, posisi, dan teks yang
                  ditampilkan, sehingga QR/barcode tidak menutupi data siswa. Mode <strong>Manual</strong> memakai ukuran
                  yang Anda masukkan sampai batas maksimal di atas; batas tersebut dihitung ulang saat kartu, posisi,
                  atau teks diubah agar tampilan tetap rapi.
                </InfoBanner>
              </TemplateSection>

              <TemplateSection
                  title="Font, ukuran, rotasi & posisi per elemen teks"
                  open={openSection === 'elemen'}
                  onToggle={() => setOpenSection(openSection === 'elemen' ? '' : 'elemen')}
                >
                <InfoBanner>
                  Setiap elemen bisa diatur: font, warna, <strong>ukuran font (px)</strong>, <strong>rotasi</strong>, perataan, tebal/miring, dan <strong>geser posisi</strong> (X/Y, mm). Ukuran 0 = otomatis mengikuti ukuran bawaan. Teks tetap dibungkus agar tidak terpotong.
                </InfoBanner>
                <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Pilih elemen teks">
                  {CARD_TEXT_ELEMENTS.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setElementKey(key)}
                      aria-pressed={elementKey === key}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        elementKey === key
                          ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-700 hover:ring-brand-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-3">
                  {CARD_TEXT_ELEMENTS.filter((element) => element.key === elementKey).map(({ key, label }) => {
                    const st = (template.textStyles as any)[key] || { fontSize: 0, rotation: 0, align: 'left', offsetX: 0, offsetY: 0, bold: false, italic: false };
                    const setSt = (patch: Record<string, unknown>) =>
                      update({ textStyles: { ...template.textStyles, [key]: { ...st, ...patch } } as any });
                    return (
                      <div key={key} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                        <p className="text-xs font-semibold text-slate-800">{label}</p>
                        <FontField
                          label="Font"
                          family={template.textFonts[key] as CardFont}
                          customStack={template.textCustomFonts[key] ?? template.customFontStack}
                          color={template.textColors[key] ?? template.textColor}
                          onFamilyChange={(family) => update({ textFonts: { ...template.textFonts, [key]: family } })}
                          onCustomStackChange={(stack) => update({ textCustomFonts: { ...template.textCustomFonts, [key]: stack } })}
                          onColorChange={(color) => update({ textColors: { ...template.textColors, [key]: color } })}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Field label="Ukuran font (px, 0=auto)">
                            <TextInput type="number" min={0} max={72} step={1} value={st.fontSize} onChange={(e) => setSt({ fontSize: Number(e.target.value || 0) })} />
                          </Field>
                          <Field label="Rotasi (°)">
                            <TextInput type="number" min={-180} max={180} step={1} value={st.rotation} onChange={(e) => setSt({ rotation: Number(e.target.value || 0) })} />
                          </Field>
                          <Field label="Geser X (mm)">
                            <TextInput type="number" min={-80} max={80} step={0.5} value={st.offsetX} onChange={(e) => setSt({ offsetX: Number(e.target.value || 0) })} />
                          </Field>
                          <Field label="Geser Y (mm)">
                            <TextInput type="number" min={-80} max={80} step={0.5} value={st.offsetY} onChange={(e) => setSt({ offsetY: Number(e.target.value || 0) })} />
                          </Field>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                          <label className="flex items-center gap-1">Rata
                            <select className="rounded border px-1 py-0.5 text-xs" value={st.align} onChange={(e) => setSt({ align: e.target.value })}>
                              <option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option>
                            </select>
                          </label>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={!!st.bold} onChange={(e) => setSt({ bold: e.target.checked })} /> Tebal</label>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={!!st.italic} onChange={(e) => setSt({ italic: e.target.checked })} /> Miring</label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TemplateSection>

              <TemplateSection
                  title="Teks bebas (tambah teks manual di mana saja)"
                  open={openSection === 'bebas'}
                  onToggle={() => setOpenSection(openSection === 'bebas' ? '' : 'bebas')}
                >
                <InfoBanner>
                  Tambahkan teks bebas di atas kartu (posisi X/Y dalam mm dari sudut kiri-atas kartu). Bisa diputar, diganti font/ukuran/warna, dan dipakai untuk label apa saja. Mendukung variabel seperti {'{school}'}, {'{name}'}, {'{nis}'}.
                </InfoBanner>
                <div className="mt-3 space-y-3">
                  {(template.customTexts ?? []).map((ct, idx) => (
                    <div key={ct.id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-800">Teks #{idx + 1}</p>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={ct.visible} onChange={(e) => {
                            const list = [...(template.customTexts ?? [])]; list[idx] = { ...ct, visible: e.target.checked }; update({ customTexts: list });
                          }} /> Tampil</label>
                          <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => {
                            const list = (template.customTexts ?? []).filter((_, i) => i !== idx); update({ customTexts: list });
                          }}>Hapus</button>
                        </div>
                      </div>
                      <Field label="Isi teks">
                        <TextInput value={ct.text} onChange={(e) => { const list=[...(template.customTexts ?? [])]; list[idx]={...ct, text:e.target.value}; update({customTexts:list}); }} placeholder="Tulis teks..." />
                      </Field>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Field label="X (mm)"><TextInput type="number" step={0.5} value={ct.x} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,x:Number(e.target.value||0)}; update({customTexts:list});}} /></Field>
                        <Field label="Y (mm)"><TextInput type="number" step={0.5} value={ct.y} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,y:Number(e.target.value||0)}; update({customTexts:list});}} /></Field>
                        <Field label="Ukuran (px)"><TextInput type="number" min={6} max={72} value={ct.fontSize} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,fontSize:Number(e.target.value||10)}; update({customTexts:list});}} /></Field>
                        <Field label="Rotasi (°)"><TextInput type="number" min={-180} max={180} value={ct.rotation} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,rotation:Number(e.target.value||0)}; update({customTexts:list});}} /></Field>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Field label="Font">
                          <SelectInput value={ct.font} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,font:e.target.value as CardFont}; update({customTexts:list});}}>
                            {FONT_GROUPS.map((g)=>(<optgroup key={g} label={g}>{Object.entries(CARD_FONTS).filter(([,f])=>f.group===g).map(([k,f])=>(<option key={k} value={k}>{f.label}</option>))}</optgroup>))}
                          </SelectInput>
                        </Field>
                        <Field label="Warna">
                          <div className="flex items-center gap-2">
                            <input type="color" value={ct.color} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,color:e.target.value}; update({customTexts:list});}} className="h-9 w-10 shrink-0 cursor-pointer rounded border bg-white p-1" />
                            <TextInput value={ct.color} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,color:e.target.value}; update({customTexts:list});}} />
                          </div>
                        </Field>
                        <div className="flex items-end gap-3 pb-1 text-xs text-slate-700">
                          <label className="flex items-center gap-1">Rata
                            <select className="rounded border px-1 py-0.5 text-xs" value={ct.align} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,align:e.target.value as TextAlign}; update({customTexts:list});}}>
                              <option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option>
                            </select>
                          </label>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={ct.bold} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,bold:e.target.checked}; update({customTexts:list});}} /> Tebal</label>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={ct.italic} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,italic:e.target.checked}; update({customTexts:list});}} /> Miring</label>
                        </div>
                      </div>
                      {ct.font === 'custom' && (
                        <Field label="Stack font sendiri">
                          <TextInput value={ct.customFont} onChange={(e)=>{const list=[...(template.customTexts??[])]; list[idx]={...ct,customFont:e.target.value}; update({customTexts:list});}} placeholder="Nama font, fallback..." />
                        </Field>
                      )}
                    </div>
                  ))}
                  <Button variant="secondary" onClick={() => {
                    const item: CustomTextItem = { id: `ct-${Date.now()}`, text: 'Teks baru', font: 'sans', customFont: 'Verdana, Geneva, sans-serif', color: template.textColor, fontSize: 10, rotation: 0, align: 'left', x: 4, y: 4, bold: false, italic: false, visible: true };
                    update({ customTexts: [...(template.customTexts ?? []), item] });
                  }}>+ Tambah teks</Button>
                </div>
              </TemplateSection>

              <TemplateSection
                  title="Sisi belakang kartu (bolak-balik)"
                  open={openSection === 'belakang'}
                  onToggle={() => setOpenSection(openSection === 'belakang' ? '' : 'belakang')}
                >
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Jenis background belakang">
                      <SelectInput
                        value={template.backBackgroundStyle}
                        onChange={(event) =>
                          update({ backBackgroundStyle: event.target.value as typeof template.backBackgroundStyle })
                        }
                      >
                        <option value="gradient">Gradasi (2 warna atau lebih)</option>
                        <option value="radial">Gradasi lingkaran (radial)</option>
                        <option value="solid">Warna polos</option>
                        <option value="image">Gambar dari perangkat</option>
                      </SelectInput>
                    </Field>
                    <ColorField
                      label="Warna background belakang"
                      value={template.backBackgroundColor}
                      onChange={(backBackgroundColor) => update({ backBackgroundColor })}
                    />
                    {(template.backBackgroundStyle === 'gradient' || template.backBackgroundStyle === 'radial') && (
                      <ColorField
                        label="Warna akhir belakang"
                        value={template.backBackgroundGradientTo}
                        onChange={(backBackgroundGradientTo) => update({ backBackgroundGradientTo })}
                      />
                    )}
                                            <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">Gambar latar belakang diatur di Editor Visual sisi Belakang → Properti.</p>
                    <Field label="Judul belakang">
                      <TextInput
                        value={template.backTitleText}
                        onChange={(event) => update({ backTitleText: event.target.value })}
                      />
                    </Field>
                    <Field
                      label="Paragraf belakang"
                      hint="Variabel: {school}, {name}, {nis}, {nisn}, {class}, {group}, {groupDescription}, {groupCount}, {startDate}, {endDate}."
                    >
                      <TextInput
                        value={template.backBodyText}
                        onChange={(event) => update({ backBodyText: event.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="mt-4 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
                    <ToggleField
                      label="Tampilkan logo di belakang"
                      checked={template.showBackLogo}
                      onChange={(showBackLogo) => update({ showBackLogo })}
                    />
                    <ToggleField
                      label="Tampilkan nama sekolah di belakang"
                      checked={template.showBackSchoolName}
                      onChange={(showBackSchoolName) => update({ showBackSchoolName })}
                    />
                    <ToggleField
                      label="Tampilkan identitas siswa di belakang"
                      checked={template.showBackIdentity}
                      onChange={(showBackIdentity) => update({ showBackIdentity })}
                    />
                    <ToggleField
                      label="Tampilkan QR Code di belakang"
                      checked={template.showBackCode}
                      onChange={(showBackCode) => update({ showBackCode })}
                    />
                    <NumberField
                      label="Ukuran QR belakang"
                      unit="mm"
                      min={8}
                      max={60}
                      step={0.5}
                      value={template.backCodeSizeMm}
                      onChange={(backCodeSizeMm) => update({ backCodeSizeMm })}
                    />
                  </div>
                  <InfoBanner>
                    Aktifkan mode <strong>Bolak-balik</strong> pada bagian Format cetak agar sisi belakang ikut
                    dicetak. Teks bebas hanya tampil di sisi depan.
                  </InfoBanner>
                </TemplateSection>

                
              </div>
              </div>
            </div>
          </Card>
    </div>
  );


  const projectSlot = (
    <CardProjectSection
      template={template}
      sampleItem={sampleItem}
      schoolName={schoolName}
      logoUrl={logoUrl}
      onOpenTemplate={(next) => update(next)}
      notify={(message, tone) => pushToast(message, tone)}
    />
  );

  const studentListSlot = data ? (
      <Card className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-900">Daftar siswa</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Pilih beberapa siswa sekaligus untuk diterbitkan, dicetak, atau dikeluarkan dari editor. Data asli
                  tidak pernah dihapus dari halaman ini.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => openQrPrint(filteredStudents.map((student) => student.id))}>
                  <Printer className="h-4 w-4" aria-hidden /> Cetak QR
                </Button>
                <Button
                  variant="secondary"
                  loading={zipBusy}
                  onClick={() => void downloadQrZip(filteredStudents.map((student) => student.id))}
                >
                  <Download className="h-4 w-4" aria-hidden /> Unduh ZIP
                </Button>
                <Button variant="secondary" onClick={() => setHistoryOpen(true)}>
                  <History className="h-4 w-4" aria-hidden /> Riwayat QR
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    reload();
                    setStudioPick(readStudioPick());
                    setNotice('Data ditarik ulang dari database.');
                  }}
                >
                  <Database className="h-4 w-4" aria-hidden /> Tarik data
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setImportOpen(true);
                    setImportError(null);
                    setImportResult(null);
                  }}
                >
                  <Upload className="h-4 w-4" aria-hidden /> Impor siswa
                </Button>
              </div>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <Field label="Filter kelas">
                <SelectInput value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
                  <option value="">Semua kelas</option>
                  {data.classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Filter status QR">
                <SelectInput
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
                >
                  <option value="semua">Semua status</option>
                  <option value="aktif">QR aktif</option>
                  <option value="nonaktif">QR nonaktif / dicabut</option>
                  <option value="tanpa">Belum punya QR</option>
                </SelectInput>
              </Field>
              <Field label="Urutkan">
                <SelectInput
                  value={studentSort}
                  onChange={(event) => setStudentSort(event.target.value as typeof studentSort)}
                >
                  <option value="nama">Nama (A–Z)</option>
                  <option value="kelas">Kelas</option>
                  <option value="nis">NIS/NISN</option>
                </SelectInput>
              </Field>
            </div>

            {removedStudents.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-2.5">
                <span className="text-xs font-semibold text-slate-600">Dikeluarkan dari editor:</span>
                {removedStudents.slice(0, 5).map((student) => (
                  <span key={student.id} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                    {student.full_name}
                  </span>
                ))}
                {removedStudents.length > 5 && <span className="text-[11px] text-slate-500">+{removedStudents.length - 5}</span>}
                <Button variant="ghost" onClick={restoreAll}>
                  <Eye className="h-4 w-4" aria-hidden /> Tampilkan lagi
                </Button>
              </div>
            )}

            {pickedStudents.size > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-3 py-2">
                <span className="text-sm font-bold text-brand-800">{pickedStudents.size} siswa dipilih</span>
                <Button
                  variant="primary"
                  loading={bulkBusy}
                  onClick={() => {
                    const ids = [...pickedStudents];
                    const existing = ids.filter((id) => activeCodeFor(id)).length;
                    setConfirmState({
                      title: `Terbitkan QR untuk ${ids.length} siswa?`,
                      body: existing
                        ? `${existing} siswa sudah punya QR aktif dan akan di-regenerate — QR lama otomatis dicabut server dan kartu lama tidak bisa dipakai lagi. Lanjutkan?`
                        : 'QR baru akan dibuat oleh server untuk siswa yang belum memilikinya.',
                      confirmLabel: 'Terbitkan',
                      onConfirm: () => void issueMany(ids)
                    });
                  }}
                >
                  <CheckCheck className="h-4 w-4" aria-hidden /> Terbitkan
                </Button>
                <Button variant="secondary" onClick={() => askRegenerate([...pickedStudents])}>
                  <RefreshCw className="h-4 w-4" aria-hidden /> Regenerate
                </Button>
                <Button variant="secondary" loading={zipBusy} onClick={() => void downloadQrZip([...pickedStudents])}>
                  <Download className="h-4 w-4" aria-hidden /> Unduh ZIP
                </Button>
                <Button variant="secondary" onClick={() => openQrPrint([...pickedStudents])}>
                  <Printer className="h-4 w-4" aria-hidden /> Cetak QR
                </Button>
                <Button variant="secondary" onClick={focusPickedForPrint}>
                  <Printer className="h-4 w-4" aria-hidden /> Cetak kartu terpilih
                </Button>
                <Button variant="ghost" className="text-rose-700 hover:bg-rose-50" onClick={removePicked}>
                  <EyeOff className="h-4 w-4" aria-hidden /> Keluarkan
                </Button>
                <Button variant="ghost" onClick={() => setPickedStudents(new Set())}>
                  Batal
                </Button>
              </div>
            )}

            {filteredStudents.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  title={keyword || classFilter || statusFilter !== 'semua' ? 'Tidak ada siswa yang cocok' : 'Belum ada siswa aktif'}
                  description={keyword || classFilter || statusFilter !== 'semua' ? 'Coba kata kunci atau filter lain.' : 'Tambahkan siswa di Data Induk → Siswa.'}
                />
              </div>
            ) : (
              <>
                <ul className="mt-3 space-y-2 md:hidden" aria-label="Daftar siswa (mobile)">
                  {pagedStudents.map((student) => {
                    const active = activeCodeFor(student.id);
                    const latest = latestCode(student.id);
                    const picked = pickedStudents.has(student.id);
                    const photo = studentPhotoUrl(student.photo_path);
                    return (
                      <li
                        key={student.id}
                        className={`rounded-2xl border p-3 ${picked ? 'border-brand-300 bg-brand-50/60' : 'border-slate-200 bg-white/80'}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={() => togglePick(student.id)}
                            aria-label={`Pilih ${student.full_name}`}
                            className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                          />
                          {photo ? (
                            <img src={photo} alt="" className="h-11 w-9 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
                          ) : (
                            <span aria-hidden className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 font-heading text-xs font-bold text-brand-700 ring-1 ring-brand-100">
                              {student.full_name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('')}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-800">{student.full_name}</p>
                            <p className="text-[11px] text-slate-500">
                              {student.nisn ?? student.nis ?? '-'} ·{' '}
                              {data.classes.find((item) => item.id === student.class_id)?.name ?? '-'}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {active ? <Badge tone="success">QR aktif</Badge> : latest ? <Badge tone="warning">Nonaktif</Badge> : <Badge>Belum ada</Badge>}
                              <span className="text-[10px] text-slate-400">
                                {latest ? formatDateTimeJakarta(latest.issued_at) : '-'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Button variant="secondary" onClick={() => setPreviewStudentId(student.id)}>
                            <Eye className="h-4 w-4" aria-hidden /> Detail
                          </Button>
                          <Button
                            variant={active ? 'secondary' : 'primary'}
                            loading={busyId === student.id}
                            onClick={() => (active ? askRegenerate([student.id]) : void issue(student.id))}
                          >
                            <RefreshCw className="h-4 w-4" aria-hidden /> {active ? 'Regenerate' : 'Terbitkan'}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3 hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="w-10 py-2">
                          <input
                            type="checkbox"
                            checked={allFilteredPicked}
                            onChange={togglePickAll}
                            aria-label="Pilih semua siswa"
                            className="h-4 w-4 accent-brand-700"
                          />
                        </th>
                        <th className="py-2">No.</th>
                        <th className="py-2">Foto</th>
                        <th className="py-2">Nama lengkap</th>
                        <th className="py-2">NISN/NIS</th>
                        <th className="py-2">Kelas</th>
                        <th className="py-2">Status QR</th>
                        <th className="py-2">Terbit</th>
                        <th className="py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pagedStudents.map((student, index) => {
                        const active = activeCodeFor(student.id);
                        const latest = latestCode(student.id);
                        const picked = pickedStudents.has(student.id);
                        const photo = studentPhotoUrl(student.photo_path);
                        return (
                          <tr key={student.id} className={picked ? 'bg-brand-50/50' : undefined}>
                            <td className="py-2">
                              <input
                                type="checkbox"
                                checked={picked}
                                onChange={() => togglePick(student.id)}
                                aria-label={`Pilih ${student.full_name}`}
                                className="h-4 w-4 accent-brand-700"
                              />
                            </td>
                            <td className="py-2 font-mono text-xs text-slate-500">
                              {(safePage - 1) * QR_PAGE_SIZE + index + 1}
                            </td>
                            <td className="py-2">
                              {photo ? (
                                <img src={photo} alt={`Foto ${student.full_name}`} className="h-12 w-10 rounded-lg object-cover ring-1 ring-slate-200" />
                              ) : (
                                <span aria-hidden className="flex h-12 w-10 items-center justify-center rounded-lg bg-brand-50 font-heading text-xs font-bold text-brand-700 ring-1 ring-brand-100">
                                  {student.full_name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('')}
                                </span>
                              )}
                            </td>
                            <td className="py-2 font-medium">{student.full_name}</td>
                            <td className="py-2 font-mono text-xs text-slate-600">{student.nisn ?? student.nis ?? '-'}</td>
                            <td className="py-2 text-slate-600">
                              {data.classes.find((item) => item.id === student.class_id)?.name ?? '-'}
                            </td>
                            <td className="py-2">
                              {active ? <Badge tone="success">Aktif</Badge> : latest ? <Badge tone="warning">Nonaktif</Badge> : <Badge>Belum ada</Badge>}
                            </td>
                            <td className="py-2 text-xs whitespace-nowrap text-slate-500">
                              {latest ? formatDateTimeJakarta(latest.issued_at) : '-'}
                            </td>
                            <td className="py-2 text-right">
                              <div className="inline-flex gap-1">
                                <Button variant="ghost" onClick={() => setPreviewStudentId(student.id)} aria-label={`Detail QR ${student.full_name}`} title="Detail QR">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant={active ? 'secondary' : 'primary'}
                                  loading={busyId === student.id}
                                  onClick={() => (active ? askRegenerate([student.id]) : void issue(student.id))}
                                  aria-label={active ? `Regenerate QR ${student.full_name}` : `Terbitkan QR ${student.full_name}`}
                                  title={active ? 'Regenerate QR (QR lama dicabut)' : 'Terbitkan QR'}
                                >
                                  <RefreshCw className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Menampilkan {(safePage - 1) * QR_PAGE_SIZE + 1}–{Math.min(safePage * QR_PAGE_SIZE, filteredStudents.length)} dari{' '}
                    {filteredStudents.length} siswa
                  </p>
                  <div className="flex items-center gap-1">
                    <Button variant="secondary" disabled={safePage <= 1} onClick={() => setListPage(safePage - 1)} aria-label="Halaman sebelumnya">
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="px-2 text-xs font-semibold text-slate-600">
                      Hal. {safePage}/{totalPages}
                    </span>
                    <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setListPage(safePage + 1)} aria-label="Halaman berikutnya">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>
  ) : null;

  return (
    <>
      <PageHeader
        title="Kartu QR Code"
        subtitle="Kartu QR unik per siswa. Template bisa diatur, lalu dicetak langsung dari browser."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={openWizard}>
              Produksi Massal
            </Button>
            <Button variant="secondary" onClick={() => void exportCardsPdf()} loading={pdfBusy} disabled={!printItems.length}>
              Unduh PDF
            </Button>
            <Button onClick={() => openPrintDialog(previewSide === 'belakang' ? 'back' : 'front')} disabled={!printItems.length}>
              Cetak {printItems.length} kartu
            </Button>
          </div>
        }
      />
      <ErrorBanner message={error ?? actionError ?? fontError ?? groupError} />
      {notice && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="shrink-0 text-xs font-bold hover:underline">
            Tutup
          </button>
        </div>
      )}
      {loading && <LoadingState />}
      {!editorOpen && !loading && data && (
        <Card className="shadow-xl">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-900">Kanvas pratinjau</h2>
                <p className="mt-1 hidden text-sm text-slate-500 sm:block">
                  Perubahan template langsung terlihat di sini dan dipakai saat mencetak.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Alat kanvas">
                <button type="button" onClick={undo} disabled={!canUndo} aria-label="Urungkan" title="Urungkan" className={canvasTool}>
                  <Undo2 className="h-4 w-4" />
                </button>
                <button type="button" onClick={redo} disabled={!canRedo} aria-label="Ulangi" title="Ulangi" className={canvasTool}>
                  <Redo2 className="h-4 w-4" />
                </button>
                <span aria-hidden className="mx-0.5 h-5 w-px bg-slate-200" />
                <button
                  type="button"
                  aria-label="Perkecil kanvas"
                  onClick={() => {
                    setAutoFit(false);
                    setZoom(Math.max(0.2, +(effectiveZoom - 0.25).toFixed(2)));
                  }}
                  className={canvasTool}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-11 text-center text-xs font-semibold text-slate-600">
                  {Math.round(effectiveZoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Perbesar kanvas"
                  onClick={() => {
                    setAutoFit(false);
                    setZoom(Math.min(2.5, +(effectiveZoom + 0.25).toFixed(2)));
                  }}
                  className={canvasTool}
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button type="button" onClick={fitCanvas} aria-label="Fit canvas" title="Fit canvas" className={canvasTool}>
                  <Maximize className="h-4 w-4" />
                </button>
                <button type="button" onClick={toggleCanvasFullscreen} aria-label="Layar penuh" title="Layar penuh" className={canvasTool}>
                  <Expand className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePreviewOnly}
                  aria-label={previewOnly ? 'Keluar mode pratinjau' : 'Mode pratinjau'}
                  title={previewOnly ? 'Keluar mode pratinjau' : 'Mode pratinjau (sembunyikan panel lain)'}
                  aria-pressed={previewOnly}
                  className={`${canvasTool} ${previewOnly ? 'bg-brand-600 text-white ring-brand-600 hover:text-white' : ''}`}
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void exportCardImage('png')}
                  disabled={printItems.length === 0}
                  aria-label="Ekspor kartu PNG"
                  title="Ekspor PNG"
                  className={canvasTool}
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void exportCardImage('jpeg')}
                  disabled={printItems.length === 0}
                  aria-label="Ekspor kartu JPG"
                  title="Ekspor JPG"
                  className={canvasTool}
                >
                  <span className="text-[9px] font-bold">JPG</span>
                </button>
                <span
                  className="ml-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700"
                  title="Template tersimpan otomatis di perangkat"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden /> {savedAt ? `Tersimpan ${savedAt}` : 'Autosave'}
                </span>
              </div>
            </div>
            {printItems.length > 0 && (
              <div className="mt-3 flex gap-1 rounded-full bg-slate-100 p-1" role="tablist" aria-label="Sisi kartu">
                {(['depan', 'belakang'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    role="tab"
                    aria-selected={previewSide === side}
                    onClick={() => setPreviewSide(side)}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      previewSide === side ? 'bg-white text-brand-800 shadow' : 'text-slate-500 hover:text-brand-700'
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>
            )}
            <div ref={previewRef} className="mt-3 overflow-x-auto rounded-2xl bg-brand-900 bg-blueprint p-4 ring-1 ring-white/10">
              {printItems.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-300">Pilih minimal satu kartu untuk pratinjau.</p>
              ) : (
                <div className="relative" style={{ height: `${(previewCardHeight + 8) * effectiveZoom}px` }}>
                  <div
                    className="flex w-max gap-4"
                    style={{ transform: `scale(${effectiveZoom})`, transformOrigin: 'top left' }}
                  >
                    {previewItem && (
                      <div
                        key={`${previewItem.qr.id}-${previewSide}-${fontTick}`}
                        ref={cardExportRef}
                        className="shrink-0 shadow-md"
                      >
                        {previewSide === 'belakang' ? (
                          <StudentCardBack
                            student={previewItem.student}
                            qr={previewItem.qr}
                            classNameLabel={previewItem.classNameLabel}
                            groupName={previewItem.groupName}
                            groupDescription={previewItem.groupDescription}
                            groupMemberCount={previewItem.groupMemberCount}
                            template={template}
                            schoolName={schoolName}
                            logoUrl={logoUrl}
                          />
                        ) : (
                          <StudentCard
                            student={previewItem.student}
                            qr={previewItem.qr}
                            classNameLabel={previewItem.classNameLabel}
                            groupName={previewItem.groupName}
                            groupDescription={previewItem.groupDescription}
                            groupMemberCount={previewItem.groupMemberCount}
                            template={template}
                            schoolName={schoolName}
                            logoUrl={logoUrl}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {printItems.length > 1 && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => setPreviewIndex((current) => Math.max(0, Math.min(current, printItems.length - 1) - 1))}
                  disabled={activePreviewIndex === 0}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold transition hover:border-brand-300 disabled:opacity-40"
                >
                  &#8249; Sebelumnya
                </button>
                <span className="text-center font-medium">
                  Kartu {activePreviewIndex + 1} dari {printItems.length}
                  {previewItem ? ` · ${previewItem.student.full_name}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewIndex((current) => Math.min(printItems.length - 1, Math.min(current, printItems.length - 1) + 1))
                  }
                  disabled={activePreviewIndex >= printItems.length - 1}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold transition hover:border-brand-300 disabled:opacity-40"
                >
                  Berikutnya &#8250;
                </button>
              </div>
            )}
            <p className="mt-1.5 text-xs text-slate-500">
              Kanvas hanya menggambar satu kartu agar aplikasi tetap ringan.
              {printItems.length > 1
                ? ` ${printItems.length - 1} kartu lainnya digenerate dari desain ini saat Anda membuka cetak.`
                : ' Kartu lain digenerate dari desain ini saat Anda membuka cetak.'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Lembar cetak otomatis memakai {template.pageFormat} {template.pageOrientation} · {grid.count}{' '}
              kartu/halaman ({grid.columns} kolom × {grid.rows} baris). Ukuran kartu {card.widthMm.toFixed(1)} ×{' '}
              {card.heightMm.toFixed(1)} mm; kertas {page.widthMm} × {page.heightMm} mm.
            </p>
            <Button
              variant="secondary"
              className="mt-3 w-full"
              disabled={!sampleItem}
              onClick={() => setEditorOpen(true)}
            >
              <PenTool className="h-4 w-4" aria-hidden /> Buka editor visual
            </Button>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[11px] font-medium text-slate-500">
              <span className="font-mono">
                {card.widthMm.toFixed(2)} × {card.heightMm.toFixed(2)} mm
              </span>
              <span aria-hidden>·</span>
              <span>Halaman 1/1</span>
              <span aria-hidden>·</span>
              <span>Zoom kanvas {Math.round(effectiveZoom * 100)}%</span>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <Check className="h-3 w-3" aria-hidden /> {savedAt ? `Tersimpan otomatis ${savedAt}` : 'Tersimpan otomatis'}
              </span>
            </div>
          </Card>
      )}

      {!editorOpen && data && (
        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div id="pengaturan-siswa" className="min-w-0 space-y-4 scroll-mt-6">
            <div className="flex items-center gap-2 px-1">
              <Users className="h-4 w-4 text-brand-700" aria-hidden />
              <h2 className="font-heading text-base font-bold text-slate-900">Pengaturan siswa &amp; kartu</h2>
            </div>
            {studentPickerSlot}
            {projectSlot}
            {studentListSlot}
          </div>
          <div id="pengaturan-kelompok" className="min-w-0 scroll-mt-6">
            <div className="mb-2 flex items-center gap-2 px-1">
              <Users className="h-4 w-4 text-brand-700" aria-hidden />
              <h2 className="font-heading text-base font-bold text-slate-900">Pengaturan kelompok siswa</h2>
            </div>
            {groupSlot}
          </div>
        </div>
      )}

      <Modal open={importOpen} title="Impor data siswa" onClose={() => setImportOpen(false)}>
        <div className="space-y-3">
          <ErrorBanner message={importError ?? importMemo.error} />
          {importResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {importResult}
            </div>
          )}
          <p className="text-sm text-slate-500">
            Impor CSV/TSV dari perangkat atau tempel teksnya. NISN wajib, NIS opsional; baris dengan NISN/NIS yang
            sudah ada dapat diperbarui.
          </p>
          <input
            ref={importFileRef}
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,.xls,text/csv,text/tab-separated-values,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="hidden"
            onChange={(event) => void handleImportFile(event)}
            aria-label="Pilih berkas impor siswa"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => importFileRef.current?.click()}>
              <FileSpreadsheet className="h-4 w-4" aria-hidden /> Pilih berkas
            </Button>
            <Button variant="ghost" onClick={downloadImportSample}>
              <Download className="h-4 w-4" aria-hidden /> Contoh CSV
            </Button>
            {importFileName && <span className="self-center text-xs font-semibold text-slate-500">{importFileName}</span>}
          </div>
          <Field label="Atau tempel isi berkas (CSV/TSV)">
            <textarea
              value={importText}
              onChange={(event) => {
                setImportText(event.target.value);
                setImportFileName(null);
              }}
              rows={6}
              placeholder={'nisn,nis,nama,kelas\n1234567890,1001,Nama Siswa,7A'}
              className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 font-mono text-xs text-slate-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-600/15"
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={updateExisting}
              onChange={(event) => setUpdateExisting(event.target.checked)}
              className="h-4 w-4 accent-brand-700"
            />
            Perbarui siswa yang sudah ada bila NISN/NIS cocok
          </label>
          {importMemo.preview && (
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {(
                [
                  ['Baru', importMemo.preview.insertCount, 'bg-emerald-50 text-emerald-800'],
                  ['Diperbarui', importMemo.preview.updateCount, 'bg-brand-50 text-brand-800'],
                  ['Dilewati', importMemo.preview.skipCount, 'bg-slate-100 text-slate-600']
                ] as Array<[string, number, string]>
              ).map(([label, count, tone]) => (
                <div key={label} className={`rounded-xl px-2 py-2 ring-1 ring-black/5 ${tone}`}>
                  <span className="block text-lg font-bold">{count}</span>
                  {label}
                </div>
              ))}
            </div>
          )}
          {importMemo.preview?.message && <p className="text-xs text-slate-500">{importMemo.preview.message}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setImportOpen(false)}>
              Tutup
            </Button>
            <Button
              loading={importBusy}
              disabled={!importMemo.preview || importMemo.preview.insertCount + importMemo.preview.updateCount === 0}
              onClick={() => void saveImport()}
            >
              <Upload className="h-4 w-4" aria-hidden /> Impor sekarang
            </Button>
          </div>
        </div>
      </Modal>

      {toasts.length > 0 && (
        <div
          className="pointer-events-none fixed top-16 right-3 z-[70] flex w-[min(92vw,22rem)] flex-col gap-2"
          aria-live="polite"
          aria-atomic="false"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto rounded-xl px-3.5 py-2.5 text-sm font-medium shadow-lg ring-1 ${
                toast.tone === 'error'
                  ? 'bg-rose-50 text-rose-800 ring-rose-200'
                  : toast.tone === 'info'
                    ? 'bg-brand-50 text-brand-800 ring-brand-200'
                    : 'bg-emerald-50 text-emerald-800 ring-emerald-200'
              }`}
            >
              {toast.message}
            </div>
          ))}
        </div>
      )}

      <Modal open={!!confirmState} title={confirmState?.title ?? 'Konfirmasi'} onClose={() => setConfirmState(null)}>
        {confirmState && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600">{confirmState.body}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmState(null)}>
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  confirmState.onConfirm();
                  setConfirmState(null);
                }}
              >
                <AlertTriangle className="h-4 w-4" aria-hidden /> {confirmState.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={previewStudent !== null} title="Detail QR siswa" onClose={() => setPreviewStudentId(null)}>
        {previewStudent &&
          (() => {
            const active = activeCodeFor(previewStudent.id);
            const history = codesByStudent.get(previewStudent.id) ?? [];
            const classLabel = data?.classes.find((item) => item.id === previewStudent.class_id)?.name ?? '-';
            const photo = studentPhotoUrl(previewStudent.photo_path);
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  {photo ? (
                    <img src={photo} alt="" className="h-16 w-13 shrink-0 rounded-xl object-cover ring-1 ring-slate-200" />
                  ) : (
                    <span aria-hidden className="flex h-16 w-13 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-heading text-lg font-bold text-brand-700 ring-1 ring-brand-100">
                      {previewStudent.full_name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('')}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-heading text-base font-bold text-slate-800">{previewStudent.full_name}</p>
                    <p className="text-sm text-slate-500">
                      {previewStudent.nisn ?? previewStudent.nis ?? '-'} · {classLabel}
                    </p>
                  </div>
                </div>

                {active ? (
                  <div className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                    <QRCodeCanvas value={active.payload} size={180} level="M" bgColor="#ffffff" fgColor="#0a1533" />
                    <p className="font-mono text-[11px] text-slate-500">
                      Token: {active.payload.slice(0, 8)}…{active.payload.slice(-4)}
                    </p>
                    <p className="text-xs text-slate-500">Terbit {formatDateTimeJakarta(active.issued_at)}</p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-800 ring-1 ring-amber-200">
                    Siswa ini belum punya QR aktif. Token QR dibuat oleh server saat diterbitkan — bukan data pribadi
                    yang bisa ditebak.
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {active && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          void downloadQrPng(
                            active.payload,
                            `QR-${(previewStudent.nisn ?? previewStudent.nis ?? previewStudent.full_name).replace(/[^\w.-]+/g, '_')}.png`
                          )
                        }
                      >
                        <Download className="h-4 w-4" aria-hidden /> Unduh PNG
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          openQrPrint([previewStudent.id]);
                          setPreviewStudentId(null);
                        }}
                      >
                        <Printer className="h-4 w-4" aria-hidden /> Cetak QR
                      </Button>
                    </>
                  )}
                  <Button
                    variant="primary"
                    loading={busyId === previewStudent.id}
                    onClick={() => {
                      askRegenerate([previewStudent.id]);
                      setPreviewStudentId(null);
                    }}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden /> {active ? 'Regenerate' : 'Terbitkan'}
                  </Button>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-bold text-slate-700">Riwayat token siswa ini</p>
                  {history.length === 0 ? (
                    <p className="text-xs text-slate-500">Belum ada token.</p>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {history.map((code) => (
                        <li key={code.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5">
                          <span className="font-mono text-[10px] text-slate-500">{code.payload.slice(0, 8)}…</span>
                          <span className={code.is_active ? 'font-bold text-emerald-700' : 'text-slate-500'}>
                            {code.is_active ? 'Aktif' : 'Dicabut'}
                          </span>
                          <span className="ml-auto text-slate-400">{formatDateTimeJakarta(code.issued_at)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })()}
      </Modal>

      <Modal open={historyOpen} title="Riwayat QR Code" onClose={() => setHistoryOpen(false)}>
        {revokedCodes.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada QR yang dicabut.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {revokedCodes.slice(0, 100).map((code) => {
              const student = data?.students.find((item) => item.id === code.student_id);
              return (
                <li key={code.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-700">
                    {student?.full_name ?? code.student_id}
                  </span>
                  <span className="text-xs text-slate-500">Terbit {formatDateTimeJakarta(code.issued_at)}</span>
                  <span className="text-xs font-semibold text-rose-700">
                    Dicabut {code.revoked_at ? formatDateTimeJakarta(code.revoked_at) : '-'}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Token lama otomatis dicabut server saat QR diterbitkan ulang, sehingga kartu lama tidak bisa dipakai lagi.
        </p>
      </Modal>

      <Modal open={qrPrintIds.length > 0} title="Cetak QR Code" onClose={() => setQrPrintIds([])}>
        <div className="space-y-3">
          <p className="text-sm text-slate-500">{qrPrintItems.length} QR aktif akan dicetak pada lembar A4.</p>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Jumlah kolom">
              <TextInput
                type="number"
                min={1}
                max={8}
                value={qrPrintCols}
                onChange={(event) => setQrPrintCols(Math.max(1, Math.min(8, Number(event.target.value) || 4)))}
              />
            </Field>
            <Field label="Ukuran QR (mm)">
              <TextInput
                type="number"
                min={15}
                max={60}
                step={1}
                value={qrPrintSize}
                onChange={(event) => setQrPrintSize(Math.max(15, Math.min(60, Number(event.target.value) || 30)))}
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2 rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
            {qrPrintItems.slice(0, 6).map((item) => (
              <span key={item.payload} className="flex flex-col items-center gap-1 rounded-lg bg-white p-1.5 ring-1 ring-slate-200">
                <QRCodeCanvas value={item.payload} size={56} level="M" bgColor="#ffffff" fgColor="#0a1533" />
                <span className="max-w-[70px] truncate text-[9px] font-semibold text-slate-600">{item.name}</span>
              </span>
            ))}
            {qrPrintItems.length > 6 && (
              <span className="self-center text-xs text-slate-500">+{qrPrintItems.length - 6} lagi</span>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setQrPrintIds([])}>
              Batal
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden /> Cetak QR
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Setelah dialog cetak tertutup, tutup jendela ini agar cetak kartu identitas kembali tersedia.
          </p>
        </div>
      </Modal>

      {wizardOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center bg-brand-950/60 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Produksi massal kartu"
          onClick={() => setWizardOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 text-slate-800 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <p className="font-heading text-base font-bold text-slate-900">Produksi Massal Kartu</p>
                <p className="text-xs text-slate-500">Langkah {wizardStep} dari 3 — template, siswa, lalu pratinjau cetak.</p>
              </div>
              <Button variant="ghost" onClick={() => setWizardOpen(false)}>
                Tutup
              </Button>
            </div>
            {wizardStep === 1 && (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  Template saat ini dipakai, atau pilih preset untuk diterapkan sekarang:
                </p>
                <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setWizardPresetId('current')}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ring-1 transition ${
                      wizardPresetId === 'current'
                        ? 'bg-brand-600 text-white ring-brand-600'
                        : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'
                    }`}
                  >
                    Template saat ini ({card.widthMm} × {card.heightMm} mm)
                  </button>
                  {CARD_TEMPLATE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        update(preset.patch);
                        setWizardPresetId(preset.id);
                      }}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ring-1 transition ${
                        wizardPresetId === preset.id
                          ? 'bg-brand-600 text-white ring-brand-600'
                          : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'
                      }`}
                    >
                      <span
                        className="h-8 w-12 shrink-0 rounded-md ring-1 ring-slate-300"
                        style={{ background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})` }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{preset.label}</span>
                        <span className="block truncate text-[11px] font-normal opacity-75">{presetSizeLabel(preset)}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">Preset diterapkan langsung — bisa diubah lagi di editor visual.</span>
                  <Button onClick={() => setWizardStep(2)}>Lanjut: Pilih Siswa</Button>
                </div>
              </div>
            )}
            {wizardStep === 2 && (
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-[1fr_180px]">
                  <TextInput value={wizardSearch} onChange={(event) => setWizardSearch(event.target.value)} placeholder="Cari nama atau NIS…" aria-label="Cari siswa" />
                  <SelectInput value={wizardClass} onChange={(event) => setWizardClass(event.target.value)} aria-label="Filter kelas">
                    <option value="all">Semua kelas</option>
                    {(data?.classes ?? []).map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </SelectInput>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {wizardSelected.size} dari {wizardEligible.length} siswa berkode aktif terpilih
                  </span>
                  <span className="flex gap-1.5">
                    <button type="button" onClick={() => setWizardSelected(new Set(wizardVisible.map((s) => s.id)))} className="rounded-lg bg-white px-2 py-1 font-semibold text-brand-800 ring-1 ring-brand-200">
                      Pilih semua tampil
                    </button>
                    <button type="button" onClick={() => setWizardSelected(new Set())} className="rounded-lg bg-white px-2 py-1 font-semibold text-brand-800 ring-1 ring-brand-200">
                      Kosongkan
                    </button>
                  </span>
                </div>
                <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {wizardVisible.length === 0 ? (
                    <p className="px-2 py-3 text-sm text-slate-500">Tidak ada siswa yang cocok.</p>
                  ) : (
                    wizardVisible.map((student) => (
                      <label key={student.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-50">
                        <input
                          type="checkbox"
                          checked={wizardSelected.has(student.id)}
                          onChange={(event) =>
                            setWizardSelected((prev) => {
                              const next = new Set(prev);
                              if (event.target.checked) next.add(student.id);
                              else next.delete(student.id);
                              return next;
                            })
                          }
                          className="h-4 w-4 shrink-0 accent-brand-700"
                        />
                        <span className="min-w-0 flex-1 truncate font-medium">{student.full_name}</span>
                        <span className="text-[11px] text-slate-400">{student.nis ?? ''}</span>
                      </label>
                    ))
                  )}
                </div>
                <div className="flex justify-between gap-2">
                  <Button variant="secondary" onClick={() => setWizardStep(1)}>
                    Kembali
                  </Button>
                  <Button onClick={() => setWizardStep(3)} disabled={wizardSelected.size === 0}>
                    Lanjut: Ringkasan
                  </Button>
                </div>
              </div>
            )}
            {wizardStep === 3 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-brand-50 px-3.5 py-3 text-sm text-brand-900 ring-1 ring-brand-100">
                  <p>
                    <strong>{wizardSelected.size}</strong> siswa terpilih dari {wizardEligible.length} siswa berkode aktif.
                  </p>
                  <p className="mt-1">
                    Tata letak saat ini: <strong>{effectiveGrid(template).count} kartu per halaman</strong> (
                    {effectiveGrid(template).columns} × {effectiveGrid(template).rows}) — perkiraan{' '}
                    {Math.max(1, Math.ceil(wizardSelected.size / Math.max(1, effectiveGrid(template).count)))} halaman.
                    Grid detail (otomatis/manual) diatur di dialog pratinjau berikutnya.
                  </p>
                </div>
                <div className="flex justify-between gap-2">
                  <Button variant="secondary" onClick={() => setWizardStep(2)}>
                    Kembali
                  </Button>
                  <Button onClick={finishWizard} disabled={wizardSelected.size === 0}>
                    Terapkan &amp; Buka Pratinjau Cetak
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {printDialogOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-950/60 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau dan tata letak cetak"
          onClick={() => setPrintDialogOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 text-slate-800 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <p className="font-heading text-base font-bold text-slate-900">Cetak Kartu — Pratinjau & Tata Letak</p>
                <p className="text-xs text-slate-500">
                  Pilih tata letak dulu, periksa pratinjaunya, baru cetak atau unduh PDF.
                </p>
              </div>
              <Button variant="ghost" onClick={() => setPrintDialogOpen(false)}>
                Tutup
              </Button>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Mode tata letak cetak">
              <button
                type="button"
                role="tab"
                aria-selected={printLayoutMode === 'auto'}
                onClick={() => setPrintLayoutMode('auto')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  printLayoutMode === 'auto'
                    ? 'bg-brand-600 text-white shadow'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
                }`}
              >
                Otomatis (maksimal penuh)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={printLayoutMode === 'manual'}
                onClick={() => setPrintLayoutMode('manual')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  printLayoutMode === 'manual'
                    ? 'bg-brand-600 text-white shadow'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
                }`}
              >
                Manual (pilih grid)
              </button>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Sisi yang dicetak">
              {(
                [
                  ['front', 'Depan'],
                  ['back', 'Belakang'],
                  ['both', 'Bolak-balik']
                ] as const
              ).map(([side, label]) => (
                <button
                  key={side}
                  type="button"
                  role="tab"
                  aria-selected={printSideState === side}
                  onClick={() => setPrintSideState(side)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    printSideState === side
                      ? 'bg-brand-600 text-white shadow'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {printLayoutMode === 'manual' && (
              <div className="mb-3 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      [1, 1],
                      [2, 1],
                      [1, 2],
                      [2, 2],
                      [3, 2],
                      [2, 3],
                      [2, 4],
                      [4, 2],
                      [3, 3],
                      [2, 6],
                      [6, 2],
                      [3, 4],
                      [4, 3],
                      [4, 4],
                      [2, 8],
                      [4, 6],
                      [6, 4]
                    ] as Array<[number, number]>
                  ).map(([cols, rows]) => (
                    <button
                      key={`${cols}x${rows}`}
                      type="button"
                      aria-pressed={printCols === cols && printRows === rows}
                      onClick={() => {
                        setPrintCols(cols);
                        setPrintRows(rows);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${
                        printCols === cols && printRows === rows
                          ? 'bg-brand-600 text-white ring-brand-600'
                          : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'
                      }`}
                    >
                      {cols} × {rows}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-600">Kolom</span>
                    <button type="button" aria-label="Kurangi kolom" onClick={() => setPrintCols((v) => Math.max(1, v - 1))} className="rounded-lg bg-white px-2 py-1 text-sm font-bold ring-1 ring-slate-300">
                      −
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{printCols}</span>
                    <button type="button" aria-label="Tambah kolom" onClick={() => setPrintCols((v) => Math.min(8, v + 1))} className="rounded-lg bg-white px-2 py-1 text-sm font-bold ring-1 ring-slate-300">
                      +
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-600">Baris</span>
                    <button type="button" aria-label="Kurangi baris" onClick={() => setPrintRows((v) => Math.max(1, v - 1))} className="rounded-lg bg-white px-2 py-1 text-sm font-bold ring-1 ring-slate-300">
                      −
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{printRows}</span>
                    <button type="button" aria-label="Tambah baris" onClick={() => setPrintRows((v) => Math.min(12, v + 1))} className="rounded-lg bg-white px-2 py-1 text-sm font-bold ring-1 ring-slate-300">
                      +
                    </button>
                  </div>
                </div>
              </div>
            )}
            <div className="mb-3 grid gap-2 sm:grid-cols-2">
              <Field label="Ukuran kertas">
                <SelectInput
                  value={printPaperFormat}
                  onChange={(event) => setPrintPaperFormat(event.target.value as CardTemplate['pageFormat'])}
                >
                  {Object.entries(PAGE_FORMATS).map(([key, format]) => (
                    <option key={key} value={key}>
                      {format.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Jenis kertas" hint="Informasi produksi; pilih sesuai stok cetak fisik.">
                <SelectInput
                  value={printPaperType}
                  onChange={(event) => setPrintPaperType(event.target.value as NonNullable<CardTemplate['paperType']>)}
                >
                  {Object.entries(PAPER_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Margin atas (mm)" hint="Atas; 0 = penuh sampai tepi kertas.">
                <TextInput
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={String(printMarginsState.top)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, top: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Margin kanan (mm)">
                <TextInput
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={String(printMarginsState.right)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, right: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Margin bawah (mm)">
                <TextInput
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={String(printMarginsState.bottom)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, bottom: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Margin kiri (mm)">
                <TextInput
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={String(printMarginsState.left)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, left: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Header halaman (mm)" hint="Ruang kosong di atas kartu.">
                <TextInput
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={String(printMarginsState.header)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, header: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Footer halaman (mm)" hint="Ruang kosong di bawah kartu.">
                <TextInput
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={String(printMarginsState.footer)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, footer: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Sudut halaman (mm)" hint="Lengkung sudut area cetak.">
                <TextInput
                  type="number"
                  min={0}
                  max={40}
                  step={0.5}
                  value={String(printMarginsState.corner)}
                  onChange={(event) => setPrintMarginsState((prev) => ({ ...prev, corner: Number(event.target.value) || 0 }))}
                />
              </Field>
              <Field label="Jarak antar kartu (mm)" hint="0 = kartu rapat tanpa sela.">
                <TextInput
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={String(printGap)}
                  onChange={(event) => setPrintGap(Number(event.target.value) || 0)}
                />
              </Field>
              <Field label="Skala cetak (%)" hint="100% = ukuran asli. Mode Otomatis menyesuaikan jumlah kartu per halaman.">
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={printScaleState}
                    aria-label="Skala cetak"
                    onChange={(event) => setPrintScaleState(Number(event.target.value))}
                    className="min-w-0 flex-1 accent-brand-600"
                  />
                  <TextInput
                    type="number"
                    min={50}
                    max={200}
                    step={5}
                    value={String(printScaleState)}
                    onChange={(event) => setPrintScaleState(Number(event.target.value) || 100)}
                    className="max-w-24"
                  />
                </div>
              </Field>
              <Field label="Skala font (%)" hint="Khusus cetak & PDF; 100% = mengikuti desain. Pratinjau di bawah langsung berubah.">
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={50}
                    max={150}
                    step={5}
                    value={printFontScaleState}
                    aria-label="Skala font cetak"
                    onChange={(event) => setPrintFontScaleState(Number(event.target.value))}
                    className="min-w-2 flex-1 accent-brand-600"
                  />
                  <TextInput
                    type="number"
                    min={50}
                    max={150}
                    step={5}
                    value={String(printFontScaleState)}
                    onChange={(event) => setPrintFontScaleState(Number(event.target.value) || 100)}
                    className="max-w-24"
                  />
                </div>
              </Field>
              <Field label="Warna font cetak" hint="Timpa semua warna teks hanya untuk cetak & PDF; editor tidak berubah.">
                <SelectInput
                  value={printFontColorState}
                  onChange={(event) => setPrintFontColorState(event.target.value as 'design' | 'white' | 'black')}
                >
                  <option value="design">Sesuai desain</option>
                  <option value="white">Semua putih</option>
                  <option value="black">Semua hitam</option>
                </SelectInput>
              </Field>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => { setPrintMarginsState({ top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0, corner: 0 }); setPrintGap(0); }}>
                Maksimalkan halaman (margin &amp; jarak 0)
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setPrintPaperFormat('A4');
                  setPrintPaperType('hvs');
                  setPrintMarginsState({ top: 10, right: 10, bottom: 10, left: 10, header: 0, footer: 0, corner: 0 });
                  setPrintGap(5);
                  setPrintLayoutMode('auto');
                  setPrintSideState('front');
                  setPrintScaleState(100);
                  setPrintFontScaleState(100);
                  setPrintFontColorState('design');
                  setPrintCols(2);
                  setPrintRows(4);
                }}
              >
                Reset seperti sedia kala
              </Button>
            </div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">
              Pratinjau halaman {dialogPageIndex + 1} dari {dialogPageCount} — {dialogGrid.count} kartu per halaman (
              {dialogGrid.columns} × {dialogGrid.rows})
            </p>
            <div
              ref={dialogPreviewRef}
              className="relative mx-auto w-full overflow-hidden rounded-lg bg-white ring-1 ring-slate-300"
              style={{
                aspectRatio: `${dialogPageDims.widthMm} / ${dialogPageDims.heightMm}`,
                containerType: 'inline-size',
                width: `min(100%, calc((100vh - 340px) * ${(dialogPageDims.widthMm / dialogPageDims.heightMm).toFixed(4)}))`,
                borderRadius: printMarginsState.corner > 0 ? `${(printMarginsState.corner / dialogPageDims.widthMm) * 100}cqw` : undefined
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${dialogGrid.columns}, ${(printPreview.cardDims.widthMm * dialogUserScale * dialogScale / dialogPageDims.widthMm) * 100}cqw)`,
                  gridTemplateRows: `repeat(${dialogGrid.rows}, ${(printPreview.cardDims.heightMm * dialogUserScale * dialogScale / dialogPageDims.widthMm) * 100}cqw)`,
                  gap: `${(printGap * dialogScale / dialogPageDims.widthMm) * 100}cqw`,
                  justifyContent: 'center',
                  alignContent: 'start',
                  paddingTop: `${((printMarginsState.top + printMarginsState.header) / dialogPageDims.widthMm) * 100}cqw`,
                  paddingRight: `${(printMarginsState.right / dialogPageDims.widthMm) * 100}cqw`,
                  paddingBottom: `${((printMarginsState.bottom + printMarginsState.footer) / dialogPageDims.widthMm) * 100}cqw`,
                  paddingLeft: `${(printMarginsState.left / dialogPageDims.widthMm) * 100}cqw`
                }}
              >
                {dialogPageItems.map((item) => (
                  <div
                    key={item.qr.id}
                    className="relative overflow-hidden"
                    style={{
                      height: `${(printPreview.cardDims.heightMm * dialogUserScale * dialogScale / dialogPageDims.widthMm) * 100}cqw`,
                      outline: template.cutMarks ? '1px dashed #94a3b8' : undefined
                    }}
                  >
                    <div
                      style={{
                        width: `${(printPreview.cardDims.widthMm / dialogPageDims.widthMm) * 100}cqw`,
                        height: `${(printPreview.cardDims.heightMm / dialogPageDims.widthMm) * 100}cqw`,
                        transform: `scale(${dialogUserScale * dialogScale * dialogPixelScale})`,
                        transformOrigin: 'top left'
                      }}
                    >
                      {printSideState === 'back' ? (
                        <StudentCardBack {...item} template={dialogPrintTemplate} schoolName={schoolName} logoUrl={logoUrl} />
                      ) : (
                        <StudentCard {...item} template={dialogPrintTemplate} schoolName={schoolName} logoUrl={logoUrl} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <button
                type="button"
                onClick={() => setPrintPageIndex((current) => Math.max(0, Math.min(current, dialogPageCount - 1) - 1))}
                disabled={dialogPageIndex === 0}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold transition hover:border-brand-300 disabled:opacity-40"
              >
                &#8249; Halaman sebelumnya
              </button>
              <span className="font-medium">
                Halaman {dialogPageIndex + 1} / {dialogPageCount} · {dialogGrid.count} kartu
              </span>
              <button
                type="button"
                onClick={() =>
                  setPrintPageIndex((current) => Math.min(dialogPageCount - 1, Math.min(current, dialogPageCount - 1) + 1))
                }
                disabled={dialogPageIndex >= dialogPageCount - 1}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold transition hover:border-brand-300 disabled:opacity-40"
              >
                Halaman berikutnya &#8250;
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Kartu tercetak pada ukuran {(printPreview.cardDims.widthMm * dialogUserScale * dialogScale).toFixed(1)} ×{' '}
              {(printPreview.cardDims.heightMm * dialogUserScale * dialogScale).toFixed(1)} mm
              {printScaleState !== 100 ? ` (skala cetak ${printScaleState}%)` : ''}
              {printFontScaleState !== 100 ? ` · skala font ${printFontScaleState}%` : ''}
              {printFontColorState !== 'design' ? ` · warna font ${printFontColorState === 'white' ? 'putih' : 'hitam'}` : ''}
              {dialogScale < 1 ? ` (disesuaikan ${Math.round(dialogScale * 100)}% agar muat dalam grid terpilih)` : printScaleState === 100 ? ' (ukuran asli)' : ''}
              {printSideState === 'both' ? ' · sisi belakang menyusul tiap halaman depan' : printSideState === 'back' ? ' · hanya sisi belakang' : ' · hanya sisi depan'}.
            </p>
            {printWarnings.length > 0 && (
              <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <p className="font-semibold">Periksa sebelum mencetak:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {printWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setPrintDialogOpen(false)}>
                Batal
              </Button>
              <Button variant="secondary" onClick={() => applyPrintLayout('pdf')} loading={pdfBusy} disabled={!printItems.length}>
                Unduh PDF
              </Button>
              <Button onClick={() => applyPrintLayout('print')} disabled={!printItems.length}>
                Cetak
              </Button>
            </div>
          </div>
        </div>
      )}
      {editorOpen && sampleItem && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 grid place-items-center bg-brand-950 px-6 text-center text-sm font-semibold text-white">
              Memuat editor visual…
            </div>
          }
        >
        <CardVisualEditor
          template={template}
          update={update}
          onClose={() => setEditorOpen(false)}
          onPrintRequest={(side) => openPrintDialog(side)}
          sample={sampleItem}
          schoolName={schoolName}
          logoUrl={logoUrl}
          onPhotoUploaded={reload}
          studentGroups={(data?.groups ?? []).map((group) => ({
            id: group.id,
            name: group.name,
            description: group.description,
            members: (data?.members ?? [])
              .filter((member) => member.group_id === group.id)
              .map((member) => data?.students.find((student) => student.id === member.student_id)?.full_name ?? member.student_id)
          }))}
          activeStudentGroupId={activeGroupId}
          onApplyStudentGroup={(groupId) => {
            if (groupId) applyGroup(groupId);
            else clearGroup();
          }}
          previewGroup={
            previewGroupId
              ? (() => {
                  const g = (data?.groups ?? []).find((item) => item.id === previewGroupId);
                  return g
                    ? { id: g.id, name: g.name, description: g.description, memberCount: (data?.members ?? []).filter((m) => m.group_id === g.id).length }
                    : null;
                })()
              : null
          }
          onPreviewStudentGroup={(groupId) => setPreviewGroupId(groupId)}
          onViewStudents={() => goToMainSettings('pengaturan-siswa')}
          workspace={{
            template: templatePanelSlot,
            models: modelLibrarySlot,
            students: studentViewSlot,
            groups: groupViewSlot,
            print: printSettingsSlot
          }}
        />
        </Suspense>
      )}
      {template.customFontFace && (
        <style>{`@font-face{font-family:'KartuCustom';src:url("${template.customFontFace.dataUrl}") format("${template.customFontFace.format}");font-weight:400;font-style:normal;}`}</style>
      )}
      {qrPrintIds.length === 0 && printSheetActive && (
        <CardPrintSheet
          items={printItems}
          template={template}
          schoolName={schoolName}
          logoUrl={logoUrl}
        />
      )}
      {qrPrintIds.length > 0 && (
        <QrTokenPrintSheet
          items={qrPrintItems}
          columns={qrPrintCols}
          qrSizeMm={qrPrintSize}
          title="Kartu QR Presensi"
          schoolName={schoolName}
        />
      )}
    </>
  );
}
