import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Download, EyeOff, ImagePlus, Printer, Search, Star, Upload } from 'lucide-react';
import { toJpeg, toPng, toSvg } from 'html-to-image';
import { StudioTemplatePreview, type StudioOverrides } from '../../components/StudioTemplatePreview';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingState,
  PageHeader,
  SelectInput,
  TextInput
} from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { readJson as loadJson, writeJson as saveJson, writeJson, STORAGE_KEYS } from '../../lib/storage';
import { compressDataUrl, imageFileToDataUrl } from '../../lib/cardImage';
import { deleteCardModel, loadCardModels, saveStudioTemplates, type CardModelPreset } from '../../lib/templateCollections';
import { useSchoolSettings } from '../../hooks/useSchoolSettings';
import { getClasses, getQrCodes, getStudents, getTeachers } from '../../lib/api';
import { studentPhotoUrl } from '../../lib/school';
import { formatDateTimeJakarta } from '../../lib/time';
import {
  CATEGORY_LABELS,
  DEFAULT_STUDIO_DATA,
  STUDIO_CATEGORIES,
  STUDIO_PAPER_SIZES,
  STUDIO_TEMPLATES,
  STUDIO_THEMES,
  studioTemplateById,
  studioTheme,
  type StudioCategory,
  type StudioData,
  type StudioTemplateSpec
} from '../../lib/designStudio';

const MY_TEMPLATES_KEY = STORAGE_KEYS.studioCustomTemplates;
const FAVORITES_KEY = STORAGE_KEYS.studioFavorites;
const BASE = 3.7795;

interface MyStudioTemplate {
  id: string;
  name: string;
  spec: StudioTemplateSpec;
  data: StudioData;
}


function sizeGroup(spec: StudioTemplateSpec): 'kecil' | 'sedang' | 'besar' {
  const area = spec.widthMm * spec.heightMm;
  if (area < 3000) return 'kecil';
  if (area < 12000) return 'sedang';
  return 'besar';
}

