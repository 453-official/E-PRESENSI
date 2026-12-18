import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ChangeEvent
} from 'react';
import {
  Printer,
  ArrowLeft,
  Check,
  Expand,
  Menu as MenuIcon,
  X,
  Layers,
  LayoutGrid,
  Lock,
  LockOpen,
  Magnet,
  Maximize,
  Minus,
  Palette,
  Plus,
  Redo2,
  RotateCw,
  SlidersHorizontal,
  Undo2
} from 'lucide-react';
import { CertificateSheet, type CertificateSheetProps } from './CertificateSheet';
import { CertificateModelLibrary } from './CertificateModelLibrary';
import { Button, Field, SelectInput, TextInput } from './ui';
import {
  CERT_BLOCKS,
  CERT_BORDER_DESIGNS,
  CERT_CORNERS,
  CERT_ELEMENT_ASSETS,
  CERT_DOC_CATEGORIES,
  CERT_DOC_TYPES,
  CERT_LAYOUTS,
  CERT_PATTERNS,
  CERT_SEALS,
  CERTIFICATE_PRESETS,
  CERT_SIZES,
  certificatePresetPatch,
  certElementAsset,
  type CertBlockId,
  type CertElement,
  type CertDocCategory,
  normalizeCertificateTemplate,
  type CertificateTemplate
} from '../lib/certificateTemplate';
import { loadDisplaySettings, saveDisplaySettings, useDisplaySettings } from '../lib/displayMode';
import { APP_VERSION } from '../lib/version';

const BASE = 3.7795;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DragState {
  id: CertBlockId;
  mode: 'move' | 'resize' | 'rotate';
  startX: number;
  startY: number;
  snapshot: string;
  committed: boolean;
  origX: number;
  origY: number;
  origRotation: number;
  origScale: number;
  centerScreen: { x: number; y: number };
  startAngle: number;
}

interface CertificateVisualEditorProps {
  template: CertificateTemplate;
  update: (patch: Partial<CertificateTemplate>) => void;
  onClose: () => void;
  sample: Omit<CertificateSheetProps, 'template'>;
}

