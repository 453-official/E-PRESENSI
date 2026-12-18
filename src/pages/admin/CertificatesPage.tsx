import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { Download, FolderOpen, Minus, Palette, PenTool, Plus, Printer, RotateCcw, Save, Trash2, Type, UserRound } from 'lucide-react';
import { CertificateVisualEditor } from '../../components/CertificateVisualEditor';
import { CertificateModelLibrary } from '../../components/CertificateModelLibrary';
import { BulkCertificateModal } from '../../components/BulkCertificateModal';
import { CertificateSheet, type CertificateSheetProps } from '../../components/CertificateSheet';
import { ensureGoogleFonts } from '../../lib/fontLoader';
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
  TextareaInput,
  TextInput
} from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatDisplayDate } from '../../lib/time';
import { useSchoolSettings } from '../../hooks/useSchoolSettings';
import {
  createCertificate,
  createStudentAchievement,
  deleteCertificate,
  deleteStudentAchievement,
  getCertificateBatches,
  getCertificates,
  getClasses,
  getStudentAchievements,
  getStudents
} from '../../lib/api';
import { recordActivity } from '../../lib/audit';
import {
  fetchSyncedTemplate,
  getSyncedMarker,
  noteSyncedTemplate,
  pushSyncedTemplate,
  shouldApplyRemote
} from '../../lib/templateSync';
import type { CertificateBatch, CertificateRow, StudentAchievementRow } from '../../lib/types';
import {
  CERTIFICATE_PRESETS,
  CERTIFICATE_TEXT_PRESETS,
  CERT_BORDER_DESIGNS,
  CERT_CORNERS,
  CERT_FONTS,
  CERT_LAYOUTS,
  CERT_PATTERNS,
  CERT_SEALS,
  CERT_SIZES,
  certificatePresetPatch,
  loadCertificateTemplate,
  saveCertificateTemplate,
  type CertificatePreset,
  type CertificateSigner,
  type CertificateTemplate,
  formatCertificateNumber,
  normalizeCertificateTemplate
} from '../../lib/certificateTemplate';
import { errorMessage } from '../../lib/supabase';
import { compressDataUrl, imageFileToDataUrl } from '../../lib/cardImage';
import { todayInJakarta } from '../../lib/time';
import { readText, writeText, STORAGE_KEYS } from '../../lib/storage';

interface CertSavedTemplate {
  id: string;
  name: string;
  template: CertificateTemplate;
  savedAt: string;
}

const CERT_PANELS = [
  { id: 'penerima', label: 'Penerima', icon: UserRound },
  { id: 'teks', label: 'Teks', icon: Type },
  { id: 'desain', label: 'Desain & TTD', icon: Palette }
] as const;

type CertPanelId = (typeof CERT_PANELS)[number]['id'];

const ACHIEVEMENT_PRESETS = [
  { label: 'Juara umum', value: 'Juara Umum' },
  { label: 'Juara 1', value: 'Juara 1' },
  { label: 'Juara 2', value: 'Juara 2' },
  { label: 'Juara 3', value: 'Juara 3' },
  { label: 'Siswa berprestasi', value: 'Siswa Berprestasi' },
  { label: 'Kehadiran terbaik', value: 'Kehadiran Terbaik' },
  { label: 'Pemenang lomba', value: 'Pemenang Lomba' },
  { label: 'Penghargaan khusus', value: 'Penghargaan Khusus' }
];