function StudioPrintSheet({
  spec,
  data,
  copies,
  layout,
  paperId,
  cutMarks,
  overrides,
  customPaper
}: {
  spec: StudioTemplateSpec;
  data: StudioData;
  copies: number;
  layout: 'exact' | 'grid';
  paperId: string;
  cutMarks: boolean;
  overrides?: StudioOverrides;
  customPaper?: { widthMm: number; heightMm: number };
}) {
  const theme = studioTheme(spec);
  if (layout === 'exact') {
    const pages = Array.from({ length: Math.max(1, copies) }, (_, i) => i);
    return createPortal(
      <div className="print-sheet-root">
        <style>{`@page { size: ${spec.widthMm}mm ${spec.heightMm}mm; margin: 0; }`}</style>
        {pages.map((page) => (
          <div
            key={page}
            className="print-page"
            style={{ width: `${spec.widthMm}mm`, height: `${spec.heightMm}mm`, breakAfter: page === pages.length - 1 ? 'auto' : 'page' }}
          >
            <StudioTemplatePreview spec={spec} data={data} theme={theme} overrides={overrides} />
          </div>
        ))}
      </div>,
      document.body
    );
  }

  const paper = customPaper ?? STUDIO_PAPER_SIZES.find((item) => item.id === paperId) ?? STUDIO_PAPER_SIZES[1];
  const margin = 10;
  const gap = 3;
  const usableW = Math.max(10, paper.widthMm - margin * 2);
  const usableH = Math.max(10, paper.heightMm - margin * 2);
  const cols = Math.max(1, Math.floor((usableW + gap) / (spec.widthMm + gap)));
  const rows = Math.max(1, Math.floor((usableH + gap) / (spec.heightMm + gap)));
  const perPage = cols * rows;
  const scale = Math.min(
    1,
    usableW / (cols * spec.widthMm + (cols - 1) * gap),
    usableH / (rows * spec.heightMm + (rows - 1) * gap)
  );
  const slotW = spec.widthMm * scale;
  const slotH = spec.heightMm * scale;
  const chunks: number[][] = [];
  for (let i = 0; i < Math.max(1, copies); i += perPage) {
    chunks.push(Array.from({ length: Math.min(perPage, Math.max(1, copies) - i) }, (_, j) => i + j));
  }

  return createPortal(
    <div className="print-sheet-root">
      <style>{`@page { size: ${paper.widthMm}mm ${paper.heightMm}mm; margin: 0; }`}</style>
      {chunks.map((chunk, pageIndex) => (
        <div
          key={pageIndex}
          className="print-page"
          style={{
            boxSizing: 'border-box',
            width: `${paper.widthMm}mm`,
            height: `${paper.heightMm}mm`,
            padding: `${margin}mm`,
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, ${slotW}mm)`,
            gridAutoRows: `${slotH}mm`,
            gap: `${gap}mm`,
            justifyContent: 'center',
            alignContent: 'start',
            breakAfter: pageIndex === chunks.length - 1 ? 'auto' : 'page'
          }}
        >
          {chunk.map((copy) => (
            <div
              key={copy}
              style={{
                width: `${slotW}mm`,
                height: `${slotH}mm`,
                position: 'relative',
                overflow: 'hidden',
                outline: cutMarks ? '1px dashed #94a3b8' : undefined,
                outlineOffset: '0.5mm'
              }}
            >
              <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                <StudioTemplatePreview spec={spec} data={data} theme={theme} overrides={overrides} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>,
    document.body
  );
}

export function DesignStudioPage() {
  const navigate = useNavigate();
  const { data, loading, error } = useAsyncData(async () => {
    const [students, classes, teachers, codes] = await Promise.all([
      getStudents(),
      getClasses(),
      getTeachers().catch(() => []),
      getQrCodes().catch(() => [])
    ]);
    return { students, classes, teachers, codes };
  }, []);
  const { schoolName } = useSchoolSettings();

  const [category, setCategory] = useState<'semua' | StudioCategory>('semua');
  const [themeFilter, setThemeFilter] = useState('semua');
  const [orientationFilter, setOrientationFilter] = useState('semua');
  const [sizeFilter, setSizeFilter] = useState('semua');
  const [search, setSearch] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => loadJson<string[]>(FAVORITES_KEY, []));
  const [myTemplates, setMyTemplates] = useState<MyStudioTemplate[]>(() => loadJson<MyStudioTemplate[]>(MY_TEMPLATES_KEY, []));
  const [cardModels, setCardModels] = useState<CardModelPreset[]>(loadCardModels);

  const [spec, setSpec] = useState<StudioTemplateSpec>(
    () => studioTemplateById(loadJson<string>(STORAGE_KEYS.studioDefault, '')) ?? STUDIO_TEMPLATES[0]
  );
  const [studioData, setStudioData] = useState<StudioData>({ ...DEFAULT_STUDIO_DATA, org: schoolName });
  const [mode, setMode] = useState<'manual' | 'siswa' | 'guru'>('manual');
  const [studentId, setStudentId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [copies, setCopies] = useState(1);
  const [printLayout, setPrintLayout] = useState<'exact' | 'grid'>('exact');
  const [paperId, setPaperId] = useState('a4');
  const [cutMarks, setCutMarks] = useState(true);
  const [overrides, setOverrides] = useState<StudioOverrides>({ backgroundMode: 'theme', textAlign: 'left', icon: null });
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => loadJson<string[]>(STORAGE_KEYS.studioHidden, []));
  const [defaultId, setDefaultId] = useState<string>(() => loadJson<string>(STORAGE_KEYS.studioDefault, ''));
  const [historyEntries, setHistoryEntries] = useState<Array<{ at: string; action: string; detail: string }>>(() =>
    loadJson(STORAGE_KEYS.studioHistory, [])
  );
  const [paperW, setPaperW] = useState(210);
  const [paperH, setPaperH] = useState(297);
  const exportRef = useRef<HTMLDivElement>(null);
  const [saveName, setSaveName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const previewBoxRef = useRef<HTMLDivElement>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const [previewPulse, setPreviewPulse] = useState(false);

  const revealPreview = () => {
    setPreviewPulse(true);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPreviewPulse(false), 1600);
    // Tunggu render nama template baru, lalu gulir pratinjau ke tengah layar.
    requestAnimationFrame(() => {
      document.getElementById('studio-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const photoRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const [previewWidth, setPreviewWidth] = useState(0);

  useEffect(() => {
    const el = previewBoxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setPreviewWidth(el.clientWidth));
    observer.observe(el);
    setPreviewWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (schoolName) {
      setStudioData((prev) => (prev.org === DEFAULT_STUDIO_DATA.org ? { ...prev, org: schoolName } : prev));
    }
  }, [schoolName]);

  const theme = studioTheme(spec);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STUDIO_TEMPLATES.filter((item) => {
      if (category !== 'semua' && item.category !== category) return false;
      if (themeFilter !== 'semua' && item.themeId !== themeFilter) return false;
      if (orientationFilter === 'landscape' && item.widthMm < item.heightMm) return false;
      if (orientationFilter === 'portrait' && item.heightMm < item.widthMm) return false;
      if (sizeFilter !== 'semua' && sizeGroup(item) !== sizeFilter) return false;
      if (favOnly && !favorites.includes(item.id)) return false;
      if (hiddenIds.includes(item.id)) return false;
      if (q && !`${item.name} ${item.description} ${CATEGORY_LABELS[item.category]}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, themeFilter, orientationFilter, sizeFilter, search, favorites, favOnly, hiddenIds]);

  const activeStudents = useMemo(() => (data?.students ?? []).filter((s) => s.is_active), [data]);
  const selectedStudent = activeStudents.find((s) => s.id === studentId) ?? activeStudents[0] ?? null;
  const selectedTeacher = (data?.teachers ?? []).find((t) => t.id === teacherId) ?? (data?.teachers ?? [])[0] ?? null;

  const effectiveData: StudioData = useMemo(() => {
    let next: StudioData = { ...studioData, org: studioData.org.trim() || schoolName };
    if (mode === 'siswa' && selectedStudent) {
      const code = (data?.codes ?? []).find((c) => c.student_id === selectedStudent.id && c.is_active);
      next = {
        ...next,
        name: selectedStudent.full_name,
        idLabel: selectedStudent.nisn ? 'NISN' : 'NIS',
        idNumber: selectedStudent.nisn ?? selectedStudent.nis ?? '-',
        subInfo: data?.classes.find((c) => c.id === selectedStudent.class_id)?.name ?? '',
        photoUrl: studentPhotoUrl(selectedStudent.photo_path),
        qrValue: code?.payload ?? ''
      };
    } else if (mode === 'guru' && selectedTeacher) {
      next = {
        ...next,
        name: selectedTeacher.full_name,
        idLabel: 'Email',
        idNumber: selectedTeacher.email ?? '-',
        subInfo: 'Guru',
        photoUrl: null,
        qrValue: selectedTeacher.id
      };
    }
    if (spec.category === 'dashboard') {
      next = {
        ...next,
        stats: [
          { label: 'Siswa aktif', value: String(activeStudents.length) },
          { label: 'Guru', value: String(data?.teachers.length ?? 0) },
          { label: 'Kelas', value: String(data?.classes.length ?? 0) },
          {
            label: 'Kartu aktif',
            value: String((data?.codes ?? []).filter((c) => c.is_active).length)
          }
        ]
      };
    }
    if (spec.category === 'dokumen' && next.rows.length === 0) {
      next = {
        ...next,
        rows: activeStudents.slice(0, 8).map((s) => [
          s.full_name,
          s.nisn ?? s.nis ?? '-',
          data?.classes.find((c) => c.id === s.class_id)?.name ?? '-'
        ])
      };
    }
    return next;
  }, [studioData, mode, selectedStudent, selectedTeacher, data, activeStudents, schoolName, spec.category]);

  // Template yang sedang dipilih dibagikan ke halaman lain (mis. Kartu QR Code).
  useEffect(() => {
    writeJson(STORAGE_KEYS.studioCurrent, { spec, data: effectiveData, savedAt: Date.now() });
  }, [spec, effectiveData]);

  const selectTemplate = (item: StudioTemplateSpec) => {
    setSpec(item);
    setMsg(`Template "${item.name}" ditampilkan di pratinjau.`);
    revealPreview();
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((fav) => fav !== id) : [...prev, id];
      saveJson(FAVORITES_KEY, next);
      return next;
    });
  };

  const patchData = (patch: Partial<StudioData>) => setStudioData((prev) => ({ ...prev, ...patch }));

  // Pembersihan sekali jalan: foto studio lama yang besar dikompresi.
  const studioCleanupDoneRef = useRef(false);
  useEffect(() => {
    const url = studioData.photoUrl;
    if (studioCleanupDoneRef.current || !url || url.length <= 1_200_000) return;
    studioCleanupDoneRef.current = true;
    let alive = true;
    void compressDataUrl(url).then((compressed) => {
      if (alive && compressed !== url) patchData({ photoUrl: compressed });
    });
    return () => {
      alive = false;
    };
  }, [studioData.photoUrl]);

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setMsg('Format foto harus PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 2_000_000) {
      setMsg('Berkas foto terlalu besar (maksimal 2 MB).');
      return;
    }
    void imageFileToDataUrl(file)
      .then((dataUrl) => patchData({ photoUrl: dataUrl }))
      .catch(() => setMsg('Foto tidak dapat dibaca. Coba gambar lain.'));
  };

  const logHistory = (action: string, detail: string) => {
    setHistoryEntries((prev) => {
      const next = [{ at: new Date().toISOString(), action, detail }, ...prev].slice(0, 50);
      saveJson(STORAGE_KEYS.studioHistory, next);
      return next;
    });
  };

  const toggleHidden = (id: string) => {
    setHiddenIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveJson(STORAGE_KEYS.studioHidden, next);
      return next;
    });
  };

  const setDefaultTemplate = (id: string) => {
    const next = defaultId === id ? '' : id;
    setDefaultId(next);
    saveJson(STORAGE_KEYS.studioDefault, next);
    logHistory(next ? 'default' : 'hapus-default', id);
  };

  const exportImage = async (kind: 'png' | 'jpeg' | 'svg') => {
    const node = exportRef.current;
    if (!node) return;
    try {
      const options = {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: overrides.backgroundMode === 'transparent' ? undefined : '#ffffff'
      };
      const url =
        kind === 'png'
          ? await toPng(node, options)
          : kind === 'jpeg'
            ? await toJpeg(node, { ...options, quality: 0.92 })
            : await toSvg(node, options);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${spec.id}.${kind === 'jpeg' ? 'jpg' : kind}`;
      link.click();
      logHistory(`ekspor-${kind}`, spec.name);
    } catch {
      setMsg('Ekspor gambar gagal di perangkat ini. Gunakan Cetak → Simpan sebagai PDF.');
    }
  };

  const saveMyTemplate = () => {
    const name = saveName.trim() || `${spec.name} (salinan saya)`;
    const entry: MyStudioTemplate = {
      id: `mine-${Date.now()}`,
      name,
      spec: { ...spec },
      data: { ...effectiveData }
    };
    const next = [...myTemplates, entry];
    setMyTemplates(next);
    saveStudioTemplates(next);
    setSaveName('');
    setMsg(`Template "${name}" tersimpan di Template Saya.`);
    logHistory('simpan', name);
  };

  const applyMyTemplate = (entry: MyStudioTemplate) => {
    setSpec(entry.spec);
    setStudioData({ ...DEFAULT_STUDIO_DATA, ...entry.data });
    setMode('manual');
    setMsg(`Template "${entry.name}" diterapkan.`);
    logHistory('pakai', entry.name);
    revealPreview();
  };

  const duplicateMyTemplate = (entry: MyStudioTemplate) => {
    const next = [
      ...myTemplates,
      { ...entry, id: `mine-${Date.now()}`, name: `${entry.name} (salinan)` }
    ];
    setMyTemplates(next);
    saveStudioTemplates(next);
    logHistory('duplikat', entry.name);
  };

  const deleteMyTemplate = (id: string) => {
    const next = myTemplates.filter((item) => item.id !== id);
    setMyTemplates(next);
    saveStudioTemplates(next);
    logHistory('hapus', myTemplates.find((item) => item.id === id)?.name ?? id);
  };

  const downloadJson = (filename: string, payload: unknown) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as {
          templates?: MyStudioTemplate[];
          spec?: StudioTemplateSpec;
          data?: StudioData;
        };
        if (Array.isArray(parsed.templates)) {
          const valid = parsed.templates.filter(
            (item) => item && typeof item.name === 'string' && typeof item.spec === 'object' && typeof item.data === 'object'
          );
          const next = [...myTemplates, ...valid.map((item) => ({ ...item, id: `mine-${Date.now()}-${item.id.replace(/\D/g, '')}` }))];
          setMyTemplates(next);
          saveStudioTemplates(next);
          setMsg(`${valid.length} template diimpor.`);
          logHistory('impor', `${valid.length} template`);
        } else if (parsed.spec && parsed.data) {
          setSpec({ ...parsed.spec });
          setStudioData({ ...DEFAULT_STUDIO_DATA, ...parsed.data });
          setMsg('Konfigurasi diimpor ke designer.');
          logHistory('impor', 'konfigurasi designer');
        } else {
          setMsg('Berkas JSON tidak dikenali.');
        }
      } catch {
        setMsg('Berkas JSON tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  const previewScale =
    previewWidth > 0 ? Math.min(1, (previewWidth - 24) / (spec.widthMm * BASE)) : 0.5;

  const field = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    placeholder?: string,
    type?: string
  ) => (
    <Field label={label}>
      <TextInput type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </Field>
  );

  return (
    <>
      <PageHeader
        title="Design Studio"
        subtitle="Pusat desain administrasi sekolah: label, kartu, sertifikat, dokumen, dan dashboard — semua berbasis CSS dengan ukuran fisik presisi."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => downloadJson('e-presensi-studio-template.json', { spec, data: effectiveData })}>
              <Download className="h-4 w-4" aria-hidden /> Konfigurasi
            </Button>
            <Button onClick={() => window.print()} disabled={!spec}>
              <Printer className="h-4 w-4" aria-hidden /> Cetak
            </Button>
          </div>
        }
      />
      <ErrorBanner message={error} />
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>
      )}
      {loading && <LoadingState />}
      {!loading && data && (
        <div className="space-y-5">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori template">
                {STUDIO_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={category === cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                      category === cat.id
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[180px] flex-1">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <TextInput
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari template…"
                  className="pl-9"
                  aria-label="Cari template"
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} className="h-4 w-4 accent-brand-700" />
                Favorit saja
              </label>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <Field label="Tema">
                <SelectInput value={themeFilter} onChange={(event) => setThemeFilter(event.target.value)}>
                  <option value="semua">Semua tema</option>
                  {Object.values(STUDIO_THEMES).map((themeItem) => (
                    <option key={themeItem.id} value={themeItem.id}>
                      {themeItem.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Orientasi">
                <SelectInput value={orientationFilter} onChange={(event) => setOrientationFilter(event.target.value)}>
                  <option value="semua">Semua</option>
                  <option value="landscape">Lanskap</option>
                  <option value="portrait">Potret</option>
                </SelectInput>
              </Field>
              <Field label="Ukuran">
                <SelectInput value={sizeFilter} onChange={(event) => setSizeFilter(event.target.value)}>
                  <option value="semua">Semua ukuran</option>
                  <option value="kecil">Kecil (label)</option>
                  <option value="sedang">Sedang (kartu)</option>
                  <option value="besar">Besar (dokumen)</option>
                </SelectInput>
              </Field>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="mt-4">
                <EmptyState title="Tidak ada template yang cocok" description="Ubah filter atau kata pencarian." />
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredTemplates.map((item) => {
                  const itemTheme = studioTheme(item);
                  const thumbScale = Math.min(1, 300 / (item.widthMm * BASE));
                  const isActive = spec.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`overflow-hidden rounded-2xl border bg-white/80 shadow-sm transition hover:shadow-card ${
                        isActive ? 'border-brand-500 ring-2 ring-brand-500/40' : 'border-slate-200'
                      }`}
                    >
                      <button type="button" className="block w-full text-left" onClick={() => selectTemplate(item)} title={`Pakai ${item.name}`}>
                        <span
                          className="relative block w-full overflow-hidden bg-slate-100"
                          style={{ aspectRatio: `${item.widthMm} / ${item.heightMm}`, maxHeight: 180 }}
                        >
                          <span
                            className="absolute top-2 left-2 origin-top-left"
                            style={{ transform: `scale(${thumbScale})` }}
                          >
                            <StudioTemplatePreview spec={item} data={effectiveData} theme={itemTheme} />
                          </span>
                        </span>
                        <span className="block px-3 pt-2.5">
                          <span className="block truncate text-sm font-bold text-slate-800">{item.name}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            {CATEGORY_LABELS[item.category]} · {itemTheme.label} · {item.widthMm}×{item.heightMm} mm
                          </span>
                          <span className="mt-1 line-clamp-2 block text-xs text-slate-500">{item.description}</span>
                        </span>
                      </button>
                      <div className="flex items-center gap-2 px-3 pt-2 pb-3">
                        <Button variant="secondary" onClick={() => selectTemplate(item)}>
                          Gunakan
                        </Button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(item.id)}
                          aria-label={favorites.includes(item.id) ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                          title={favorites.includes(item.id) ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                          aria-pressed={favorites.includes(item.id)}
                          className={`rounded-lg p-2 transition ${
                            favorites.includes(item.id)
                              ? 'bg-amber-100 text-amber-600'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500'
                          }`}
                        >
                          <Star className="h-4 w-4" fill={favorites.includes(item.id) ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDefaultTemplate(item.id)}
                          aria-pressed={defaultId === item.id}
                          title="Jadikan template default saat halaman dibuka"
                          aria-label={`Jadikan ${item.name} template default`}
                          className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                            defaultId === item.id
                              ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                              : 'text-slate-500 ring-1 ring-slate-200 hover:text-brand-700'
                          }`}
                        >
                          {defaultId === item.id ? 'Default' : 'Default?'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleHidden(item.id)}
                          title="Sembunyikan dari galeri"
                          aria-label={`Sembunyikan ${item.name} dari galeri`}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                        >
                          <EyeOff className="h-4 w-4" />
                        </button>
                        {isActive && <span className="text-[11px] font-semibold text-brand-700">Sedang dipakai</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid items-start gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading font-semibold text-slate-900">Designer — {spec.name}</h2>
                <button
                  type="button"
                  onClick={() => toggleFavorite(spec.id)}
                  aria-label="Favoritkan template ini"
                  title="Favoritkan"
                  aria-pressed={favorites.includes(spec.id)}
                  className={`rounded-lg p-2 transition ${
                    favorites.includes(spec.id) ? 'bg-amber-100 text-amber-600' : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500'
                  }`}
                >
                  <Star className="h-4 w-4" fill={favorites.includes(spec.id) ? 'currentColor' : 'none'} />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {CATEGORY_LABELS[spec.category]} · Tema {theme.label} · {spec.widthMm} × {spec.heightMm} mm
              </p>

              <div className="mt-3 flex gap-1 rounded-full bg-slate-100 p-1" role="tablist" aria-label="Sumber data">
                {(
                  [
                    ['manual', 'Manual'],
                    ['siswa', 'Otomatis: Siswa'],
                    ['guru', 'Otomatis: Guru']
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={mode === value}
                    onClick={() => setMode(value)}
                    className={`flex-1 rounded-full px-2 py-1.5 text-xs font-semibold transition ${
                      mode === value
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                        : 'text-slate-600 hover:text-brand-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-3 space-y-3">
                {mode === 'siswa' && (
                  <Field label="Siswa (dari database)">
                    <SelectInput value={selectedStudent?.id ?? ''} onChange={(event) => setStudentId(event.target.value)}>
                      {activeStudents.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.full_name} — {data.classes.find((c) => c.id === student.class_id)?.name ?? 'tanpa kelas'}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                )}
                {mode === 'guru' && (
                  <Field label="Guru (dari database)">
                    <SelectInput value={selectedTeacher?.id ?? ''} onChange={(event) => setTeacherId(event.target.value)}>
                      {(data.teachers ?? []).map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.full_name} — {teacher.email ?? ''}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                )}
                {field('Nama sekolah / lembaga', studioData.org, (v) => patchData({ org: v }))}
                {field('Judul / jenis dokumen', studioData.title, (v) => patchData({ title: v }))}
                {mode === 'manual' && (
                  <>
                    {field('Nama', studioData.name, (v) => patchData({ name: v }))}
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <Field label="Label nomor">
                        <SelectInput value={studioData.idLabel} onChange={(event) => patchData({ idLabel: event.target.value })}>
                          <option>NIS</option>
                          <option>NISN</option>
                          <option>NIPD</option>
                          <option>NIPD</option>
                          <option>NUPTK</option>
                          <option>NIK</option>
                          <option>Nomor</option>
                        </SelectInput>
                      </Field>
                      {field('Nomor identitas', studioData.idNumber, (v) => patchData({ idNumber: v }))}
                    </div>
                    {field('Kelas / jabatan', studioData.subInfo, (v) => patchData({ subInfo: v }))}
                    {field('Isi QR/barcode (token)', studioData.qrValue, (v) => patchData({ qrValue: v }), 'Kosongkan bila tanpa kode')}
                  </>
                )}
                {field('Keterangan / paragraf bawah', studioData.footer, (v) => patchData({ footer: v }))}
                {field('Masa berlaku', studioData.validUntil, (v) => patchData({ validUntil: v }), 'cth. 31 Desember 2026')}
                {field('Nomor dokumen', studioData.number, (v) => patchData({ number: v }), 'cth. 421/12/2026')}
                <div className="grid grid-cols-2 gap-2">
                  {field('Penandatangan', studioData.signerName, (v) => patchData({ signerName: v }))}
                  {field('Jabatan penandatangan', studioData.signerTitle, (v) => patchData({ signerTitle: v }))}
                </div>
                <Field label="Foto (opsional)">
                  <div className="flex flex-wrap items-center gap-2">
                    <input ref={photoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhoto} aria-label="Pilih foto" />
                    <Button variant="secondary" onClick={() => photoRef.current?.click()}>
                      <ImagePlus className="h-4 w-4" aria-hidden /> Pilih foto
                    </Button>
                    {studioData.photoUrl && mode === 'manual' && (
                      <Button variant="secondary" onClick={() => patchData({ photoUrl: null })}>
                        Hapus foto
                      </Button>
                    )}
                  </div>
                </Field>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">Tema & ukuran</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Tema">
                      <SelectInput
                        value={spec.themeId}
                        onChange={(event) => setSpec((prev) => ({ ...prev, themeId: event.target.value }))}
                      >
                        {Object.values(STUDIO_THEMES).map((themeItem) => (
                          <option key={themeItem.id} value={themeItem.id}>
                            {themeItem.label}
                          </option>
                        ))}
                      </SelectInput>
                    </Field>
                    <Field label="Orientasi">
                      <SelectInput
                        value={spec.widthMm >= spec.heightMm ? 'landscape' : 'portrait'}
                        onChange={(event) =>
                          setSpec((prev) =>
                            event.target.value === 'landscape'
                              ? { ...prev, widthMm: Math.max(prev.widthMm, prev.heightMm), heightMm: Math.min(prev.widthMm, prev.heightMm) }
                              : { ...prev, widthMm: Math.min(prev.widthMm, prev.heightMm), heightMm: Math.max(prev.widthMm, prev.heightMm) }
                          )
                        }
                      >
                        <option value="landscape">Lanskap</option>
                        <option value="portrait">Potret</option>
                      </SelectInput>
                    </Field>
                    <Field label="Lebar (mm)">
                      <TextInput
                        type="number"
                        min={20}
                        max={420}
                        step={0.1}
                        value={spec.widthMm}
                        onChange={(event) => {
                          const v = Number(event.target.value);
                          if (Number.isFinite(v)) setSpec((prev) => ({ ...prev, widthMm: v }));
                        }}
                      />
                    </Field>
                    <Field label="Tinggi (mm)">
                      <TextInput
                        type="number"
                        min={15}
                        max={420}
                        step={0.1}
                        value={spec.heightMm}
                        onChange={(event) => {
                          const v = Number(event.target.value);
                          if (Number.isFinite(v)) setSpec((prev) => ({ ...prev, heightMm: v }));
                        }}
                      />
                    </Field>
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">Latar, perataan & ikon</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Latar">
                      <SelectInput
                        value={overrides.backgroundMode}
                        onChange={(event) =>
                          setOverrides((prev) => ({ ...prev, backgroundMode: event.target.value as typeof prev.backgroundMode }))
                        }
                      >
                        <option value="theme">Tema</option>
                        <option value="white">Putih polos</option>
                        <option value="transparent">Transparan</option>
                      </SelectInput>
                    </Field>
                    <Field label="Perataan teks">
                      <SelectInput
                        value={overrides.textAlign}
                        onChange={(event) =>
                          setOverrides((prev) => ({ ...prev, textAlign: event.target.value as typeof prev.textAlign }))
                        }
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </SelectInput>
                    </Field>
                    <Field label="Ikon dekorasi">
                      <SelectInput
                        value={overrides.icon ?? ''}
                        onChange={(event) => setOverrides((prev) => ({ ...prev, icon: event.target.value || null }))}
                      >
                        <option value="">Tanpa ikon</option>
                        <option value="star">Bintang</option>
                        <option value="book">Buku</option>
                        <option value="cap">Toga</option>
                        <option value="shield">Perisai</option>
                        <option value="sparkles">Kilau</option>
                      </SelectInput>
                    </Field>
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">Cetak</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Jumlah salinan">
                      <TextInput
                        type="number"
                        min={1}
                        max={200}
                        value={copies}
                        onChange={(event) => setCopies(Math.max(1, Math.min(200, Number(event.target.value) || 1)))}
                      />
                    </Field>
                    <Field label="Layout lembar">
                      <SelectInput value={printLayout} onChange={(event) => setPrintLayout(event.target.value as 'exact' | 'grid')}>
                        <option value="exact">Ukuran asli dokumen</option>
                        <option value="grid">Grid di kertas A4/F4</option>
                      </SelectInput>
                    </Field>
                  </div>
                  {printLayout === 'grid' && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Field label="Kertas">
                        <SelectInput value={paperId} onChange={(event) => setPaperId(event.target.value)}>
                          {STUDIO_PAPER_SIZES.map((paper) => (
                            <option key={paper.id} value={paper.id}>
                              {paper.label}
                            </option>
                          ))}
                        <option value="custom">Custom…</option>
                        </SelectInput>
                      </Field>
                    {paperId === 'custom' && (
                      <>
                        <Field label="Lebar kertas (mm)">
                          <TextInput type="number" min={50} max={600} value={paperW} onChange={(event) => setPaperW(Math.max(50, Number(event.target.value) || 210))} />
                        </Field>
                        <Field label="Tinggi kertas (mm)">
                          <TextInput type="number" min={50} max={600} value={paperH} onChange={(event) => setPaperH(Math.max(50, Number(event.target.value) || 297))} />
                        </Field>
                      </>
                    )}
                      <label className="flex items-end gap-2 pb-2 text-sm text-slate-700">
                        <input type="checkbox" checked={cutMarks} onChange={(e) => setCutMarks(e.target.checked)} className="h-4 w-4 accent-brand-700" />
                        Garis potong
                      </label>
                    </div>
                  )}
                </div>
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap gap-2">
                    <div className="min-w-[160px] flex-1">
                      <TextInput
                        value={saveName}
                        onChange={(event) => setSaveName(event.target.value)}
                        placeholder="Nama template saya…"
                        aria-label="Nama template saya"
                        maxLength={60}
                      />
                    </div>
                    <Button variant="secondary" onClick={saveMyTemplate}>
                      Simpan template
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input ref={importRef} type="file" accept="application/json" className="hidden" onChange={handleImport} aria-label="Impor konfigurasi" />
                    <Button variant="secondary" onClick={() => importRef.current?.click()}>
                      <Upload className="h-4 w-4" aria-hidden /> Impor JSON
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <div id="studio-preview" className="min-w-0 scroll-mt-24 xl:sticky xl:top-24">
            <Card
              className={`min-w-0 transition-shadow duration-300 ${
                previewPulse ? 'shadow-glow ring-4 ring-brand-400/60' : ''
              }`}
            >
              <h2 className="font-heading font-semibold text-slate-900">Pratinjau — {spec.name}</h2>
              <p className="mt-1 text-sm text-slate-500">
                Ukuran asli {spec.widthMm} × {spec.heightMm} mm · tema {theme.label}. Perubahan langsung terlihat di sini.
              </p>
              <div ref={previewBoxRef} className="mt-3 overflow-x-auto rounded-2xl bg-brand-900 bg-blueprint p-4 ring-1 ring-white/10">
                <div
                  className="relative mx-auto"
                  style={{
                    width: spec.widthMm * BASE * previewScale,
                    height: spec.heightMm * BASE * previewScale
                  }}
                >
                  <div
                    className="absolute top-0 left-0 origin-top-left shadow-lg"
                    style={{ transform: `scale(${previewScale})` }}
                  >
                    <StudioTemplatePreview spec={spec} data={effectiveData} theme={theme} overrides={overrides} />
                  </div>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Button variant="secondary" onClick={() => void exportImage('png')}>
                  PNG
                </Button>
                <Button variant="secondary" onClick={() => void exportImage('jpeg')}>
                  JPG
                </Button>
                <Button variant="secondary" onClick={() => void exportImage('svg')}>
                  SVG
                </Button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                PDF tersedia lewat dialog cetak browser (“Simpan sebagai PDF”) dengan ukuran halaman mengikuti template/{paperId.toUpperCase()}.
              </p>
            </Card>
            </div>
          </div>

          <Card>
            <h2 className="font-heading font-semibold text-slate-900">Template Saya</h2>
            <p className="mt-1 text-sm text-slate-500">
              Template buatan Anda tersimpan di perangkat ini. Template bawaan tidak berubah saat Anda mengedit salinannya.
            </p>
            {myTemplates.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada template tersimpan. Atur desain lalu klik “Simpan template”.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {myTemplates.map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{entry.name}</p>
                      <p className="text-xs text-slate-500">
                        {CATEGORY_LABELS[entry.spec.category]} · {entry.spec.widthMm}×{entry.spec.heightMm} mm ·{' '}
                        {STUDIO_THEMES[entry.spec.themeId]?.label ?? entry.spec.themeId}
                      </p>
                    </div>
                    <Button variant="secondary" onClick={() => applyMyTemplate(entry)}>
                      Pakai
                    </Button>
                    <Button variant="ghost" onClick={() => duplicateMyTemplate(entry)}>
                      Duplikat
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-rose-700 hover:bg-rose-50"
                      onClick={() => deleteMyTemplate(entry.id)}
                    >
                      Hapus
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {myTemplates.length > 0 && (
              <Button
                variant="secondary"
                className="mt-3"
                onClick={() => downloadJson('e-presensi-studio-templates.json', { app: 'e-presensi-studio', version: 1, templates: myTemplates })}
              >
                <Download className="h-4 w-4" aria-hidden /> Ekspor template saya (JSON)
              </Button>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-sm font-bold text-slate-800">Model Kartu Saya</p>
              <p className="mt-1 text-xs text-slate-500">
                Model yang disimpan dari editor kartu. Kelola dan buka di workspace Kartu QR.
              </p>
              {cardModels.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">Belum ada model kartu tersimpan.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {cardModels.map((model) => (
                    <div key={model.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">{model.name}</p>
                        <p className="text-xs text-slate-500">Model kartu tersimpan</p>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => navigate(`/admin/studio/kartu?model=${encodeURIComponent(model.id)}`)}
                      >
                        Buka di Kartu QR
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => {
                          deleteCardModel(model.id);
                          setCardModels(loadCardModels());
                        }}
                      >
                        Hapus
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
                      {hiddenIds.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-sm font-bold text-slate-800">Template bawaan tersembunyi</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hiddenIds.map((id) => {
                    const item = studioTemplateById(id);
                    return item ? (
                      <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pr-1 pl-3 text-xs font-semibold text-slate-600">
                        {item.name}
                        <button type="button" onClick={() => toggleHidden(id)} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-slate-200 hover:bg-brand-50">
                          Tampilkan
                        </button>
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            )}
            {historyEntries.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-sm font-bold text-slate-800">Riwayat perubahan</p>
                <ul className="mt-2 space-y-1 text-xs text-slate-500">
                  {historyEntries.slice(0, 8).map((entry, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="shrink-0 font-mono">{formatDateTimeJakarta(new Date(entry.at).toISOString())}</span>
                      <span>
                        <b className="text-slate-700">{entry.action}</b> — {entry.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}
      <div ref={exportRef} aria-hidden className="pointer-events-none absolute -left-[10000px] top-0">
        <StudioTemplatePreview spec={spec} data={effectiveData} theme={theme} overrides={overrides} />
      </div>
      <StudioPrintSheet
        spec={spec}
        data={effectiveData}
        copies={copies}
        layout={printLayout}
        paperId={paperId}
        cutMarks={cutMarks}
        overrides={overrides}
        customPaper={paperId === 'custom' ? { widthMm: paperW, heightMm: paperH } : undefined}
      />
    </>
  );
}