const BLOCK_TEXT_FIELD: Partial<Record<CertBlockId, 'titleText' | 'subtitleText' | 'bodyText' | 'closingText'>> = {
  title: 'titleText',
  subtitle: 'subtitleText',
  body: 'bodyText',
  closing: 'closingText'
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const normalizeAngle = (value: number) => ((value + 180) % 360 + 360) % 360 - 180;

export function CertificateVisualEditor({ template, update, onClose, sample }: CertificateVisualEditorProps) {
  const certSize = CERT_SIZES[template.sizeId] ?? CERT_SIZES['a4-landscape'];
  const widthMm = certSize.widthMm;
  const heightMm = certSize.heightMm;
  const cardW = widthMm * BASE;
  const cardH = heightMm * BASE;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<CertBlockId | null>(null);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [tab, setTab] = useState<'properti' | 'blok'>('properti');
  const [showGrid, setShowGrid] = useState(true);
  const [snapOn, setSnapOn] = useState(true);
  const [narrowView, setNarrowView] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  );
  const [panelAutoHidden, setPanelAutoHidden] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  );
  const panelLastActivityRef = useRef(Date.now());
  const [displaySettings, updateDisplay] = useDisplaySettings();
  const [certMenuOpen, setCertMenuOpen] = useState(false);
  const [certHelpOpen, setCertHelpOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [modelPick, setModelPick] = useState('');
  const [designTab, setDesignTab] = useState<'model' | 'jenis' | 'bordir' | 'layout'>('model');
  const [docTypeCategory, setDocTypeCategory] = useState<CertDocCategory>('penghargaan');
  const certImportRef = useRef<HTMLInputElement>(null);

  // Panel bawah (mobile) otomatis bersembunyi setelah 3 detik tanpa interaksi
  // agar kanvas tampil penuh; interaksi apa pun memunculkannya kembali.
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
  const [locked, setLocked] = useState<CertBlockId[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [inlineEdit, setInlineEdit] = useState<null | { id: CertBlockId; anchor: string }>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<null | { dist: number; zoom: number; worldX: number; worldY: number }>(null);
  const panDragRef = useRef<null | { startX: number; startY: number; origX: number; origY: number }>(null);
  const dragRef = useRef<DragState | null>(null);
  const elementDragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    snapshot: string;
    committed: boolean;
  } | null>(null);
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
    (patch: Partial<CertificateTemplate>) => {
      pushPast(JSON.stringify(template));
      update(patch);
    },
    [pushPast, template, update]
  );

  const patchBlock = useCallback(
    (id: CertBlockId, patch: Partial<CertificateTemplate['blockTransforms'][CertBlockId]>) => ({
      blockTransforms: {
        ...template.blockTransforms,
        [id]: { ...template.blockTransforms[id], ...patch }
      }
    }),
    [template.blockTransforms]
  );

  const patchElement = useCallback(
    (id: string, patch: Partial<CertElement>) => ({
      elements: template.elements.map((item) => (item.id === id ? { ...item, ...patch } : item))
    }),
    [template.elements]
  );

  const addElement = (assetId: string) => {
    const id = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const next: CertElement = {
      id,
      assetId,
      x: 0,
      y: 0,
      sizeMm: 24,
      rotation: 0,
      color: '',
      opacity: 1,
      locked: false
    };
    commitUpdate({ elements: [...template.elements, next] });
    setSelectedElement(id);
    setSelected(null);
    setTab('properti');
  };

  const removeElement = (id: string) => {
    if (selectedElement === id) setSelectedElement(null);
    commitUpdate({ elements: template.elements.filter((item) => item.id !== id) });
  };

  const moveElement = (id: string, direction: 1 | -1) => {
    const list = [...template.elements];
    const index = list.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    commitUpdate({ elements: list });
  };

  const moveElementTo = (id: string, to: 'front' | 'back') => {
    const list = [...template.elements];
    const index = list.findIndex((item) => item.id === id);
    if (index < 0) return;
    const [element] = list.splice(index, 1);
    if (to === 'front') list.push(element);
    else list.unshift(element);
    commitUpdate({ elements: list });
  };

  const duplicateElement = (id: string) => {
    const source = template.elements.find((item) => item.id === id);
    if (!source) return;
    const copy: CertElement = {
      ...source,
      id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      x: source.x + 6,
      y: source.y + 6
    };
    commitUpdate({ elements: [...template.elements, copy] });
    setSelectedElement(copy.id);
  };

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
    update(JSON.parse(prev) as CertificateTemplate);
  }, [past, template, update]);

  const redo = useCallback(() => {
    const next = future[future.length - 1];
    if (!next) return;
    setPast((prev) => [...prev, JSON.stringify(template)]);
    setFuture(future.slice(0, -1));
    update(JSON.parse(next) as CertificateTemplate);
  }, [future, template, update]);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, [template]);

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
      if (inField || !selected || locked.includes(selected)) return;
      const step = event.altKey ? 0.1 : 1;
      const current = template.blockTransforms[selected];
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        commitUpdate(patchBlock(selected, { x: clamp(current.x - step, -120, 120) }));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        commitUpdate(patchBlock(selected, { x: clamp(current.x + step, -120, 120) }));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        commitUpdate(patchBlock(selected, { y: clamp(current.y - step, -120, 120) }));
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        commitUpdate(patchBlock(selected, { y: clamp(current.y + step, -120, 120) }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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
  }, [measure, template, sample]);

  const fitView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const aw = Math.max(80, vp.clientWidth - 32);
    const ah = Math.max(80, vp.clientHeight - 32);
    const z = clamp(Math.min(aw / cardW, ah / cardH), 0.15, 3);
    setZoom(z);
    setPan({ x: (vp.clientWidth - cardW * z) / 2, y: (vp.clientHeight - cardH * z) / 2 });
  }, [cardW, cardH]);

  useLayoutEffect(() => {
    fitView();
  }, [fitView]);

  /** Jaga piagam tetap terlihat: minimal 48 px bagian dokumen selalu di dalam viewport. */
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

  // Rotasi HP / perubahan ukuran layar: perkecil bila piagam jadi terpotong.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const observer = new ResizeObserver(() => {
      const needed = Math.min((vp.clientWidth - 32) / cardW, (vp.clientHeight - 32) / cardH);
      if (needed > 0 && needed < zoom) fitView();
    });
    observer.observe(vp);
    return () => observer.disconnect();
  }, [fitView, zoom, cardW, cardH]);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, nextZoomRaw: number) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const nz = clamp(nextZoomRaw, 0.15, 4);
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

  const startDrag = (event: ReactPointerEvent, id: CertBlockId, mode: 'move' | 'resize' | 'rotate') => {
    if (locked.includes(id)) return;
    event.stopPropagation();
    setSelected(id);
    setSelectedElement(null);
    const block = template.blockTransforms[id];
    const rect = rects[id];
    const vpRect = viewportRef.current?.getBoundingClientRect();
    const centerScreen =
      rect && vpRect
        ? {
            x: vpRect.left + pan.x + (rect.x + rect.w / 2) * zoom,
            y: vpRect.top + pan.y + (rect.y + rect.h / 2) * zoom
          }
        : { x: event.clientX, y: event.clientY };
    dragRef.current = {
      id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      snapshot: JSON.stringify(template),
      committed: false,
      origX: block.x,
      origY: block.y,
      origRotation: block.rotation,
      origScale: block.scale,
      centerScreen,
      startAngle: (Math.atan2(event.clientY - centerScreen.y, event.clientX - centerScreen.x) * 180) / Math.PI
    };
  };

  const applyDragMove = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const overdue = Math.abs(event.clientX - drag.startX) > 2 || Math.abs(event.clientY - drag.startY) > 2;
    if (!overdue) return;
    if (!drag.committed) {
      drag.committed = true;
      pushPast(drag.snapshot);
    }
    const dxMm = (event.clientX - drag.startX) / zoom / BASE;
    const dyMm = (event.clientY - drag.startY) / zoom / BASE;
    if (drag.mode === 'rotate') {
      const angle = (Math.atan2(event.clientY - drag.centerScreen.y, event.clientX - drag.centerScreen.x) * 180) / Math.PI;
      let delta = normalizeAngle(angle - drag.startAngle);
      if (snapOn) delta = Math.round(delta / 5) * 5;
      update(patchBlock(drag.id, { rotation: normalizeAngle(drag.origRotation + delta) }));
      return;
    }
    if (drag.mode === 'resize') {
      const dyPx = (event.clientY - drag.startY) / zoom;
      update(patchBlock(drag.id, { scale: clamp(Math.round((drag.origScale + dyPx / 300) * 100) / 100, 0.5, 2) }));
      return;
    }
    update(
      patchBlock(drag.id, {
        x: clamp(snapMm(drag.origX + dxMm), -120, 120),
        y: clamp(snapMm(drag.origY + dyMm), -120, 120)
      })
    );
  };

  const startElementDrag = (event: ReactPointerEvent, id: string) => {
    const element = template.elements.find((item) => item.id === id);
    if (!element || element.locked) return;
    event.stopPropagation();
    setSelectedElement(id);
    setSelected(null);
    setTab('properti');
    elementDragRef.current = {
      id,
      startX: event.clientX,
      startY: event.clientY,
      origX: element.x,
      origY: element.y,
      snapshot: JSON.stringify(template),
      committed: false
    };
  };

  const applyElementDragMove = (event: ReactPointerEvent) => {
    const drag = elementDragRef.current;
    if (!drag) return;
    const overdue =
      Math.abs(event.clientX - drag.startX) > 2 || Math.abs(event.clientY - drag.startY) > 2;
    if (!overdue) return;
    if (!drag.committed) {
      drag.committed = true;
      pushPast(drag.snapshot);
    }
    const dxMm = (event.clientX - drag.startX) / zoom / BASE;
    const dyMm = (event.clientY - drag.startY) / zoom / BASE;
    update(
      patchElement(drag.id, {
        x: clamp(snapMm(drag.origX + dxMm), -200, 200),
        y: clamp(snapMm(drag.origY + dyMm), -200, 200)
      })
    );
  };

  const onViewportPointerDownCapture = (event: ReactPointerEvent) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      viewportRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // diamkan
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
        const rect = viewportRef.current?.getBoundingClientRect();
        if (!rect) return;
        pinchRef.current = {
          dist,
          zoom,
          worldX: (mid.x - rect.left - pan.x) / zoom,
          worldY: (mid.y - rect.top - pan.y) / zoom
        };
        return;
      }
      const nz = clamp((pinchRef.current.zoom * dist) / Math.max(1, pinchRef.current.dist), 0.15, 4);
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      setZoom(nz);
      setPan({
        x: mid.x - rect.left - pinchRef.current.worldX * nz,
        y: mid.y - rect.top - pinchRef.current.worldY * nz
      });
      return;
    }
    if (elementDragRef.current) {
      applyElementDragMove(event);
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
    dragRef.current = null;
    elementDragRef.current = null;
    panDragRef.current = null;
  };

  const startInlineEdit = (id: CertBlockId) => {
    setSelected(id);
    setInlineEdit({ id, anchor: JSON.stringify(template) });
    setTab('properti');
  };

  const handleDoubleClick = (id: CertBlockId) => {
    if (BLOCK_TEXT_FIELD[id]) startInlineEdit(id);
    else setTab('properti');
  };

  const commitInlineEdit = () => {
    if (!inlineEdit) return;
    if (JSON.stringify(template) !== inlineEdit.anchor) pushPast(inlineEdit.anchor);
    setInlineEdit(null);
  };

  const cancelInlineEdit = () => {
    if (!inlineEdit) return;
    update(JSON.parse(inlineEdit.anchor) as CertificateTemplate);
    setInlineEdit(null);
  };

  // Rotasi sensor: lepas kunci orientasi manual saat masuk editor dan refit saat berputar.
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

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen().catch(() => {});
  };

  const toolBtn =
    'rounded-lg p-2 text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35';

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

  const renderTransformControls = (id: CertBlockId) => {
    const block = template.blockTransforms[id];
    return (
      <div className="grid grid-cols-2 gap-2">
        {numberRow('Geser X (mm)', block.x, (v) => commitUpdate(patchBlock(id, { x: clamp(v, -120, 120) })), -120, 120, 0.5)}
        {numberRow('Geser Y (mm)', block.y, (v) => commitUpdate(patchBlock(id, { y: clamp(v, -120, 120) })), -120, 120, 0.5)}
        {numberRow('Rotasi (°)', block.rotation, (v) => commitUpdate(patchBlock(id, { rotation: normalizeAngle(v) })), -180, 180)}
        {numberRow('Skala', block.scale, (v) => commitUpdate(patchBlock(id, { scale: clamp(v, 0.5, 2) })), 0.5, 2, 0.05)}
      </div>
    );
  };

  const renderBlockProps = () => {
    if (!selected) {
      return (
        <p className="text-sm text-slate-600">
          Ketuk blok pada kanvas atau daftar **Blok** untuk mengedit. Seret untuk memindah, sudut kanan bawah untuk
          skala, lingkaran atas untuk rotasi.
        </p>
      );
    }
    const block = template.blockTransforms[selected];
    const textField = BLOCK_TEXT_FIELD[selected];
    return (
      <div className="space-y-3">
        {textField && (
          <Field label="Isi teks">
            <TextInput
              id={`cert-editor-focus-${selected}`}
              value={String(template[textField] ?? '')}
              onFocus={anchorHistory}
              onBlur={commitAnchored}
              onChange={(event) => update({ [textField]: event.target.value } as Partial<CertificateTemplate>)}
            />
          </Field>
        )}
        {selected === 'header' && (
          <>
            <Field label="Tata letak kop lembaga">
              <SelectInput
                value={template.kopLayout}
                onChange={(event) => commitUpdate({ kopLayout: event.target.value as typeof template.kopLayout })}
              >
                <option value="center">Tengah (logo di atas nama)</option>
                <option value="left">Kiri (logo di samping nama)</option>
                <option value="right">Kanan (logo di samping nama)</option>
              </SelectInput>
            </Field>
            <div className="max-w-[220px]">
              {numberRow('Ukuran logo (mm)', template.logoSizeMm, (v) => commitUpdate({ logoSizeMm: clamp(v, 8, 40) }), 8, 40)}
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={template.showLogo}
                onChange={(event) => commitUpdate({ showLogo: event.target.checked })}
                className="h-4 w-4 accent-brand-700"
              />{' '}
              Tampilkan logo sekolah
            </label>
          </>
        )}
        {selected === 'name' && (
          <p className="text-xs text-slate-500">Nama penerima berasal dari data siswa terpilih.</p>
        )}
        {selected === 'signers' && (
          <p className="text-xs text-slate-500">
            Penandatangan (nama, jabatan, QR/gambar) diatur di panel halaman sertifikat.
          </p>
        )}
        {renderTransformControls(selected)}
        <button
          type="button"
          onClick={() => commitUpdate(patchBlock(selected, { x: 0, y: 0, rotation: 0, scale: 1 }))}
          className="text-xs font-semibold text-brand-700 hover:underline"
        >
          Atur ulang posisi blok ini
        </button>
        <span className="sr-only">{block.x}</span>
      </div>
    );
  };

  const blocksContent = (
    <div className="space-y-1.5">
      {CERT_BLOCKS.map((block) => {
        const isSelected = selected === block.id;
        const isLocked = locked.includes(block.id);
        return (
          <div
            key={block.id}
            className={`flex items-center gap-1 rounded-xl px-2 py-1.5 transition ${
              isSelected
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                : 'text-slate-700 hover:bg-brand-50'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setSelected(block.id);
                setSelectedElement(null);
                setTab('properti');
              }}
              className="min-w-0 flex-1 truncate text-left text-xs font-semibold"
              title={block.label}
            >
              {block.label}
            </button>
            <button
              type="button"
              aria-label={isLocked ? 'Buka kunci' : 'Kunci'}
              title={isLocked ? 'Buka kunci' : 'Kunci'}
              onClick={() => setLocked((prev) => (isLocked ? prev.filter((id) => id !== block.id) : [...prev, block.id]))}
              className="rounded p-1 hover:bg-white/15"
            >
              {isLocked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
            </button>
          </div>
        );
      })}
    </div>
  );

  const tabButton = (id: 'properti' | 'blok', label: string, Icon: typeof Layers) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => { setTab(id); setPanelAutoHidden(false); }}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        tab === id
          ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
          : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
    </button>
  );

  const exportCertTemplate = () => {
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchorEl = document.createElement('a');
    anchorEl.href = url;
    anchorEl.download = 'template-piagam.json';
    anchorEl.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importCertTemplate = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<CertificateTemplate>;
      commitUpdate(normalizeCertificateTemplate(parsed));
    } catch {
      // Berkas tidak valid diabaikan; template aktif tidak berubah.
    }
  };

  type CertMenuEntry =
    | { label: string; checked?: boolean; disabled?: boolean; onClick: () => void }
    | 'sep';

  const certMenus: Array<{ id: string; label: string; items: CertMenuEntry[] }> = [
    {
      id: 'file',
      label: 'File',
      items: [
        { label: 'Ekspor template (JSON)', onClick: exportCertTemplate },
        { label: 'Impor template (JSON)…', onClick: () => certImportRef.current?.click() }
      ]
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        { label: 'Urungkan', disabled: past.length === 0, onClick: undo },
        { label: 'Ulangi', disabled: future.length === 0, onClick: redo }
      ]
    },
    {
      id: 'view',
      label: 'View',
      items: [
        { label: 'Pas ke layar', onClick: fitView },
        { label: 'Zoom 100%', onClick: () => setZoom(1) },
        { label: 'Grid pembantu', checked: showGrid, onClick: () => setShowGrid((v) => !v) },
        { label: 'Magnet snap', checked: snapOn, onClick: () => setSnapOn((v) => !v) },
        { label: 'Layar penuh', onClick: toggleFullscreen },
        {
          label: 'Rotasi sensor layar',
          checked: displaySettings.orientation === 'auto',
          onClick: () => updateDisplay({ orientation: 'auto' })
        }
      ]
    },
    {
      id: 'help',
      label: 'Help',
      items: [{ label: 'Panduan shortcut', onClick: () => setCertHelpOpen(true) }]
    }
  ];

  const renderElementProps = () => {
    const element = template.elements.find((item) => item.id === selectedElement);
    if (!element) return null;
    const index = template.elements.findIndex((item) => item.id === element.id);
    return (
      <div className="space-y-3">
        {numberRow('Ukuran (mm)', element.sizeMm, (v) => commitUpdate(patchElement(element.id, { sizeMm: clamp(v, 4, 150) })), 4, 150, 1)}
        {numberRow('Rotasi (°)', element.rotation, (v) => commitUpdate(patchElement(element.id, { rotation: normalizeAngle(v) })), -180, 180, 5)}
        {numberRow('Geser X (mm)', element.x, (v) => commitUpdate(patchElement(element.id, { x: clamp(v, -200, 200) })), -200, 200, 0.5)}
        {numberRow('Geser Y (mm)', element.y, (v) => commitUpdate(patchElement(element.id, { y: clamp(v, -200, 200) })), -200, 200, 0.5)}
        {numberRow('Transparansi (%)', Math.round(element.opacity * 100), (v) => commitUpdate(patchElement(element.id, { opacity: clamp(v / 100, 0.05, 1) })), 5, 100, 5)}
        <Field label="Warna ornamen" hint="Kosongkan agar mengikuti warna bingkai piagam.">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={element.color || template.borderColor}
              onChange={(event) => commitUpdate(patchElement(element.id, { color: event.target.value }))}
              className="h-9 w-14 rounded-lg border border-slate-300"
              aria-label="Warna ornamen"
            />
            {element.color && (
              <button
                type="button"
                className="text-xs font-medium text-slate-500 underline"
                onClick={() => commitUpdate(patchElement(element.id, { color: '' }))}
              >
                Ikuti bingkai
              </button>
            )}
          </div>
        </Field>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" onClick={() => moveElement(element.id, 1)} disabled={index >= template.elements.length - 1}>
            Maju
          </Button>
          <Button variant="secondary" onClick={() => moveElement(element.id, -1)} disabled={index <= 0}>
            Mundur
          </Button>
          <Button variant="secondary" onClick={() => moveElementTo(element.id, 'front')} disabled={index >= template.elements.length - 1}>
            Paling depan
          </Button>
          <Button variant="secondary" onClick={() => moveElementTo(element.id, 'back')} disabled={index <= 0}>
            Paling belakang
          </Button>
          <Button variant="secondary" onClick={() => commitUpdate(patchElement(element.id, { x: 0 }))}>
            Tengah X
          </Button>
          <Button variant="secondary" onClick={() => commitUpdate(patchElement(element.id, { y: 0 }))}>
            Tengah Y
          </Button>
          <Button variant="secondary" onClick={() => duplicateElement(element.id)}>Duplikat</Button>
          <Button variant="secondary" onClick={() => commitUpdate(patchElement(element.id, { locked: !element.locked }))}>
            {element.locked ? 'Buka kunci' : 'Kunci'}
          </Button>
          <Button variant="secondary" className="text-rose-700" onClick={() => removeElement(element.id)}>Hapus</Button>
        </div>
        <p className="text-[11px] text-slate-500">
          Seret ornamen di kanvas untuk memindahkan. Urutan daftar menentukan tumpukan: item paling bawah daftar
          tampil paling belakang.
        </p>
      </div>
    );
  };

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-brand-950 text-white">
      <header className="flex items-center gap-1.5 border-b border-white/10 bg-brand-900 px-3 py-2 sm:gap-2 sm:px-4">
        <button type="button" onClick={onClose} aria-label="Kembali ke pengaturan" title="Kembali" className={toolBtn}>
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-sm font-bold">Editor Sertifikat</p>
          <p className="truncate text-xs text-slate-400">
            {sample.student.full_name} · {certSize.label} mm
          </p>
        </div>
        <button type="button" onClick={undo} disabled={past.length === 0} aria-label="Urungkan" title="Urungkan (Ctrl+Z)" className={toolBtn}>
          <Undo2 className="h-5 w-5" />
        </button>
        <button type="button" onClick={redo} disabled={future.length === 0} aria-label="Ulangi" title="Ulangi (Ctrl+Shift+Z)" className={toolBtn}>
          <Redo2 className="h-5 w-5" />
        </button>
        <div className="hidden items-center gap-1 sm:flex" aria-label="Perbesaran kanvas">
          <button type="button" aria-label="Perkecil" onClick={() => setZoom((z) => clamp(z / 1.2, 0.15, 4))} className={toolBtn}>
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-11 text-center text-xs font-semibold text-slate-300">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Perbesar" onClick={() => setZoom((z) => clamp(z * 1.2, 0.15, 4))} className={toolBtn}>
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <button type="button" onClick={fitView} aria-label="Pas ke layar" title="Pas ke layar" className={toolBtn}>
          <Maximize className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setShowGrid((v) => !v)}
          aria-label="Tampilkan grid"
          title="Grid pembantu"
          aria-pressed={showGrid}
          className={`${toolBtn} ${showGrid ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setSnapOn((v) => !v)}
          aria-label="Magnet snap"
          title="Snap 0,5 mm"
          aria-pressed={snapOn}
          className={`${toolBtn} ${snapOn ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <Magnet className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setModelOpen((value) => !value)}
          aria-label="Desain piagam"
          title="Desain piagam"
          aria-pressed={modelOpen}
          className={`${toolBtn} ${modelOpen ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <Palette className="h-5 w-5" />
        </button>
        <span className="hidden items-center gap-1 text-xs font-medium text-emerald-300 md:inline-flex" title="Template tersimpan otomatis di perangkat">
          <Check className="h-4 w-4" aria-hidden /> {savedAt ? `Tersimpan ${savedAt}` : 'Autosave'}
        </span>
        <button type="button" onClick={toggleFullscreen} aria-label="Layar penuh" title="Layar penuh" className={toolBtn}>
          <Expand className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setCertMenuOpen((value) => !value)}
          aria-haspopup="menu"
          aria-expanded={certMenuOpen}
          aria-label="Menu editor piagam"
          title="Menu editor piagam"
          className={`${toolBtn} ${certMenuOpen ? 'bg-white/15 text-cyan-soft' : ''}`}
        >
          <MenuIcon className="h-5 w-5" />
        </button>
        <Button onClick={() => window.print()} className="ml-1 inline-flex">
          <Printer className="h-4 w-4" aria-hidden /> Cetak
        </Button>
      </header>

      {certMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Tutup menu"
            className="fixed inset-0 z-[60] cursor-default bg-brand-950/40"
            onClick={() => setCertMenuOpen(false)}
          />
          <div
            className="fixed top-16 right-2 z-[65] max-h-[78vh] w-[min(88vw,320px)] overflow-y-auto rounded-2xl bg-white p-2 text-slate-800 shadow-2xl ring-1 ring-slate-200"
            role="menu"
            aria-label="Menu editor piagam"
          >
            <input
              ref={certImportRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void importCertTemplate(event)}
              aria-label="Impor template piagam JSON"
            />
            {certMenus.map((menu) => (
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
                        setCertMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="w-4 shrink-0 text-center font-bold text-brand-700">{item.checked ? '✓' : ''}</span>
                      <span className="flex-1">{item.label}</span>
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
        </>
      )}
      {modelOpen && (
        <div
          className="fixed inset-0 z-[70] flex justify-end bg-brand-950/60"
          role="dialog"
          aria-modal="true"
          aria-label="Desain piagam"
          onClick={() => setModelOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col bg-white text-slate-800 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-3">
              <p className="font-heading text-base font-bold text-slate-900">Desain piagam</p>
              <button
                type="button"
                aria-label="Tutup panel desain"
                onClick={() => setModelOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div
              className="flex gap-1 overflow-x-auto border-b border-slate-200 px-2 py-1.5"
              role="tablist"
              aria-label="Bagian desain"
            >
              {(
                [
                  ['model', 'Model'],
                  ['jenis', 'Jenis Dokumen'],
                  ['bordir', 'Bordir & Pola'],
                  ['layout', 'Layout']
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={designTab === id}
                  onClick={() => setDesignTab(id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    designTab === id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {designTab === 'model' && (
                <>
                  <p className="mb-2 text-xs text-slate-500">Pilih model; perubahan dapat diurungkan dengan Ctrl+Z.</p>
                  <CertificateModelLibrary
                    selectedId={modelPick}
                    onSelect={(preset) => {
                      setModelPick(preset.id);
                      commitUpdate(certificatePresetPatch(template, preset));
                    }}
                  />
                </>
              )}

              {designTab === 'jenis' && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {CERT_DOC_CATEGORIES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={docTypeCategory === item.id}
                        onClick={() => setDocTypeCategory(item.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          docTypeCategory === item.id
                            ? 'bg-brand-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {CERT_DOC_TYPES.filter((item) => item.category === docTypeCategory).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          const preset = item.presetId
                            ? CERTIFICATE_PRESETS.find((entry) => entry.id === item.presetId)
                            : undefined;
                          commitUpdate({
                            titleText: item.title,
                            bodyText: item.body,
                            ...(preset ? certificatePresetPatch(template, preset) : {})
                          });
                        }}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                      >
                        <span className="block text-sm font-semibold text-slate-800">{item.label}</span>
                        <span className="block text-[11px] text-slate-500">{item.title}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {designTab === 'bordir' && (
                <div className="space-y-3">
                  <Field label="Mode kop sekolah">
                    <SelectInput
                      value={template.kopMode}
                      onChange={(event) =>
                        commitUpdate({ kopMode: event.target.value as CertificateTemplate['kopMode'] })
                      }
                    >
                      <option value="lengkap">Formal lengkap</option>
                      <option value="sederhana">Sederhana</option>
                      <option value="tanpa">Tanpa kop</option>
                    </SelectInput>
                  </Field>
                  {numberRow('Margin cetak (mm)', template.marginMm, (v) => commitUpdate({ marginMm: clamp(v, 6, 30) }), 6, 30, 1)}
                  <Field label="Pola latar">
                    <SelectInput
                      value={template.backgroundPattern}
                      onChange={(event) =>
                        commitUpdate({
                          backgroundPattern: event.target.value as CertificateTemplate['backgroundPattern']
                        })
                      }
                    >
                      {CERT_PATTERNS.map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Ornamen sudut">
                    <SelectInput
                      value={template.cornerStyle}
                      onChange={(event) =>
                        commitUpdate({ cornerStyle: event.target.value as CertificateTemplate['cornerStyle'] })
                      }
                    >
                      {CERT_CORNERS.map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Emblem watermark">
                    <SelectInput
                      value={template.sealStyle}
                      onChange={(event) =>
                        commitUpdate({ sealStyle: event.target.value as CertificateTemplate['sealStyle'] })
                      }
                    >
                      {CERT_SEALS.map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Gaya bingkai">
                    <SelectInput
                      value={template.borderStyle}
                      onChange={(event) =>
                        commitUpdate({ borderStyle: event.target.value as CertificateTemplate['borderStyle'] })
                      }
                    >
                      <option value="double">Ganda</option>
                      <option value="single">Tunggal</option>
                      <option value="none">Tanpa bingkai</option>
                    </SelectInput>
                  </Field>
                  <Field label="Bingkai tambahan">
                    <SelectInput
                      value={template.borderDesign}
                      onChange={(event) =>
                        commitUpdate({ borderDesign: event.target.value as CertificateTemplate['borderDesign'] })
                      }
                    >
                      {CERT_BORDER_DESIGNS.map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                    Pola dan ornamen mengikuti warna bingkai piagam. Warna, ketebalan, dan font diatur di panel
                    properti halaman.
                  </p>
                </div>
              )}

              {designTab === 'layout' && (
                <div className="space-y-1.5">
                  {CERT_LAYOUTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => commitUpdate({ blockTransforms: item.transforms })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                    >
                      <span className="block text-sm font-semibold text-slate-800">{item.label}</span>
                      <span className="block text-[11px] text-slate-500">{item.description}</span>
                    </button>
                  ))}
                  <p className="pt-1 text-[11px] text-slate-500">
                    Mengganti komposisi tidak mengubah teks yang sudah diisi. Posisi blok masih bisa digeser di kanvas.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {certHelpOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-brand-950/60 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan shortcut editor piagam"
          onClick={() => setCertHelpOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 text-slate-800 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-heading text-base font-bold text-slate-900">Panduan Editor Piagam</p>
              <button type="button" aria-label="Tutup dialog" onClick={() => setCertHelpOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              {(
                [
                  ['Ctrl+Z / Ctrl+Shift+Z', 'Urungkan / Ulangi'],
                  ['Panah (Alt = halus)', 'Geser blok terpilih'],
                  ['Scroll / cubit', 'Zoom kanvas'],
                  ['Dua jari seret', 'Geser kanvas (HP)']
                ] as Array<[string, string]>
              ).map(([key, desc]) => (
                <div key={key} className="flex gap-3">
                  <span className="w-48 shrink-0 font-semibold text-slate-800">{key}</span>
                  <span>{desc}</span>
                </div>
              ))}
              <p className="pt-2 text-xs text-slate-500">E-PRESENSI Visual Editor — versi {APP_VERSION}</p>
            </div>
          </div>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[240px_minmax(0,1fr)_320px]">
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
        >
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
              <CertificateSheet
                template={template}
                {...sample}
                showGuides
                elementHandlers={{ selectedId: selectedElement, onPointerDown: startElementDrag }}
              />
              {CERT_BLOCKS.map((block) => {
                const rect = rects[block.id];
                if (!rect) return null;
                const isSelected = selected === block.id;
                const isLocked = locked.includes(block.id);
                return (
                  <div
                    key={block.id}
                    role="button"
                    tabIndex={-1}
                    aria-label={block.label}
                    onPointerDown={(event) => startDrag(event, block.id, 'move')}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      handleDoubleClick(block.id);
                    }}
                    className="absolute touch-none"
                    style={{
                      left: rect.x,
                      top: rect.y,
                      width: Math.max(16, rect.w),
                      height: Math.max(12, rect.h),
                      outline: isSelected ? '2px solid #5cc8f2' : '1px dashed rgba(92,200,242,0.35)',
                      outlineOffset: 1,
                      cursor: isLocked ? 'not-allowed' : 'move',
                      zIndex: isSelected ? 30 : 10,
                      background: isSelected ? 'rgba(92,200,242,0.08)' : 'transparent'
                    }}
                  >
                    {isSelected && (
                      <>
                        <button
                          type="button"
                          aria-label={`Putar ${block.label}`}
                          title="Putar (seret)"
                          onPointerDown={(event) => startDrag(event, block.id, 'rotate')}
                          className="absolute -top-8 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-white text-brand-700 shadow-md ring-1 ring-cyan-soft"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                        <span aria-hidden className="absolute -top-2 left-1/2 h-2 w-px -translate-x-1/2 bg-cyan-soft" />
                        <button
                          type="button"
                          aria-label={`Ubah skala ${block.label}`}
                          title="Ubah skala (seret ke bawah/atas)"
                          onPointerDown={(event) => startDrag(event, block.id, 'resize')}
                          className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-cyan-soft bg-white shadow"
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
                  const field = BLOCK_TEXT_FIELD[inlineEdit.id];
                  if (!field) return null;
                  return (
                    <textarea
                      autoFocus
                      value={String(template[field] ?? '')}
                      aria-label="Edit teks langsung di kanvas"
                      onPointerDown={(event) => event.stopPropagation()}
                      onChange={(event) => update({ [field]: event.target.value } as Partial<CertificateTemplate>)}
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
                      className="absolute z-40 resize-none overflow-hidden rounded bg-white/90 p-1 text-center outline outline-2 outline-cyan-soft"
                      style={{
                        left: r.x,
                        top: r.y,
                        width: Math.max(120, r.w),
                        minHeight: Math.max(24, r.h),
                        fontSize: 16,
                        lineHeight: 1.3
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
        </section>

        {!panelAutoHidden || !narrowView ? null : (
          <button
            type="button"
            onClick={() => setPanelAutoHidden(false)}
            className="fixed right-3 bottom-16 z-40 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-2 text-xs font-semibold text-white shadow-xl"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Panel
          </button>
        )}
        <div className="order-4 flex gap-1 border-t border-slate-200 bg-white px-3 py-2 lg:hidden" role="tablist" aria-label="Panel editor sertifikat">
          {tabButton('properti', 'Properti', SlidersHorizontal)}
          {tabButton('blok', 'Blok', Layers)}
        </div>

        <aside
          className={`order-3 h-[38vh] shrink-0 flex-col gap-2 overflow-y-auto border-t border-slate-200 bg-white p-3 text-slate-800 lg:order-1 lg:h-auto lg:border-r lg:border-t-0 ${
            tab === 'blok' ? 'flex' : 'hidden'
          } lg:flex`}
          style={{ display: panelAutoHidden && narrowView ? 'none' : undefined }}
          aria-label="Blok piagam"
        >
          <p className="font-heading text-sm font-bold">Blok Piagam</p>
          {blocksContent}
          <div className="mt-3 border-t border-slate-200 pt-3">
            <p className="font-heading text-sm font-bold">Ornamen</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Ketuk untuk menambah, lalu geser di kanvas.</p>
            <div className="mt-2 grid max-h-44 grid-cols-4 gap-1.5 overflow-y-auto pr-1">
              {CERT_ELEMENT_ASSETS.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  title={asset.label}
                  aria-label={`Tambah ${asset.label}`}
                  onClick={() => addElement(asset.id)}
                  className="grid aspect-square place-items-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
                >
                  <svg viewBox={asset.viewBox} className="h-full w-full" aria-hidden>
                    {asset.paths.map((d, index) => (
                      <path
                        key={index}
                        d={d}
                        fill="currentColor"
                        fillOpacity={0.14}
                        stroke="currentColor"
                        strokeWidth={3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                  </svg>
                </button>
              ))}
            </div>
            <div className="mt-2 space-y-1">
              {template.elements.length === 0 ? (
                <p className="text-[11px] text-slate-500">Belum ada ornamen.</p>
              ) : (
                [...template.elements].reverse().map((element) => (
                  <div
                    key={element.id}
                    className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${
                      selectedElement === element.id ? 'bg-brand-600 text-white' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left font-semibold"
                      onClick={() => {
                        setSelectedElement(element.id);
                        setSelected(null);
                        setTab('properti');
                      }}
                    >
                      {certElementAsset(element.assetId)?.label ?? 'Ornamen'}
                    </button>
                    <button
                      type="button"
                      aria-label={element.locked ? 'Buka kunci' : 'Kunci'}
                      onClick={() => commitUpdate(patchElement(element.id, { locked: !element.locked }))}
                      className="rounded p-0.5 hover:bg-white/20"
                    >
                      {element.locked ? <Lock className="h-3 w-3" /> : <LockOpen className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      aria-label="Hapus ornamen"
                      onClick={() => removeElement(element.id)}
                      className="rounded p-0.5 hover:bg-white/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        <aside
          className={`order-3 h-[38vh] shrink-0 flex-col overflow-y-auto border-t border-slate-200 bg-white lg:order-3 lg:h-auto lg:border-l lg:border-t-0 ${
            tab === 'blok' ? 'hidden' : 'flex'
          } lg:flex`}
          style={{ display: panelAutoHidden && narrowView ? 'none' : undefined }}
          aria-label="Properti blok"
        >
          <div className="p-3">
            {selected && <p className="mb-3 font-heading text-sm font-bold text-slate-900">{CERT_BLOCKS.find((b) => b.id === selected)?.label}</p>}
            {selectedElement && (
              <p className="mb-3 font-heading text-sm font-bold text-slate-900">
                {certElementAsset(template.elements.find((item) => item.id === selectedElement)?.assetId ?? '')?.label ??
                  'Ornamen'}
              </p>
            )}
            {selectedElement ? renderElementProps() : renderBlockProps()}
          </div>
        </aside>
      </div>
    </div>
  );
}