function ToggleRow({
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

function CertificatePrintSheet(props: CertificateSheetProps) {
  return createPortal(
    <div className="print-sheet-root">
      <style>{`@page { size: ${CERT_SIZES[props.template.sizeId].widthMm}mm ${CERT_SIZES[props.template.sizeId].heightMm}mm; margin: 0; }`}</style>
      <div className="cert-export-sheet">
        <CertificateSheet {...props} />
      </div>
    </div>,
    document.body
  );
}

function CertificateBatchPrintSheet({ items }: { items: CertificateSheetProps[] }) {
  if (items.length === 0) return null;
  const size = CERT_SIZES[items[0].template.sizeId];
  return createPortal(
    <div className="print-sheet-root">
      <style>{`@page { size: ${size.widthMm}mm ${size.heightMm}mm; margin: 0; }`}</style>
      {items.map((item, index) => (
        <div key={index} style={{ breakAfter: index === items.length - 1 ? 'auto' : 'page' }}>
          <CertificateSheet {...item} />
        </div>
      ))}
    </div>,
    document.body
  );
}

export function CertificatesPage() {
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [students, classes] = await Promise.all([getStudents(), getClasses()]);
    const certificates = await getCertificates().catch(() => [] as CertificateRow[]);
    const certificateBatches = await getCertificateBatches().catch(() => [] as CertificateBatch[]);
    const achievements = await getStudentAchievements().catch(() => [] as StudentAchievementRow[]);
    return { students, classes, certificates, certificateBatches, achievements };
  }, []);
  const { schoolName, logoUrl, settings } = useSchoolSettings();

  const [template, setTemplate] = useState<CertificateTemplate>(loadCertificateTemplate);
  const templateRef = useRef(template);
  templateRef.current = template;
  const [fontTick, setFontTick] = useState(0);
  const update = useCallback((patch: Partial<CertificateTemplate>) => {
    setTemplate((current) => saveCertificateTemplate({ ...current, ...patch }));
  }, []);
  const reset = useCallback(() => {
    setTemplate(saveCertificateTemplate(undefined));
  }, []);

  // Font piagam dimuat sesuai pilihan (Playfair/Caveat), bukan sejak awal.
  useEffect(() => {
    const font =
      template.fontKey === 'serifElegan'
        ? 'playfair'
        : template.fontKey === 'tulisTangan'
          ? 'caveat'
          : template.fontKey === 'sansModern'
            ? 'jakarta'
            : 'georgia';
    ensureGoogleFonts([font]);
    void document.fonts?.ready.then(() => setFontTick((tick) => tick + 1));
  }, [template.fontKey]);

  // Pembersihan sekali jalan: gambar tanda tangan/logo lama yang besar dikompresi.
  useEffect(() => {
    let alive = true;
    void (async () => {
      const base = template;
      const patch: Partial<CertificateTemplate> = {};
      const THRESHOLD = 900_000;
      if (base.signatureImageDataUrl && base.signatureImageDataUrl.length > THRESHOLD) {
        const compressed = await compressDataUrl(base.signatureImageDataUrl, { maxEdge: 800 });
        if (compressed !== base.signatureImageDataUrl) patch.signatureImageDataUrl = compressed;
      }
      let signersChanged = false;
      const nextSigners = await Promise.all(
        (base.signers ?? []).map(async (signer) => {
          if (signer.imageDataUrl && signer.imageDataUrl.length > THRESHOLD) {
            const compressed = await compressDataUrl(signer.imageDataUrl, { maxEdge: 800 });
            if (compressed !== signer.imageDataUrl) {
              signersChanged = true;
              return { ...signer, imageDataUrl: compressed };
            }
          }
          return signer;
        })
      );
      if (signersChanged) patch.signers = nextSigners;
      let logosChanged = false;
      const nextLogos = await Promise.all(
        (base.extraLogos ?? []).map(async (logo) => {
          if (logo.dataUrl.length > THRESHOLD) {
            const compressed = await compressDataUrl(logo.dataUrl, { maxEdge: 512 });
            if (compressed !== logo.dataUrl) {
              logosChanged = true;
              return { ...logo, dataUrl: compressed };
            }
          }
          return logo;
        })
      );
      if (logosChanged) patch.extraLogos = nextLogos;
      if (alive && templateRef.current === base && Object.keys(patch).length > 0) update(patch);
    })();
    return () => {
      alive = false;
    };
    // Hanya sekali saat template pertama dimuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [studentId, setStudentId] = useState('');
  const [achievementText, setAchievementText] = useState('Juara Umum');
  const [certNumber, setCertNumber] = useState('');
  const [certDate, setCertDate] = useState(todayInJakarta());
  const [achTitle, setAchTitle] = useState('');
  const [achIssuer, setAchIssuer] = useState('');
  const [achLevel, setAchLevel] = useState('sekolah');
  const [achDate, setAchDate] = useState(todayInJakarta());
  const [achDesc, setAchDesc] = useState('');
  const [savingAch, setSavingAch] = useState(false);
  const [sigError, setSigError] = useState<string | null>(null);
  const [certPresetPick, setCertPresetPick] = useState('');
  const [savedName, setSavedName] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<CertSavedTemplate[]>(() => {
    try {
      const raw = readText(STORAGE_KEYS.certSavedTemplates);
      return raw ? (JSON.parse(raw) as CertSavedTemplate[]) : [];
    } catch {
      return [];
    }
  });
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultBatchFilter, setVaultBatchFilter] = useState('');
  const [savingVault, setSavingVault] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [batchPrinting, setBatchPrinting] = useState(false);
  const [batchItems, setBatchItems] = useState<CertificateSheetProps[]>([]);

  useEffect(() => {
    const clear = () => setBatchPrinting(false);
    window.addEventListener('afterprint', clear);
    return () => window.removeEventListener('afterprint', clear);
  }, []);

  const printClassCertificates = () => {
    if (!student?.class_id) return;
    const classmates = (data?.students ?? []).filter((s) => s.is_active && s.class_id === student.class_id);
    if (classmates.length === 0) return;
    const baseNumber = data?.certificates.length ?? 0;
    setBatchItems(
      classmates.map((s, i) => ({
        template,
        schoolName,
        logoUrl,
        student: s,
        classNameLabel: data?.classes.find((c) => c.id === s.class_id)?.name ?? classNameLabel,
        achievement: achievementText,
        certNumber: formatCertificateNumber(template, baseNumber + i + 1, certDate),
        certDate
      }))
    );
    setBatchPrinting(true);
    window.setTimeout(() => window.print(), 180);
  };
  const [vaultMsg, setVaultMsg] = useState<string | null>(null);
  const [panel, setPanel] = useState<CertPanelId>('penerima');
  const [certEditorOpen, setCertEditorOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [certZoom, setCertZoom] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 1280
      ? Math.min(1, Math.max(0.28, (window.innerWidth - 48) / 1150))
      : 1
  );
  const extraLogoRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const activeStudents = useMemo(() => (data?.students ?? []).filter((student) => student.is_active), [data]);

  useEffect(() => {
    if (!studentId && activeStudents.length > 0) setStudentId(activeStudents[0].id);
  }, [activeStudents, studentId]);

  const student = activeStudents.find((item) => item.id === studentId) ?? activeStudents[0] ?? null;
  const classNameLabel = student
    ? (data?.classes.find((item) => item.id === student.class_id)?.name ?? '')
    : '';

  const selectedCertPreset = CERTIFICATE_PRESETS.find((preset) => preset.id === certPresetPick) ?? null;

  const persistSavedTemplates = (next: CertSavedTemplate[]) => {
    setSavedTemplates(next);
    writeText(STORAGE_KEYS.certSavedTemplates, JSON.stringify(next));
  };

  const saveAsTemplate = () => {
    const name = savedName.trim() || `Model ${savedTemplates.length + 1}`;
    const next: CertSavedTemplate[] = [
      {
        id: `simpan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        template,
        savedAt: new Date().toISOString()
      },
      ...savedTemplates
    ].slice(0, 30);
    persistSavedTemplates(next);
    setSavedName('');
  };

  const applySavedTemplate = (saved: CertSavedTemplate) => {
    setCertPresetPick('');
    update(saved.template);
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const deleteSavedTemplate = (id: string) =>
    persistSavedTemplates(savedTemplates.filter((item) => item.id !== id));

  const applyCertPreset = (preset: CertificatePreset) => {
    setCertPresetPick(preset.id);
    update(certificatePresetPatch(template, preset));
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const pickPanel = (id: CertPanelId) => {
    setPanel(id);
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      requestAnimationFrame(() =>
        document.getElementById('cert-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      );
    }
  };

  const firstCertSyncRef = useRef(true);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const remote = await fetchSyncedTemplate('certificate');
      if (!alive || !remote || !shouldApplyRemote(getSyncedMarker('certificate'), remote.updatedAt)) return;
      const remoteTemplate = normalizeCertificateTemplate(remote.payload as Partial<CertificateTemplate>);
      if (JSON.stringify(remoteTemplate) !== JSON.stringify(template)) update(remoteTemplate);
      noteSyncedTemplate('certificate', remoteTemplate, remote.updatedAt);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (firstCertSyncRef.current) {
      firstCertSyncRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void pushSyncedTemplate('certificate', template);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [template]);

  const updateSigner = (id: string, patch: Partial<CertificateSigner>) => {
    update({ signers: template.signers.map((signer) => (signer.id === id ? { ...signer, ...patch } : signer)) });
  };

  const addSigner = () => {
    if (template.signers.length >= 6) {
      setSigError('Maksimal 6 penandatangan.');
      return;
    }
    setSigError(null);
    update({
      signers: [
        ...template.signers,
        {
          id: `signer-${Date.now()}`,
          name: 'Panitia',
          title: 'Panitia Penyelenggara',
          mode: 'qr',
          imageDataUrl: null
        }
      ]
    });
  };

  const studentAchievements = (data?.achievements ?? []).filter((item) => item.student_id === student?.id);

  const applyAchievement = (achievement: StudentAchievementRow) => {
    setAchievementText(
      achievement.description ? `${achievement.title} — ${achievement.description}` : achievement.title
    );
    setCertDate(achievement.achieved_on);
  };

  const saveAchievement = async () => {
    if (!student || !achTitle.trim()) return;
    setSigError(null);
    setSavingAch(true);
    try {
      await createStudentAchievement({
        student_id: student.id,
        title: achTitle.trim(),
        description: achDesc.trim(),
        level: achLevel,
        issuer: achIssuer.trim(),
        achieved_on: achDate
      });
      setVaultMsg(`Prestasi "${achTitle.trim()}" tersimpan untuk ${student.full_name}.`);
      setAchTitle('');
      setAchDesc('');
      setAchIssuer('');
      reload();
    } catch (caught) {
      setSigError(errorMessage(caught));
    } finally {
      setSavingAch(false);
    }
  };

  const removeAchievement = async (achievement: StudentAchievementRow) => {
    setSigError(null);
    try {
      await deleteStudentAchievement(achievement.id);
      reload();
    } catch (caught) {
      setSigError(errorMessage(caught));
    }
  };

  const handleSignerImage = (signerId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSigError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setSigError('Format tanda tangan harus PNG, JPG, atau WebP. PNG transparan paling baik.');
      return;
    }
    if (file.size > 1_500_000) {
      setSigError('Berkas tanda tangan terlalu besar (maksimal 1,5 MB).');
      return;
    }
    void imageFileToDataUrl(file, { maxEdge: 800 })
      .then((dataUrl) => updateSigner(signerId, { imageDataUrl: dataUrl }))
      .catch((caught) => setSigError(errorMessage(caught)));
  };

  const handleExtraLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSigError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setSigError('Format logo harus PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 1_500_000) {
      setSigError('Berkas logo terlalu besar (maksimal 1,5 MB).');
      return;
    }
    void imageFileToDataUrl(file, { maxEdge: 512 })
      .then((dataUrl) =>
        update({ extraLogos: [...template.extraLogos, { id: `logo-${Date.now()}`, dataUrl, sizeMm: 14 }] })
      )
      .catch((caught) => setSigError(errorMessage(caught)));
  };

  const generateCertNumber = () => formatCertificateNumber(template, (data?.certificates.length ?? 0) + 1, certDate);

  const saveToVault = async () => {
    if (!student) return;
    setSigError(null);
    setVaultMsg(null);
    setSavingVault(true);
    try {
      const number = certNumber.trim() || generateCertNumber();
      setCertNumber(number);
      await createCertificate({
        student_id: student.id,
        number,
        achievement: achievementText,
        issued_on: certDate,
        payload: { template, classNameLabel }
      });
      void recordActivity('sertifikat-disimpan', number);
      setVaultMsg(`Piagam ${number} tersimpan di brankas untuk ${student.full_name}.`);
      reload();
    } catch (caught) {
      setSigError(errorMessage(caught));
    } finally {
      setSavingVault(false);
    }
  };

  const openFromVault = (record: CertificateRow) => {
    setStudentId(record.student_id);
    setAchievementText(record.achievement);
    setCertNumber(record.number);
    setCertDate(record.issued_on);
    const saved = record.payload?.template as Partial<CertificateTemplate> | undefined;
    if (saved) setTemplate(saveCertificateTemplate(saved));
    setVaultOpen(false);
    setVaultMsg(`Piagam ${record.number || 'tanpa nomor'} dibuka dari brankas.`);
  };

  const deleteFromVault = async (record: CertificateRow) => {
    setSigError(null);
    try {
      await deleteCertificate(record.id);
      reload();
    } catch (caught) {
      setSigError(errorMessage(caught));
    }
  };

  /** Ekspor piagam ke PDF/PNG dengan ukuran kertas persis seperti pratinjau. */
  const exportCertificate = async (mode: 'pdf' | 'png') => {
    if (!student || exporting) return;
    setExporting(mode);
    setSigError(null);
    document.body.classList.add('pdf-exporting');
    try {
      await new Promise((resolve) => setTimeout(resolve, 120));
      const el = document.querySelector<HTMLElement>('.cert-export-sheet');
      if (!el) throw new Error('Lembar piagam belum siap. Coba lagi.');
      const size = CERT_SIZES[template.sizeId] ?? CERT_SIZES['a4-landscape'];
      const safeName = (student.full_name || 'siswa').replace(/[^\w-]+/g, '-');
      if (mode === 'png') {
        const { toPng } = await import('html-to-image');
        const dataUrl = await toPng(el, { pixelRatio: 3, backgroundColor: '#ffffff' });
        const anchor = document.createElement('a');
        anchor.href = dataUrl;
        anchor.download = `piagam-${safeName}.png`;
        anchor.click();
      } else {
        const { toJpeg } = await import('html-to-image');
        const { jsPDF } = await import('jspdf');
        const img = await toJpeg(el, { pixelRatio: 2.5, quality: 0.95, backgroundColor: '#ffffff' });
        const pdf = new jsPDF({
          orientation: size.widthMm >= size.heightMm ? 'landscape' : 'portrait',
          unit: 'mm',
          format: [size.widthMm, size.heightMm]
        });
        pdf.addImage(img, 'JPEG', 0, 0, size.widthMm, size.heightMm);
        pdf.save(`piagam-${safeName}.pdf`);
      }
    } catch (caught) {
      setSigError(errorMessage(caught));
    } finally {
      document.body.classList.remove('pdf-exporting');
      setExporting(null);
    }
  };

  const sheetProps: CertificateSheetProps | null = student
    ? {
        template,
        schoolName,
        logoUrl,
        foundationName: settings?.foundation_name ?? '',
        address: settings?.address ?? '',
        student,
        classNameLabel,
        achievement: achievementText,
        certNumber,
        certDate
      }
    : null;

  return (
    <>
      <PageHeader
        title="Sertifikat & Piagam"
        subtitle="Buat piagam penghargaan A4 lanskap per siswa lengkap dengan logo sekolah dan tanda tangan."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setBulkOpen(true)} disabled={!data || !student}>
              <Printer className="h-4 w-4" aria-hidden /> Massal
            </Button>
            <Button variant="secondary" onClick={() => setVaultOpen(true)} disabled={!data}>
              <FolderOpen className="h-4 w-4" aria-hidden /> Brankas{data ? ` (${data.certificates.length})` : ''}
            </Button>
            <Button variant="secondary" onClick={() => void saveToVault()} loading={savingVault} disabled={!student}>
              <Save className="h-4 w-4" aria-hidden /> Simpan ke brankas
            </Button>
            <Button variant="secondary" onClick={printClassCertificates} disabled={!student?.class_id}>
              Cetak Sekelas
            </Button>
            <Button variant="secondary" onClick={() => void exportCertificate('pdf')} loading={exporting === 'pdf'} disabled={!student || exporting !== null}>
              <Download className="h-4 w-4" aria-hidden /> PDF
            </Button>
            <Button variant="secondary" onClick={() => void exportCertificate('png')} loading={exporting === 'png'} disabled={!student || exporting !== null}>
              <Download className="h-4 w-4" aria-hidden /> PNG
            </Button>
            <Button onClick={() => window.print()} disabled={!student}>
              <Printer className="h-4 w-4" aria-hidden /> Cetak piagam
            </Button>
          </div>
        }
      />
      <ErrorBanner message={error ?? sigError} />
      {vaultMsg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {vaultMsg}
        </div>
      )}
      {loading && <LoadingState />}
      {!loading && data && activeStudents.length === 0 && (
        <EmptyState title="Belum ada siswa aktif" description="Tambahkan siswa di Data Induk → Siswa terlebih dulu." />
      )}
      {!loading && data && activeStudents.length > 0 && sheetProps && (
        <div className="grid items-start gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div id="cert-panel" className="order-2 min-w-0 space-y-5 scroll-mt-20 xl:order-1 xl:scroll-mt-6">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">Jenis piagam</h2>
                <Badge tone="info">{CERTIFICATE_PRESETS.length} model</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Pilih jenis piagam di sini; warna, bingkai, font, orientasi, dan komposisi ikut menyesuaikan.
              </p>
              <div className="mt-3">
                <CertificateModelLibrary selectedId={certPresetPick} onSelect={applyCertPreset} />
                {selectedCertPreset && <p className="mt-2 text-xs text-slate-500">{selectedCertPreset.description}</p>}
              </div>
              <details className="mt-3 rounded-2xl border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-700">
                  Model saya ({savedTemplates.length})
                </summary>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <TextInput
                    value={savedName}
                    onChange={(event) => setSavedName(event.target.value)}
                    placeholder="Nama model…"
                    aria-label="Nama model yang disimpan"
                    className="max-w-52"
                  />
                  <Button variant="secondary" onClick={saveAsTemplate}>
                    <Save className="h-4 w-4" aria-hidden /> Simpan desain ini
                  </Button>
                </div>
                <ul className="mt-2 space-y-1">
                  {savedTemplates.length === 0 ? (
                    <li className="text-xs text-slate-500">
                      Belum ada model tersimpan. Desain saat ini bisa disimpan untuk dipakai lagi.
                    </li>
                  ) : (
                    savedTemplates.map((saved) => (
                      <li key={saved.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs">
                        <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{saved.name}</span>
                        <button
                          type="button"
                          onClick={() => applySavedTemplate(saved)}
                          className="rounded-md px-2 py-1 font-semibold text-brand-700 hover:bg-brand-50"
                        >
                          Pakai
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedTemplate(saved.id)}
                          aria-label={`Hapus model ${saved.name}`}
                          className="rounded-md p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </details>
            </Card>

            <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Menu editor sertifikat">
              {CERT_PANELS.map((item) => {
                const Icon = item.icon;
                const active = panel === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={item.label}
                    title={item.label}
                    onClick={() => pickPanel(item.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[11px] font-semibold transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
                        : 'bg-white/85 text-slate-600 ring-1 ring-slate-200 hover:-translate-y-0.5 hover:text-brand-800 hover:shadow-card hover:ring-brand-300'
                    }`}
                  >
                    <Icon className="h-6 w-6" aria-hidden />
                    <span className={active ? 'block' : 'hidden'}>{item.label}</span>
                  </button>
                );
              })}
            </div>
            {panel === 'penerima' && (
            <Card>
              <h2 className="font-semibold text-slate-900">Penerima & prestasi</h2>
              <div className="mt-3 space-y-4">
                <Field label="Siswa penerima">
                  <SelectInput value={student.id} onChange={(event) => setStudentId(event.target.value)}>
                    {activeStudents.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.full_name} — {data.classes.find((c) => c.id === item.class_id)?.name ?? 'tanpa kelas'}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Nomor sertifikat"
                    hint="Nomor dokumen resmi. Kosong = dibuat otomatis saat disimpan ke brankas."
                  >
                    <div className="flex gap-2">
                      <TextInput
                        value={certNumber}
                        onChange={(event) => setCertNumber(event.target.value)}
                        placeholder="Cth. 001/SMP45-3/XII/2026"
                        maxLength={40}
                        className="min-w-0 flex-1"
                      />
                      <Button type="button" variant="secondary" onClick={() => setCertNumber(generateCertNumber())}>
                        Otomatis
                      </Button>
                    </div>
                  </Field>
                  <div className="grid grid-cols-3 gap-2">
                    <Field label="Awalan nomor">
                      <TextInput
                        value={template.certNumberPrefix ?? ''}
                        onChange={(event) => update({ certNumberPrefix: event.target.value.slice(0, 40) })}
                        placeholder="Kosong = format lama"
                        maxLength={40}
                      />
                    </Field>
                    <Field label="Mulai dari">
                      <TextInput
                        type="number"
                        value={String(template.certNumberStart ?? 1)}
                        onChange={(event) =>
                          update({ certNumberStart: Math.max(0, Math.round(Number(event.target.value) || 0)) })
                        }
                      />
                    </Field>
                    <Field label="Digit">
                      <TextInput
                        type="number"
                        value={String(template.certNumberDigits ?? 3)}
                        onChange={(event) =>
                          update({
                            certNumberDigits: Math.max(0, Math.min(8, Math.round(Number(event.target.value) || 0)))
                          })
                        }
                      />
                    </Field>
                  </div>
                  <p className="text-xs text-slate-500">
                    Nomor otomatis memakai awalan, nomor mulai, dan jumlah digit ini (urutan mengikuti jumlah piagam
                    di brankas). Kosongkan awalan untuk format lama SMP45-3.
                  </p>
                  <Field label="Tanggal terbit">
                    <TextInput type="date" value={certDate} onChange={(event) => setCertDate(event.target.value)} />
                  </Field>
                </div>
                <Field label="Prestasi">
                  <SelectInput
                    value={ACHIEVEMENT_PRESETS.some((preset) => preset.value === achievementText) ? achievementText : ''}
                    onChange={(event) => setAchievementText(event.target.value)}
                  >
                    <option value="" disabled>
                      Pilih cepat…
                    </option>
                    {ACHIEVEMENT_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Teks prestasi" hint="Dipakai pada variabel {achievement} di paragraf piagam.">
                  <TextInput
                    value={achievementText}
                    onChange={(event) => setAchievementText(event.target.value)}
                    maxLength={120}
                  />
                </Field>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">Prestasi tersimpan siswa ini</p>
                  {studentAchievements.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Belum ada prestasi tersimpan. Tambahkan di bawah — sekali klik untuk mengisi piagam.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {studentAchievements.map((achievement) => (
                        <div
                          key={achievement.id}
                          className="flex items-center gap-2 rounded-xl bg-brand-50/70 px-3 py-2 ring-1 ring-brand-100"
                        >
                          <button
                            type="button"
                            className="min-w-0 flex-1 text-left"
                            onClick={() => applyAchievement(achievement)}
                            title="Pakai prestasi ini untuk piagam"
                          >
                            <span className="block truncate text-xs font-semibold text-slate-800">
                              {achievement.title}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">
                              {achievement.issuer || 'Lembaga'} · {achievement.level} · {formatDisplayDate(achievement.achieved_on)}
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label="Hapus prestasi"
                            title="Hapus prestasi"
                            onClick={() => void removeAchievement(achievement)}
                            className="text-xs font-medium text-rose-600 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 space-y-2 rounded-xl border border-dashed border-brand-200 bg-brand-50/50 p-3">
                    <p className="text-xs font-semibold text-slate-700">Tambah prestasi</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Field label="Judul prestasi">
                        <TextInput
                          value={achTitle}
                          onChange={(event) => setAchTitle(event.target.value)}
                          placeholder="Cth. Juara 1 Olimpiade Matematika"
                          maxLength={120}
                        />
                      </Field>
                      <Field label="Lembaga penyelenggara">
                        <TextInput
                          value={achIssuer}
                          onChange={(event) => setAchIssuer(event.target.value)}
                          placeholder="Cth. Dinas Pendidikan"
                          maxLength={120}
                        />
                      </Field>
                      <Field label="Tingkat">
                        <SelectInput value={achLevel} onChange={(event) => setAchLevel(event.target.value)}>
                          <option value="sekolah">Sekolah</option>
                          <option value="kabupaten">Kabupaten/Kota</option>
                          <option value="provinsi">Provinsi</option>
                          <option value="nasional">Nasional</option>
                          <option value="internasional">Internasional</option>
                        </SelectInput>
                      </Field>
                      <Field label="Tanggal prestasi">
                        <TextInput type="date" value={achDate} onChange={(event) => setAchDate(event.target.value)} />
                      </Field>
                    </div>
                    <Field label="Keterangan (opsional)">
                      <TextInput
                        value={achDesc}
                        onChange={(event) => setAchDesc(event.target.value)}
                        placeholder="Cth. Tingkat Kabupaten Lamongan"
                        maxLength={200}
                      />
                    </Field>
                    <Button variant="secondary" onClick={() => void saveAchievement()} loading={savingAch} disabled={!achTitle.trim()}>
                      Simpan prestasi
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
            )}

            {panel === 'teks' && (
            <Card>
              <h2 className="font-semibold text-slate-900">Teks piagam</h2>
              <p className="mt-1 text-xs text-slate-500">
                Variabel: {'{school}'}, {'{name}'}, {'{nis}'}, {'{nisn}'}, {'{class}'}, {'{achievement}'},{' '}
                {'{number}'}, {'{date}'}, {'{signer}'}
              </p>
              <div className="mt-3 space-y-4">
                <Field label="Judul piagam">
                  <TextInput value={template.titleText} onChange={(event) => update({ titleText: event.target.value })} />
                </Field>
                <Field label="Baris di atas nama">
                  <TextInput
                    value={template.subtitleText}
                    onChange={(event) => update({ subtitleText: event.target.value })}
                  />
                </Field>
                <Field label="Contoh kalimat resmi" hint="Mengisi judul, baris pembuka, dan paragraf isi; tetap bisa diedit bebas.">
                  <SelectInput
                    value=""
                    onChange={(event) => {
                      const preset = CERTIFICATE_TEXT_PRESETS.find((item) => item.id === event.target.value);
                      if (!preset) return;
                      update({
                        ...(preset.title ? { titleText: preset.title } : {}),
                        ...(preset.subtitle ? { subtitleText: preset.subtitle } : {}),
                        bodyText: preset.bodyText
                      });
                    }}
                  >
                    <option value="">Pilih contoh…</option>
                    {CERTIFICATE_TEXT_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Paragraf isi piagam">
                  <TextareaInput
                    rows={3}
                    value={template.bodyText}
                    onChange={(event) => update({ bodyText: event.target.value })}
                  />
                </Field>
                <Field label="Penutup (tempat & tanggal)" hint="Contoh: {school}, {date}">
                  <TextInput
                    value={template.closingText}
                    onChange={(event) => update({ closingText: event.target.value })}
                  />
                </Field>
              </div>
            </Card>
            )}

            {panel === 'desain' && (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold text-slate-900">Desain & tanda tangan</h2>
                <Button variant="secondary" onClick={reset}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> Kembalikan bawaan
                </Button>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field label="Jenis latar">
                  <SelectInput
                    value={template.backgroundStyle}
                    onChange={(event) =>
                      update({ backgroundStyle: event.target.value as typeof template.backgroundStyle })
                    }
                  >
                    <option value="solid">Polos</option>
                    <option value="gradient">Gradasi dua warna</option>
                  </SelectInput>
                </Field>
                <Field label="Gaya bingkai">
                  <SelectInput
                    value={template.borderStyle}
                    onChange={(event) => update({ borderStyle: event.target.value as typeof template.borderStyle })}
                  >
                    <option value="double">Ganda</option>
                    <option value="single">Tunggal</option>
                    <option value="none">Tanpa bingkai</option>
                  </SelectInput>
                </Field>
                <Field label="Bingkai tambahan" hint="Dikombinasikan dengan gaya bingkai di atas.">
                  <SelectInput
                    value={template.borderDesign}
                    onChange={(event) =>
                      update({ borderDesign: event.target.value as typeof template.borderDesign })
                    }
                  >
                    {CERT_BORDER_DESIGNS.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Mode kop sekolah">
                  <SelectInput
                    value={template.kopMode}
                    onChange={(event) => update({ kopMode: event.target.value as typeof template.kopMode })}
                  >
                    <option value="lengkap">Formal lengkap (yayasan, sekolah, alamat)</option>
                    <option value="sederhana">Sederhana (logo & nama sekolah)</option>
                    <option value="tanpa">Tanpa kop</option>
                  </SelectInput>
                </Field>
                <NumberField
                  label="Margin cetak"
                  unit="mm"
                  min={6}
                  max={30}
                  value={template.marginMm}
                  onChange={(marginMm) => update({ marginMm })}
                />
                <Field label="Pola latar">
                  <SelectInput
                    value={template.backgroundPattern}
                    onChange={(event) =>
                      update({ backgroundPattern: event.target.value as typeof template.backgroundPattern })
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
                    onChange={(event) => update({ cornerStyle: event.target.value as typeof template.cornerStyle })}
                  >
                    {CERT_CORNERS.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Emblem watermark">
                  <SelectInput
                    value={template.sealStyle}
                    onChange={(event) => update({ sealStyle: event.target.value as typeof template.sealStyle })}
                  >
                    {CERT_SEALS.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Komposisi cepat" hint="Mengganti posisi blok tanpa mengubah teks.">
                  <SelectInput
                    value=""
                    onChange={(event) => {
                      const layout = CERT_LAYOUTS.find((item) => item.id === event.target.value);
                      if (layout) update({ blockTransforms: layout.transforms });
                    }}
                  >
                    <option value="">Pilih komposisi…</option>
                    {CERT_LAYOUTS.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </SelectInput>
                </Field>
                <ColorField
                  label="Warna latar utama"
                  value={template.backgroundColor}
                  onChange={(backgroundColor) => update({ backgroundColor })}
                />
                {template.backgroundStyle === 'gradient' && (
                  <ColorField
                    label="Warna latar akhir"
                    value={template.backgroundGradientTo}
                    onChange={(backgroundGradientTo) => update({ backgroundGradientTo })}
                  />
                )}
                <ColorField
                  label="Warna bingkai & judul"
                  value={template.borderColor}
                  onChange={(borderColor) => update({ borderColor })}
                />
                <NumberField
                  label="Ketebalan bingkai"
                  unit="px"
                  min={0}
                  max={8}
                  value={template.borderWidth}
                  onChange={(borderWidth) => update({ borderWidth })}
                />
                <Field label="Font piagam">
                  <SelectInput
                    value={template.fontKey}
                    onChange={(event) => update({ fontKey: event.target.value as typeof template.fontKey })}
                  >
                    {Object.entries(CERT_FONTS).map(([key, font]) => (
                      <option key={key} value={key}>
                        {font.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Orientasi sertifikat">
                  <SelectInput
                    value={template.orientation}
                    onChange={(event) =>
                      update({
                        orientation: event.target.value as typeof template.orientation,
                        sizeId: event.target.value === 'landscape' ? 'a4-landscape' : 'a4-portrait'
                      })
                    }
                  >
                    <option value="landscape">Lanskap (horizontal)</option>
                    <option value="portrait">Potret (vertikal)</option>
                  </SelectInput>
                </Field>
                <Field label="Ukuran sertifikat">
                  <SelectInput
                    value={template.sizeId}
                    onChange={(event) => {
                      const sizeId = event.target.value as typeof template.sizeId;
                      const dims = CERT_SIZES[sizeId];
                      update({ sizeId, orientation: dims.widthMm >= dims.heightMm ? 'landscape' : 'portrait' });
                    }}
                  >
                    {Object.entries(CERT_SIZES).map(([id, size]) => (
                      <option key={id} value={id}>
                        {size.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Tata letak kop lembaga" hint="Posisi logo dan nama sekolah di kepala piagam.">
                  <SelectInput
                    value={template.kopLayout}
                    onChange={(event) => update({ kopLayout: event.target.value as typeof template.kopLayout })}
                  >
                    <option value="center">Tengah (logo di atas nama)</option>
                    <option value="left">Kiri (logo di samping nama)</option>
                    <option value="right">Kanan (logo di samping nama)</option>
                  </SelectInput>
                </Field>
                <ColorField
                  label="Warna nama sekolah"
                  value={template.headingColor}
                  onChange={(headingColor) => update({ headingColor })}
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
                <ToggleRow label="Tampilkan logo sekolah" checked={template.showLogo} onChange={(showLogo) => update({ showLogo })} />
              </div>
              {template.showLogo && (
                <div className="mt-2 max-w-[220px]">
                  <NumberField
                    label="Ukuran logo"
                    unit="mm"
                    min={8}
                    max={40}
                    step={1}
                    value={template.logoSizeMm}
                    onChange={(logoSizeMm) => update({ logoSizeMm })}
                  />
                </div>
              )}
              <Field
                label="Logo tambahan (maks 3)"
                hint="Logo panitia atau penyelenggara lain. Ditampilkan sebaris dengan logo sekolah."
              >
                <input
                  ref={extraLogoRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleExtraLogo}
                  aria-label="Pilih logo tambahan"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => extraLogoRef.current?.click()}
                    disabled={template.extraLogos.length >= 3}
                  >
                    + Tambah logo
                  </Button>
                  {template.extraLogos.map((logo) => (
                    <span
                      key={logo.id}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white p-1.5 ring-1 ring-slate-200"
                    >
                      <img src={logo.dataUrl} alt="" className="h-9 w-9 object-contain" />
                      <TextInput
                        type="number"
                        aria-label="Ukuran logo tambahan (mm)"
                        className="w-20"
                        min={8}
                        max={40}
                        value={logo.sizeMm}
                        onChange={(event) => {
                          const parsed = Number(event.target.value);
                          if (Number.isFinite(parsed)) {
                            update({
                              extraLogos: template.extraLogos.map((item) =>
                                item.id === logo.id ? { ...item, sizeMm: parsed } : item
                              )
                            });
                          }
                        }}
                      />
                      <button
                        type="button"
                        aria-label="Hapus logo tambahan"
                        className="rounded-full px-1.5 text-rose-600 transition hover:bg-rose-50"
                        onClick={() =>
                          update({ extraLogos: template.extraLogos.filter((item) => item.id !== logo.id) })
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </Field>
              <div className="mt-4 space-y-3">
                <p className="font-heading text-sm font-bold text-slate-800">Penandatangan</p>
                {template.signers.map((signer, index) => (
                  <div key={signer.id} className="rounded-2xl border border-slate-200 bg-white/80 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-700">Penandatangan {index + 1}</p>
                      {template.signers.length > 1 && (
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-600 hover:underline"
                          onClick={() => update({ signers: template.signers.filter((item) => item.id !== signer.id) })}
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <Field label="Nama">
                        <TextInput
                          value={signer.name}
                          onChange={(event) => updateSigner(signer.id, { name: event.target.value })}
                        />
                      </Field>
                      <Field label="Jabatan">
                        <TextInput
                          value={signer.title}
                          onChange={(event) => updateSigner(signer.id, { title: event.target.value })}
                        />
                      </Field>
                    </div>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <Field label="Jenis tanda tangan">
                        <SelectInput
                          value={signer.mode}
                          onChange={(event) =>
                            updateSigner(signer.id, { mode: event.target.value as typeof signer.mode })
                          }
                        >
                          <option value="image">Gambar tanda tangan</option>
                          <option value="qr">QR Code (verifikasi)</option>
                          <option value="script">Tulisan tangan</option>
                        </SelectInput>
                      </Field>
                      {signer.mode === 'image' && (
                        <Field label="Berkas tanda tangan" hint="PNG transparan paling baik.">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              aria-label={`Unggah tanda tangan ${signer.name}`}
                              onChange={(event) => handleSignerImage(signer.id, event)}
                              className="w-full text-xs text-slate-600 file:mr-2 file:min-h-9 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:text-sm file:font-semibold file:text-white"
                            />
                            {signer.imageDataUrl && (
                              <img
                                src={signer.imageDataUrl}
                                alt="Pratinjau tanda tangan"
                                className="h-12 rounded-lg bg-white p-1 ring-1 ring-slate-200"
                              />
                            )}
                          </div>
                        </Field>
                      )}
                      {signer.mode === 'qr' && (
                        <p className="self-center text-xs leading-relaxed text-slate-500">
                          QR berisi nama, jabatan, nomor sertifikat, tanggal, siswa, dan prestasi untuk verifikasi.
                        </p>
                      )}
                    </div>
                  </div>
                ))}
                <Button variant="secondary" onClick={addSigner}>
                  + Tambah penandatangan
                </Button>
              </div>
            </Card>
            )}

            <InfoBanner>
              Teks prestasi pada tahap ini diisi manual. Berikutnya piagam dapat terhubung ke data prestasi siswa dan
              lembaga secara otomatis.
            </InfoBanner>
          </div>

          <Card className="order-1 min-w-0 shadow-xl xl:order-2 xl:sticky xl:top-24">
            <h2 className="font-semibold text-slate-900">Pratinjau piagam</h2>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex gap-1 rounded-full bg-white/80 p-1 ring-1 ring-brand-950/10"
                role="tablist"
                aria-label="Bentuk sertifikat"
              >
                {(['landscape', 'portrait'] as const).map((orientation) => (
                  <button
                    key={orientation}
                    type="button"
                    role="tab"
                    aria-selected={template.orientation === orientation}
                    onClick={() =>
                    update({
                      orientation,
                      sizeId: orientation === 'landscape' ? 'a4-landscape' : 'a4-portrait'
                    })
                  }
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      template.orientation === orientation
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                        : 'text-slate-600 hover:text-brand-800'
                    }`}
                  >
                    {orientation === 'landscape' ? 'Lanskap · 297×210' : 'Potret · 210×297'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1" aria-label="Perbesaran kanvas">
                <button
                  type="button"
                  aria-label="Perkecil kanvas"
                  onClick={() => setCertZoom((z) => Math.max(0.25, +(z - 0.15).toFixed(2)))}
                  className="rounded-lg bg-white/80 p-1.5 text-slate-600 ring-1 ring-slate-200 transition hover:text-brand-800"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-11 text-center text-xs font-semibold text-slate-600">
                  {Math.round(certZoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Perbesar kanvas"
                  onClick={() => setCertZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
                  className="rounded-lg bg-white/80 p-1.5 text-slate-600 ring-1 ring-slate-200 transition hover:text-brand-800"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Ukuran cetak {CERT_SIZES[template.sizeId].label}{' '}
              mengikuti bentuk ini. Gulir ke samping pada layar kecil untuk melihat keseluruhan.
            </p>
            <div ref={previewRef} className="mt-3 overflow-x-auto rounded-2xl bg-brand-900 bg-blueprint p-4 ring-1 ring-white/10">
              <div
                className="relative"
                style={{ height: `${(template.orientation === 'portrait' ? 297 : 210) * 3.7795 * certZoom}px` }}
              >
                <div
                  className="absolute left-0 top-0 w-max shadow-lg"
                  style={{ transform: `scale(${certZoom})`, transformOrigin: 'top left' }}
                >
                  <CertificateSheet key={fontTick} {...sheetProps} />
                </div>
              </div>
            </div>
            <Button
              variant="secondary"
              className="mt-3 w-full"
              disabled={!student}
              onClick={() => setCertEditorOpen(true)}
            >
              <PenTool className="h-4 w-4" aria-hidden /> Buka editor visual
            </Button>
            <p className="mt-2 text-xs text-slate-500">
              Pada dialog cetak pilih kertas A4 dengan orientasi{' '}
              {template.orientation === 'portrait' ? 'potret' : 'lanskap'} dan nonaktifkan header/footer browser.
            </p>
          </Card>
        </div>
      )}

      <Modal open={vaultOpen} title="Brankas Sertifikat" onClose={() => { setVaultOpen(false); setVaultBatchFilter(''); }}>
        <div className="space-y-3">
          <p className="text-sm text-slate-500">
            Piagam yang tersimpan terhubung ke data siswa dan dapat dibuka lagi kapan saja.
          </p>
          {(data?.certificateBatches ?? []).length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Batch penerbitan</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-pressed={!vaultBatchFilter}
                  onClick={() => setVaultBatchFilter('')}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    !vaultBatchFilter ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Semua ({data?.certificates.length ?? 0})
                </button>
                {(data?.certificateBatches ?? []).map((batch) => (
                  <button
                    key={batch.id}
                    type="button"
                    aria-pressed={vaultBatchFilter === batch.id}
                    onClick={() => setVaultBatchFilter(batch.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      vaultBatchFilter === batch.id
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {batch.title} · {batch.count} · {formatDisplayDate(batch.created_at.slice(0, 10))}
                  </button>
                ))}
              </div>
            </div>
          )}
          {data && data.certificates.length === 0 ? (
            <EmptyState
              title="Brankas masih kosong"
              description="Klik “Simpan ke brankas” untuk menyimpan piagam yang sedang dibuat."
            />
          ) : (data?.certificates ?? []).filter((record) => !vaultBatchFilter || record.batch_id === vaultBatchFilter).length === 0 ? (
            <EmptyState
              title="Tidak ada piagam pada batch ini"
              description="Pilih Semua untuk melihat seluruh brankas."
            />
          ) : (
            (data?.certificates ?? [])
              .filter((record) => !vaultBatchFilter || record.batch_id === vaultBatchFilter)
              .map((record) => {
              const recStudent = data?.students.find((item) => item.id === record.student_id);
              return (
                <div
                  key={record.id}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {recStudent?.full_name ?? 'Siswa tidak ditemukan'}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {record.number || 'Tanpa nomor'} · {record.achievement || '-'} · {formatDisplayDate(record.issued_on)}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => openFromVault(record)}>
                    Buka
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-rose-700 hover:bg-rose-50"
                    onClick={() => void deleteFromVault(record)}
                  >
                    Hapus
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </Modal>

      {certEditorOpen && sheetProps && (
        <CertificateVisualEditor
          template={template}
          update={update}
          onClose={() => setCertEditorOpen(false)}
          sample={sheetProps}
        />
      )}
      {batchPrinting && <CertificateBatchPrintSheet items={batchItems} />}
      {bulkOpen && sheetProps && (
        <BulkCertificateModal
          open
          onClose={() => setBulkOpen(false)}
          template={template}
          schoolName={schoolName}
          logoUrl={logoUrl}
          students={activeStudents}
          classes={data?.classes ?? []}
          existingNumbers={(data?.certificates ?? []).map((row) => row.number).filter(Boolean)}
          defaultAchievement={achievementText}
          certDate={certDate}
          onIssued={reload}
        />
      )}
      {sheetProps && <CertificatePrintSheet {...sheetProps} />}
    </>
  );
}
