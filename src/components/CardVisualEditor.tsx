import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent
} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Expand,
  Eye,
  EyeOff,
  LayoutGrid,
  Layers,
  Lock,
  LockOpen,
  Magnet,
  Maximize,
  Minus,
  Plus,
  Printer,
  Redo2,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2
} from 'lucide-react';
import { StudentCard, type CardPrintItem } from './StudentCard';
import { Button, Field, SelectInput, TextInput } from './ui';
import {
  CARD_FONTS,
  CARD_TEXT_ELEMENTS,
  FONT_GROUPS,
  calculateCodeLayout,
  cardDimensions,
  type CardFont,
  type CardTemplate,
  type CardTextElement,
  type CustomTextItem,
  type TextAlign
} from '../lib/cardTemplate';

const BASE = 3.7795; // px per mm pada 96dpi

type ObjKind = 'code' | 'photo' | 'text' | 'custom';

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
  mode: 'move' | 'resize' | 'rotate';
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

export function CardVisualEditor({ template, update, onClose, sample, schoolName, logoUrl }: CardVisualEditorProps) {
  const dims = cardDimensions(template);
  const cardW = dims.widthMm * BASE;
  const cardH = dims.heightMm * BASE;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<'properti' | 'layer' | 'tambah'>('properti');
  const [showGrid, setShowGrid] = useState(true);
  const [snapOn, setSnapOn] = useState(true);
  const [locked, setLocked] = useState<string[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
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

  const measure = useCallback(() => {
    const wrap = measureRef.current;
    if (!wrap) return;
    const base = wrap.getBoundingClientRect();
    const next: Record<string, Rect> = {};
    wrap.querySelectorAll<HTMLElement>('[data-obj]').forEach((el) => {
      const id = el.getAttribute('data-obj');
      if (!id) return;
      const r = el.getBoundingClientRect();
      next[id] = {
        x: (r.left - base.left) / zoom,
        y: (r.top - base.top) / zoom,
        w: r.width / zoom,
        h: r.height / zoom
      };
    });
    setRects(next);
  }, [zoom]);

  useLayoutEffect(() => {
    measure();
  }, [measure, template, sample, dims.widthMm, dims.heightMm]);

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
      setPan({ x: px - wx * nz, y: py - wy * nz });
    },
    [pan, zoom]
  );

  const kindOf = (id: string): ObjKind =>
    id === 'code' ? 'code' : id === 'photo' ? 'photo' : id.startsWith('custom:') ? 'custom' : 'text';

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

  const startDrag = (event: ReactPointerEvent, id: string, mode: 'move' | 'resize' | 'rotate') => {
    if (locked.includes(id)) return;
    event.stopPropagation();
    setSelected(id);
    const kind = kindOf(id);
    const elementId = id as CardTextElement;
    const style = kind === 'text' ? template.textStyles[elementId] : null;
    const customItem =
      kind === 'custom' ? (template.customTexts ?? []).find((item) => item.id === id.slice('custom:'.length)) : undefined;
    const rect = rects[id];
    const vp = viewportRef.current;
    const vpRect = vp?.getBoundingClientRect();
    const centerScreen =
      rect && vpRect
        ? {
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
      origPhotoW: template.photoWidthMm,
      origPhotoOffsetX: template.photoOffsetXmm,
      origPhotoOffsetY: template.photoOffsetYmm,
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

  const applyDragMove = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dxPx = (event.clientX - drag.startX) / zoom;
    const dyPx = (event.clientY - drag.startY) / zoom;
    const dxMm = dxPx / BASE;
    const dyMm = dyPx / BASE;
    if (Math.abs(event.clientX - drag.startX) < 2 && Math.abs(event.clientY - drag.startY) < 2) return;
    commitDragStart(drag);
    const id = drag.id;

    if (drag.mode === 'rotate') {
      const angle = (Math.atan2(event.clientY - drag.centerScreen.y, event.clientX - drag.centerScreen.x) * 180) / Math.PI;
      let delta = normalizeAngle(angle - drag.startAngle);
      if (snapOn) delta = Math.round(delta / 5) * 5;
      const rotation = normalizeAngle(drag.origRotation + delta);
      if (drag.kind === 'custom') update(patchCustom(id.slice('custom:'.length), { rotation }));
      else if (drag.kind === 'text') update(patchTextStyle(id as CardTextElement, { rotation }));
      else if (drag.kind === 'photo') update({ photoRotation: rotation });
      return;
    }

    if (drag.mode === 'resize') {
      if (drag.kind === 'photo') {
        update({ photoWidthMm: clamp(snapMm(drag.origPhotoW + dxMm), 8, 60) });
      } else if (drag.kind === 'custom') {
        update(patchCustom(id.slice('custom:'.length), { fontSize: clamp(Math.round(drag.origFontSize + dxPx), 6, 72) }));
      } else if (drag.kind === 'code') {
        update({
          codeSizing: 'fixed',
          qrSize: clamp(Math.round(drag.origFontSize + dxPx), 16, calculateCodeLayout(template).maxSize)
        });
      } else {
        update(
          patchTextStyle(id as CardTextElement, {
            fontSize: clamp(Math.round(drag.origFontSize + dyPx), 5, 72)
          })
        );
      }
      return;
    }

    // move
    if (drag.kind === 'text') {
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
    dragRef.current = null;
  };

  const onViewportPointerDownCapture = (event: ReactPointerEvent) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      viewportRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Penangkapan gagal tidak fatal; handler tetap menerima move di area kanvas.
    }
  };

  const onViewportPointerDown = (event: ReactPointerEvent) => {
    if (pointersRef.current.size >= 2) return;
    const target = event.target as HTMLElement;
    const isBackground = target === viewportRef.current || target.dataset.canvasBg !== undefined;
    if (isBackground && !dragRef.current) {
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
      setPan({
        x: mid.x - rect.left - pinchRef.current.worldX * nz,
        y: mid.y - rect.top - pinchRef.current.worldY * nz
      });
      return;
    }
    if (dragRef.current) {
      applyDragMove(event);
      return;
    }
    if (panDragRef.current) {
      setPan({
        x: panDragRef.current.origX + (event.clientX - panDragRef.current.startX),
        y: panDragRef.current.origY + (event.clientY - panDragRef.current.startY)
      });
    }
  };

  const onViewportPointerUp = (event: ReactPointerEvent) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    endDrag();
    panDragRef.current = null;
  };

  const focusElementEditor = (id: string) => {
    setSelected(id);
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
    }))
  ];
  const selectedDef = defs.find((def) => def.id === selected) ?? null;

  const setObjectVisible = (def: ObjDef, visible: boolean) => {
    if (def.kind === 'custom') {
      commitUpdate(patchCustom(def.id.slice('custom:'.length), { visible }));
    } else {
      commitUpdate(visibilityPatch(def.id, visible));
    }
  };

  const nudgeSelected = (dxMm: number, dyMm: number) => {
    if (!selected || locked.includes(selected)) return;
    const kind = kindOf(selected);
    if (kind === 'text') {
      const id = selected as CardTextElement;
      const st = template.textStyles[id];
      commitUpdate(
        patchTextStyle(id, {
          offsetX: clamp(st.offsetX + dxMm, -80, 80),
          offsetY: clamp(st.offsetY + dyMm, -80, 80)
        })
      );
    } else if (kind === 'custom') {
      const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selected);
      if (!ct) return;
      commitUpdate(
        patchCustom(ct.id, { x: clamp(ct.x + dxMm, 0, 150), y: clamp(ct.y + dyMm, 0, 120) })
      );
    } else if (kind === 'photo') {
      commitUpdate({
        photoOffsetXmm: clamp(template.photoOffsetXmm - dxMm, 0, 80),
        photoOffsetYmm: clamp(template.photoOffsetYmm + dyMm, 0, 80)
      });
    }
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
      if ((event.key === 'Delete' || event.key === 'Backspace') && selected?.startsWith('custom:')) {
        const customId = selected.slice('custom:'.length);
        commitUpdate({ customTexts: (template.customTexts ?? []).filter((item) => item.id !== customId) });
        setSelected(null);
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

  const toolBtn =
    'rounded-lg p-2 text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35';

  const renderFontControls = (
    family: CardFont,
    customStack: string,
    onFamily: (family: CardFont) => void,
    onCustom: (stack: string) => void
  ) => (
    <>
      <Field label="Font">
        <SelectInput value={family} onChange={(event) => onFamily(event.target.value as CardFont)}>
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
            update({ textCustomFonts: { ...template.textCustomFonts, [id]: stack } } as Partial<CardTemplate>)
        )}
        <div className="grid grid-cols-2 gap-2">
          {numberRow('Ukuran font (0=auto)', st.fontSize, (v) => commitUpdate(patchTextStyle(id, { fontSize: clamp(v, 0, 72) })), 0, 72)}
          {numberRow('Rotasi (°)', st.rotation, (v) => commitUpdate(patchTextStyle(id, { rotation: normalizeAngle(v) })), -180, 180)}
          {numberRow('Geser X (mm)', st.offsetX, (v) => commitUpdate(patchTextStyle(id, { offsetX: clamp(v, -80, 80) })), -80, 80, 0.5)}
          {numberRow('Geser Y (mm)', st.offsetY, (v) => commitUpdate(patchTextStyle(id, { offsetY: clamp(v, -80, 80) })), -80, 80, 0.5)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Perataan">
            <SelectInput
              value={st.align}
              onChange={(event) => commitUpdate(patchTextStyle(id, { align: event.target.value as TextAlign }))}
            >
              <option value="left">Kiri</option>
              <option value="center">Tengah</option>
              <option value="right">Kanan</option>
            </SelectInput>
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
        <div className="flex gap-4 text-sm text-slate-700">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={st.bold}
              onChange={(event) => commitUpdate(patchTextStyle(id, { bold: event.target.checked }))}
              className="h-4 w-4 accent-brand-700"
            />{' '}
            Tebal
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={st.italic}
              onChange={(event) => commitUpdate(patchTextStyle(id, { italic: event.target.checked }))}
              className="h-4 w-4 accent-brand-700"
            />{' '}
            Miring
          </label>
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
        (stack) => update(patchCustom(ct.id, { customFont: stack }))
      )}
      <div className="grid grid-cols-2 gap-2">
        {numberRow('Ukuran (px)', ct.fontSize, (v) => commitUpdate(patchCustom(ct.id, { fontSize: clamp(Math.round(v), 6, 72) })), 6, 72)}
        {numberRow('Rotasi (°)', ct.rotation, (v) => commitUpdate(patchCustom(ct.id, { rotation: normalizeAngle(v) })), -180, 180)}
        {numberRow('X (mm)', ct.x, (v) => commitUpdate(patchCustom(ct.id, { x: clamp(v, 0, 150) })), 0, 150, 0.5)}
        {numberRow('Y (mm)', ct.y, (v) => commitUpdate(patchCustom(ct.id, { y: clamp(v, 0, 120) })), 0, 120, 0.5)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Perataan">
          <SelectInput
            value={ct.align}
            onChange={(event) => commitUpdate(patchCustom(ct.id, { align: event.target.value as TextAlign }))}
          >
            <option value="left">Kiri</option>
            <option value="center">Tengah</option>
            <option value="right">Kanan</option>
          </SelectInput>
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
      <div className="flex gap-4 text-sm text-slate-700">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={ct.bold} onChange={(e) => commitUpdate(patchCustom(ct.id, { bold: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tebal
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={ct.italic} onChange={(e) => commitUpdate(patchCustom(ct.id, { italic: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Miring
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={ct.visible} onChange={(e) => commitUpdate(patchCustom(ct.id, { visible: e.target.checked }))} className="h-4 w-4 accent-brand-700" /> Tampil
        </label>
      </div>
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
        </SelectInput>
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={template.photoBorder} onChange={(e) => commitUpdate({ photoBorder: e.target.checked })} className="h-4 w-4 accent-brand-700" /> Tampilkan bingkai foto
      </label>
      <p className="text-xs text-slate-500">Foto berasal dari Data Siswa. Seret foto di kanvas untuk memindah, seret sudut kanan bawah untuk ukuran, lingkaran atas untuk rotasi.</p>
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
      {template.codeSizing === 'fixed' &&
        numberRow('Ukuran manual (px)', template.qrSize, (v) => commitUpdate({ qrSize: clamp(Math.round(v), 16, 300) }), 16, 300)}
      <p className="text-xs text-slate-500">Seret QR/barcode di kanvas ke kiri, kanan, atas, atau bawah kartu untuk mengubah posisinya. Isi kode tidak pernah berubah.</p>
    </div>
  );

  const renderProps = () => {
    if (!selectedDef) {
      return (
        <div className="space-y-3 text-sm text-slate-600">
          <p>Ketuk objek pada kanvas atau daftar **Layer** untuk mulai mengedit.</p>
          <p className="text-xs leading-relaxed text-slate-500">
            Sentuh lalu geser untuk memindahkan, cubit untuk zoom, seret area kosong untuk menggeser kanvas. Desktop:
            scroll untuk zoom, Ctrl/Cmd+Z undo, panah untuk geser halus.
          </p>
        </div>
      );
    }
    if (selectedDef.kind === 'code') return renderCodeProps();
    if (selectedDef.kind === 'photo') return renderPhotoProps();
    if (selectedDef.kind === 'custom') {
      const ct = (template.customTexts ?? []).find((item) => `custom:${item.id}` === selectedDef.id);
      return ct ? renderCustomProps(ct) : <p className="text-sm text-slate-500">Objek tidak ditemukan.</p>;
    }
    return renderTextProps(selectedDef.id as CardTextElement);
  };

  const moveCustom = (customId: string, dir: 1 | -1) => {
    const list = [...(template.customTexts ?? [])];
    const index = list.findIndex((item) => item.id === customId);
    const target = index + dir;
    if (index < 0 || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    commitUpdate({ customTexts: list });
  };

  const duplicateCustom = (ct: CustomTextItem) => {
    const copy: CustomTextItem = {
      ...ct,
      id: `ct-${Date.now()}`,
      x: clamp(ct.x + 4, 0, 150),
      y: clamp(ct.y + 4, 0, 120)
    };
    commitUpdate({ customTexts: [...(template.customTexts ?? []), copy] });
    setSelected(`custom:${copy.id}`);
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
    setSelected(`custom:${item.id}`);
    setTab('properti');
  };

  const layersContent = (
    <div className="space-y-1.5">
      {defs.map((def) => {
        const isSelected = selected === def.id;
        const isLocked = locked.includes(def.id);
        const ct = def.kind === 'custom' ? (template.customTexts ?? []).find((item) => `custom:${item.id}` === def.id) : undefined;
        return (
          <div
            key={def.id}
            className={`flex items-center gap-1 rounded-xl px-2 py-1.5 transition ${
              isSelected ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30' : 'text-slate-700 hover:bg-brand-50'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setSelected(def.id);
                setTab('properti');
              }}
              className="min-w-0 flex-1 truncate text-left text-xs font-semibold"
              title={def.label}
            >
              {def.label}
            </button>
            {ct && (
              <>
                <button type="button" aria-label="Naikkan layer" title="Naikkan layer" onClick={() => moveCustom(ct.id, 1)} className="rounded p-1 hover:bg-white/15">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Turunkan layer" title="Turkan layer" onClick={() => moveCustom(ct.id, -1)} className="rounded p-1 hover:bg-white/15">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Duplikat teks" title="Duplikat" onClick={() => duplicateCustom(ct)} className="rounded p-1 hover:bg-white/15">
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus teks bebas"
                  title="Hapus"
                  onClick={() => {
                    commitUpdate({ customTexts: (template.customTexts ?? []).filter((item) => item.id !== ct.id) });
                    setSelected(null);
                  }}
                  className="rounded p-1 hover:bg-white/15"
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
              className="rounded p-1 hover:bg-white/15"
            >
              {isLocked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
            </button>
            {def.canToggle && (
              <button
                type="button"
                aria-label={def.visible ? 'Sembunyikan' : 'Tampilkan'}
                title={def.visible ? 'Sembunyikan' : 'Tampilkan'}
                onClick={() => setObjectVisible(def, !def.visible)}
                className="rounded p-1 hover:bg-white/15"
              >
                {def.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  const tambahContent = (
    <div className="space-y-3">
      <Button variant="primary" className="w-full" onClick={addCustomText}>
        <Type className="h-4 w-4" aria-hidden /> Tambah teks bebas
      </Button>
      <p className="text-xs leading-relaxed text-slate-500">
        Teks bebas bisa digeser, diputar, dan diatur font/warnanya langsung di kanvas. Gunakan untuk label tambahan,
        keterangan, atau catatan apa pun di atas kartu.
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

  const tabButton = (id: 'properti' | 'layer' | 'tambah', label: string, Icon: typeof Layers) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        tab === id ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
    </button>
  );

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
      <header className="flex items-center gap-1.5 border-b border-white/10 bg-slate-900 px-3 py-2 sm:gap-2 sm:px-4">
        <button type="button" onClick={onClose} aria-label="Kembali ke pengaturan" title="Kembali" className={toolBtn}>
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">Editor Kartu</p>
          <p className="truncate text-xs text-slate-400">
            {sample.student.full_name} · {dims.widthMm} × {dims.heightMm} mm
          </p>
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
        <button type="button" onClick={() => setShowGrid((v) => !v)} aria-label="Tampilkan grid" title="Grid pembantu" aria-pressed={showGrid} className={`${toolBtn} ${showGrid ? 'bg-white/15 text-sky-300' : ''}`}>
          <LayoutGrid className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => setSnapOn((v) => !v)} aria-label="Magnet snap" title="Snap 0,5 mm" aria-pressed={snapOn} className={`${toolBtn} ${snapOn ? 'bg-white/15 text-sky-300' : ''}`}>
          <Magnet className="h-5 w-5" />
        </button>
        <span className="hidden items-center gap-1 text-xs font-medium text-emerald-300 md:inline-flex" title="Template tersimpan otomatis di perangkat">
          <Check className="h-4 w-4" aria-hidden /> {savedAt ? `Tersimpan ${savedAt}` : 'Autosave'}
        </span>
        <button type="button" onClick={toggleFullscreen} aria-label="Layar penuh" title="Layar penuh" className={toolBtn}>
          <Expand className="h-5 w-5" />
        </button>
        <Button onClick={() => window.print()} className="ml-1 hidden sm:inline-flex">
          <Printer className="h-4 w-4" aria-hidden /> Cetak
        </Button>
        <button type="button" onClick={() => window.print()} aria-label="Cetak" title="Cetak kartu" className={`${toolBtn} sm:hidden`}>
          <Printer className="h-5 w-5" />
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[240px_minmax(0,1fr)_320px]">
        <section
          ref={viewportRef}
          data-canvas-bg="1"
          className={`relative order-1 min-h-[240px] flex-1 touch-none overflow-hidden select-none lg:order-2 lg:min-h-0 ${showGrid ? 'bg-blueprint' : ''}`}
          style={{ backgroundColor: '#0b1220' }}
          onPointerDownCapture={onViewportPointerDownCapture}
          onPointerDown={onViewportPointerDown}
          onPointerMove={onViewportPointerMove}
          onPointerUp={onViewportPointerUp}
          onPointerCancel={onViewportPointerUp}
          onWheel={(event) => {
            const factor = Math.exp(-event.deltaY * 0.001);
            zoomAt(event.clientX, event.clientY, zoom * factor);
          }}
        >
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
          <div
            className="absolute shadow-2xl shadow-black/60"
            style={{
              left: pan.x,
              top: pan.y,
              width: cardW,
              height: cardH,
              transform: `scale(${zoom})`,
              transformOrigin: '0 0'
            }}
          >
            <div ref={measureRef} className="relative" style={{ width: cardW, height: cardH }}>
              <StudentCard {...sample} template={template} schoolName={schoolName} logoUrl={logoUrl} />
              {defs.map((def) => {
                const rect = rects[def.id];
                if (!rect) return null;
                const isSelected = selected === def.id;
                const isLocked = locked.includes(def.id);
                return (
                  <div
                    key={def.id}
                    role="button"
                    tabIndex={-1}
                    aria-label={def.label}
                    onPointerDown={(event) => startDrag(event, def.id, 'move')}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      focusElementEditor(def.id);
                    }}
                    className="absolute touch-none"
                    style={{
                      left: rect.x,
                      top: rect.y,
                      width: Math.max(10, rect.w),
                      height: Math.max(8, rect.h),
                      outline: isSelected ? '2px solid #38bdf8' : '1px dashed rgba(56,189,248,0.35)',
                      outlineOffset: 1,
                      cursor: isLocked ? 'not-allowed' : 'move',
                      transform:
                        def.id === 'code' && dragRef.current?.id === 'code'
                          ? `translate(${codeDelta.x}px, ${codeDelta.y}px)`
                          : undefined,
                      zIndex: isSelected ? 30 : 10,
                      background: isSelected ? 'rgba(56,189,248,0.08)' : 'transparent'
                    }}
                  >
                    {isSelected && (
                      <>
                        {def.kind !== 'code' && (
                          <>
                            <button
                              type="button"
                              aria-label={`Putar ${def.label}`}
                              title="Putar (seret)"
                              onPointerDown={(event) => startDrag(event, def.id, 'rotate')}
                              className="absolute -top-8 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-white text-sky-600 shadow-md ring-1 ring-sky-300"
                            >
                              <RotateCw className="h-3.5 w-3.5" />
                            </button>
                            <span aria-hidden className="absolute -top-2 left-1/2 h-2 w-px -translate-x-1/2 bg-sky-400" />
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={`Ubah ukuran ${def.label}`}
                          title="Ubah ukuran (seret)"
                          onPointerDown={(event) => startDrag(event, def.id, 'resize')}
                          className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-sky-400 bg-white shadow"
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
            {Math.round(zoom * 100)}%
          </span>
          <span className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-slate-300 sm:block">
            Seret area kosong untuk menggeser kanvas · cubit/scroll untuk zoom
          </span>
        </section>

        <div className="order-2 flex gap-1 border-t border-slate-200 bg-white px-3 py-2 lg:hidden" role="tablist" aria-label="Panel editor">
          {tabButton('properti', 'Properti', SlidersHorizontal)}
          {tabButton('layer', 'Layer', Layers)}
          {tabButton('tambah', 'Tambah', Plus)}
        </div>

        <aside
          className={`order-3 h-[38vh] shrink-0 flex-col gap-2 overflow-y-auto border-t border-slate-200 bg-white p-3 text-slate-800 lg:order-1 lg:h-auto lg:border-r lg:border-t-0 ${
            tab === 'layer' ? 'flex' : 'hidden'
          } lg:flex`}
          aria-label="Layers"
        >
          <p className="font-heading text-sm font-bold">Layer</p>
          {layersContent}
        </aside>

        <aside
          className={`order-3 h-[38vh] shrink-0 flex-col overflow-y-auto border-t border-slate-200 bg-white lg:order-3 lg:h-auto lg:border-l lg:border-t-0 ${
            tab === 'layer' ? 'hidden' : 'flex'
          } lg:flex`}
          aria-label="Properti"
        >
          <div className="hidden gap-1 border-b border-slate-100 px-3 py-2 lg:flex">
            {tabButton('properti', 'Properti', SlidersHorizontal)}
            {tabButton('tambah', 'Tambah', Plus)}
          </div>
          <div className="p-3">
            {selectedDef && (
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">{selectedDef.label}</p>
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

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-600/20">
      {children}
    </span>
  );
}
