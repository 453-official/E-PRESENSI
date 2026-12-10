import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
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
  CERTIFICATE_PRESETS,
  CERT_FONTS,
  loadCertificateTemplate,
  saveCertificateTemplate,
  type CertificateSigner,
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
      <style>{`@page { size: ${props.template.orientation === 'portrait' ? '210mm 297mm' : '297mm 210mm'}; margin: 0; }`}</style>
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
  const [certPresetPick, setCertPresetPick] = useState('');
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

  const applyCertPreset = (event: ChangeEvent<HTMLSelectElement>) => {
    const preset = CERTIFICATE_PRESETS.find((item) => item.id === event.target.value);
    setCertPresetPick(event.target.value);
    if (!preset) return;
    update(preset.patch);
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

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
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl.startsWith('data:image/')) {
        setSigError('Tanda tangan tidak dapat dibaca.');
        return;
      }
      updateSigner(signerId, { imageDataUrl: dataUrl });
    };
    reader.onerror = () => setSigError('Tanda tangan tidak dapat dibaca.');
    reader.readAsDataURL(file);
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
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl.startsWith('data:image/')) {
        setSigError('Logo tidak dapat dibaca.');
        return;
      }
      update({ extraLogos: [...template.extraLogos, { id: `logo-${Date.now()}`, dataUrl, sizeMm: 14 }] });
    };
    reader.onerror = () => setSigError('Logo tidak dapat dibaca.');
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
              <div className="mt-3">
                <Field
                  label="Model sertifikat"
                  hint="Model membawa orientasi, warna, dan bingkai bawaannya. Penandatangan dan logo tambahan tidak berubah."
                >
                  <SelectInput value={certPresetPick} onChange={applyCertPreset} aria-label="Pilih model sertifikat">
                    <option value="">Pilih model…</option>
                    <optgroup label="Lanskap (horizontal)">
                      {CERTIFICATE_PRESETS.filter((preset) => preset.patch.orientation !== 'portrait').map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label} · Lanskap
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Potret (vertikal)">
                      {CERTIFICATE_PRESETS.filter((preset) => preset.patch.orientation === 'portrait').map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label} · Potret
                        </option>
                      ))}
                    </optgroup>
                  </SelectInput>
                </Field>
                {selectedCertPreset && <p className="mt-1 text-xs text-slate-500">{selectedCertPreset.description}</p>}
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
                <Field label="Orientasi sertifikat">
                  <SelectInput
                    value={template.orientation}
                    onChange={(event) => update({ orientation: event.target.value as typeof template.orientation })}
                  >
                    <option value="landscape">Lanskap (horizontal)</option>
                    <option value="portrait">Potret (vertikal)</option>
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

            <InfoBanner>
              Teks prestasi pada tahap ini diisi manual. Berikutnya piagam dapat terhubung ke data prestasi siswa dan
              lembaga secara otomatis.
            </InfoBanner>
          </div>

          <Card className="min-w-0 xl:sticky xl:top-24">
            <h2 className="font-semibold text-slate-900">Pratinjau piagam</h2>
            <p className="mt-1 text-sm text-slate-500">
              Ukuran asli A4 {template.orientation === 'portrait' ? 'potret (210 × 297 mm)' : 'lanskap (297 × 210 mm)'}
              . Gulir ke samping pada layar kecil untuk melihat keseluruhan.
            </p>
            <div ref={previewRef} className="mt-3 overflow-x-auto rounded-2xl bg-brand-950/5 p-3 ring-1 ring-brand-950/5">
              <div className="mx-auto w-max shadow-lg">
                <CertificateSheet {...sheetProps} />
              </div>
            </div>
            <Button className="mt-3 w-full" onClick={() => window.print()} disabled={!student}>
              <Printer className="h-4 w-4" aria-hidden /> Cetak piagam
            </Button>
            <p className="mt-2 text-xs text-slate-500">
              Pada dialog cetak pilih kertas A4 dengan orientasi{' '}
              {template.orientation === 'portrait' ? 'potret' : 'lanskap'} dan nonaktifkan header/footer browser.
            </p>
          </Card>
        </div>
      )}

      {sheetProps && <CertificatePrintSheet {...sheetProps} />}
    </>
  );
}
