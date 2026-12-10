import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { Printer, RotateCcw } from 'lucide-react';
import { CertificateSheet, type CertificateSheetProps } from '../../components/CertificateSheet';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  InfoBanner,
  LoadingState,
  PageHeader,
  SelectInput,
  TextInput
} from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useSchoolSettings } from '../../hooks/useSchoolSettings';
import { getClasses, getStudents } from '../../lib/api';
import {
  CERT_FONTS,
  loadCertificateTemplate,
  saveCertificateTemplate,
  type CertificateTemplate
} from '../../lib/certificateTemplate';
import { todayInJakarta } from '../../lib/time';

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

function ColorField({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
        />
        <TextInput value={value} onChange={(event) => onChange(event.target.value)} spellCheck={false} />
      </div>
    </Field>
  );
}

function NumberField({
  label,
  unit,
  min,
  max,
  step = 1,
  value,
  onChange
}: {
  label: string;
  unit?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <Field label={unit ? `${label} (${unit})` : label}>
      <TextInput
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          if (event.target.value === '') return;
          const parsed = Number(event.target.value);
          if (Number.isFinite(parsed)) onChange(parsed);
        }}
      />
    </Field>
  );
}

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
      <style>{`@page { size: 297mm 210mm; margin: 0; }`}</style>
      <CertificateSheet {...props} />
    </div>,
    document.body
  );
}

export function CertificatesPage() {
  const { data, loading, error } = useAsyncData(async () => {
    const [students, classes] = await Promise.all([getStudents(), getClasses()]);
    return { students, classes };
  }, []);
  const { schoolName, logoUrl } = useSchoolSettings();

  const [template, setTemplate] = useState<CertificateTemplate>(loadCertificateTemplate);
  const update = useCallback((patch: Partial<CertificateTemplate>) => {
    setTemplate((current) => saveCertificateTemplate({ ...current, ...patch }));
  }, []);
  const reset = useCallback(() => {
    setTemplate(saveCertificateTemplate(undefined));
  }, []);

  const [studentId, setStudentId] = useState('');
  const [achievementText, setAchievementText] = useState('Juara Umum');
  const [certNumber, setCertNumber] = useState('');
  const [certDate, setCertDate] = useState(todayInJakarta());
  const [sigError, setSigError] = useState<string | null>(null);

  const activeStudents = useMemo(() => (data?.students ?? []).filter((student) => student.is_active), [data]);

  useEffect(() => {
    if (!studentId && activeStudents.length > 0) setStudentId(activeStudents[0].id);
  }, [activeStudents, studentId]);

  const student = activeStudents.find((item) => item.id === studentId) ?? activeStudents[0] ?? null;
  const classNameLabel = student
    ? (data?.classes.find((item) => item.id === student.class_id)?.name ?? '')
    : '';

  const handleSignature = (event: ChangeEvent<HTMLInputElement>) => {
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
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl.startsWith('data:image/')) {
        setSigError('Tanda tangan tidak dapat dibaca.');
        return;
      }
      update({ signatureImageDataUrl: dataUrl });
    };
    reader.onerror = () => setSigError('Tanda tangan tidak dapat dibaca.');
    reader.readAsDataURL(file);
  };

  const sheetProps: CertificateSheetProps | null = student
    ? { template, schoolName, logoUrl, student, classNameLabel, achievement: achievementText, certNumber, certDate }
    : null;

  return (
    <>
      <PageHeader
        title="Sertifikat & Piagam"
        subtitle="Buat piagam penghargaan A4 lanskap per siswa lengkap dengan logo sekolah dan tanda tangan."
        action={
          <Button onClick={() => window.print()} disabled={!student}>
            <Printer className="h-4 w-4" aria-hidden /> Cetak piagam
          </Button>
        }
      />
      <ErrorBanner message={error ?? sigError} />
      {loading && <LoadingState />}
      {!loading && data && activeStudents.length === 0 && (
        <EmptyState title="Belum ada siswa aktif" description="Tambahkan siswa di menu Data Siswa terlebih dulu." />
      )}
      {!loading && data && activeStudents.length > 0 && sheetProps && (
        <div className="grid items-start gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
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
                  <Field label="Nomor sertifikat">
                    <TextInput
                      value={certNumber}
                      onChange={(event) => setCertNumber(event.target.value)}
                      placeholder="Cth. 421/12/2026"
                      maxLength={40}
                    />
                  </Field>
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
              </div>
            </Card>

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
                <Field label="Paragraf isi piagam">
                  <TextInput value={template.bodyText} onChange={(event) => update({ bodyText: event.target.value })} />
                </Field>
                <Field label="Penutup (tempat & tanggal)" hint="Contoh: {school}, {date}">
                  <TextInput
                    value={template.closingText}
                    onChange={(event) => update({ closingText: event.target.value })}
                  />
                </Field>
              </div>
            </Card>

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
              <div className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nama penandatangan">
                    <TextInput
                      value={template.signerName}
                      onChange={(event) => update({ signerName: event.target.value })}
                    />
                  </Field>
                  <Field label="Jabatan penandatangan">
                    <TextInput
                      value={template.signerTitle}
                      onChange={(event) => update({ signerTitle: event.target.value })}
                    />
                  </Field>
                </div>
                <Field
                  label="Gambar tanda tangan (opsional)"
                  hint="PNG transparan paling baik. Tanpa gambar, nama tampil dengan font tulisan tangan."
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      aria-label="Unggah tanda tangan"
                      onChange={handleSignature}
                      className="w-full text-xs text-slate-600 file:mr-2 file:min-h-9 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:text-sm file:font-semibold file:text-white"
                    />
                    {template.signatureImageDataUrl && (
                      <>
                        <img
                          src={template.signatureImageDataUrl}
                          alt="Pratinjau tanda tangan"
                          className="h-14 rounded-lg bg-white p-1 ring-1 ring-slate-200"
                        />
                        <Button variant="secondary" onClick={() => update({ signatureImageDataUrl: null })}>
                          Hapus tanda tangan
                        </Button>
                      </>
                    )}
                  </div>
                </Field>
              </div>
            </Card>

            <InfoBanner>
              Teks prestasi pada tahap ini diisi manual. Berikutnya piagam dapat terhubung ke data prestasi siswa dan
              lembaga secara otomatis.
            </InfoBanner>
          </div>

          <Card className="min-w-0 xl:sticky xl:top-24">
            <h2 className="font-semibold text-slate-900">Pratinjau piagam</h2>
            <p className="mt-1 text-sm text-slate-500">
              Ukuran asli A4 lanskap (297 × 210 mm). Gulir ke samping pada layar kecil untuk melihat keseluruhan.
            </p>
            <div className="mt-3 overflow-x-auto rounded-2xl bg-brand-950/5 p-3 ring-1 ring-brand-950/5">
              <div className="mx-auto w-max shadow-lg">
                <CertificateSheet {...sheetProps} />
              </div>
            </div>
            <Button className="mt-3 w-full" onClick={() => window.print()} disabled={!student}>
              <Printer className="h-4 w-4" aria-hidden /> Cetak piagam
            </Button>
            <p className="mt-2 text-xs text-slate-500">
              Pada dialog cetak pilih kertas A4 dengan orientasi lanskap dan nonaktifkan header/footer browser.
            </p>
          </Card>
        </div>
      )}

      {sheetProps && <CertificatePrintSheet {...sheetProps} />}
    </>
  );
}
