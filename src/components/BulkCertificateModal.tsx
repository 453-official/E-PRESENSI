import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import {
  Badge,
  Button,
  Field,
  Modal,
  SelectInput,
  TextareaInput
} from './ui';
import { CertificateSheet, type CertificateSheetProps } from './CertificateSheet';
import { useAuth } from '../hooks/useAuth';
import {
  assignCertificateNumbers,
  certificateFileName,
  chunkList,
  matchStudents,
  parseRecipientLines,
  validateRecipients,
  type BulkRecipient
} from '../lib/certificateBulk';
import { CERT_SIZES, type CertificateTemplate } from '../lib/certificateTemplate';
import {
  createCertificateBatch,
  createCertificatesBulk,
  getActivities,
  getActivityParticipants
} from '../lib/api';
import { errorMessage } from '../lib/supabase';
import type { Activity, ClassRow, Student } from '../lib/types';

const BATCH_LIMIT = 50;

type Source = 'kegiatan' | 'kelas' | 'manual' | 'excel';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const sourceLabel: Record<Source, string> = {
  kegiatan: 'Peserta kegiatan',
  kelas: 'Siswa per kelas',
  manual: 'Tempel manual',
  excel: 'Excel / CSV'
};

/** Modal penerbitan piagam massal: sumber penerima, pratinjau nomor, PDF ke ZIP. */
export function BulkCertificateModal({
  open,
  onClose,
  template,
  schoolName,
  logoUrl,
  students,
  classes,
  existingNumbers,
  defaultAchievement,
  certDate,
  onIssued
}: {
  open: boolean;
  onClose: () => void;
  template: CertificateTemplate;
  schoolName: string;
  logoUrl: string | null;
  students: Student[];
  classes: ClassRow[];
  existingNumbers: string[];
  defaultAchievement: string;
  certDate: string;
  onIssued: () => void;
}) {
  const { profile } = useAuth();
  const [source, setSource] = useState<Source>('kegiatan');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityId, setActivityId] = useState('');
  const [activityRows, setActivityRows] = useState<BulkRecipient[]>([]);
  const [classId, setClassId] = useState('');
  const [manualText, setManualText] = useState('');
  const [excelRows, setExcelRows] = useState<BulkRecipient[]>([]);
  const [excelName, setExcelName] = useState('');
  const [loadingSource, setLoadingSource] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [bulkSheet, setBulkSheet] = useState<CertificateSheetProps | null>(null);
  const excelRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (activities.length === 0) {
      getActivities()
        .then((rows) => {
          setActivities(rows);
          setActivityId((current) => current || rows[0]?.id || '');
        })
        .catch(() => setActivities([]));
    }
  }, [open, activities.length]);

  useEffect(() => {
    if (!open || source !== 'kegiatan' || !activityId) {
      setActivityRows([]);
      return;
    }
    let cancelled = false;
    setLoadingSource(true);
    getActivityParticipants(activityId)
      .then((rows) => {
        if (cancelled) return;
        const mapped = rows
          .map((row, index) => {
            const student = students.find((item) => item.id === row.student_id);
            if (!student) return null;
            return {
              key: `p-${index}`,
              name: student.full_name,
              className: classes.find((item) => item.id === student.class_id)?.name ?? '',
              achievement: '',
              studentId: student.id
            } as BulkRecipient;
          })
          .filter((row): row is BulkRecipient => Boolean(row));
        setActivityRows(mapped);
      })
      .catch((caught) => setError(errorMessage(caught)))
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, source, activityId, students, classes]);

  const classRows = useMemo<BulkRecipient[]>(
    () =>
      students
        .filter((student) => student.is_active && (!classId || student.class_id === classId))
        .map((student, index) => ({
          key: `c-${index}`,
          name: student.full_name,
          className: classes.find((item) => item.id === student.class_id)?.name ?? '',
          achievement: '',
          studentId: student.id
        })),
    [students, classes, classId]
  );

  const rawRows: BulkRecipient[] = useMemo(() => {
    if (source === 'kegiatan') return activityRows;
    if (source === 'kelas') return classRows;
    if (source === 'manual') return parseRecipientLines(manualText);
    return excelRows;
  }, [source, activityRows, classRows, manualText, excelRows]);

  const { valid, duplicates } = useMemo(() => validateRecipients(rawRows), [rawRows]);
  const { matched, unmatched } = useMemo(() => matchStudents(valid, students), [valid, students]);
  const limited = useMemo(() => chunkList(matched, BATCH_LIMIT)[0] ?? [], [matched]);
  const numbers = useMemo(
    () =>
      assignCertificateNumbers({
        count: limited.length,
        template,
        dateIso: certDate,
        usedNumbers: existingNumbers
      }),
    [limited.length, template, certDate, existingNumbers]
  );

  const reset = () => {
    setError(null);
    setResult(null);
    setProgress(null);
  };

  const readExcel = async (file: File | undefined) => {
    if (!file) return;
    reset();
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      const pick = (row: Record<string, unknown>, keys: string[]): string => {
        const found = Object.keys(row).find((key) => keys.includes(key.trim().toLowerCase()));
        return found ? String(row[found] ?? '').trim() : '';
      };
      const parsed = rows
        .map((row, index) => ({
          key: `x-${index}`,
          name: pick(row, ['nama', 'name', 'nama siswa', 'nama lengkap']),
          className: pick(row, ['kelas', 'class', 'rombel']),
          achievement: pick(row, ['prestasi', 'penghargaan', 'achievement', 'keterangan'])
        }))
        .filter((row) => row.name);
      setExcelRows(parsed);
      setExcelName(file.name);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const run = async () => {
    if (limited.length === 0 || running) return;
    reset();
    setRunning(true);
    setProgress({ done: 0, total: limited.length });
    document.body.classList.add('pdf-exporting');
    const successes: Array<{
      student: Student;
      number: string;
      achievement: string;
      blob: Blob;
      name: string;
    }> = [];
    let failed = 0;
    try {
      const JSZip = (await import('jszip')).default;
      const { toJpeg } = await import('html-to-image');
      const { jsPDF } = await import('jspdf');
      const size = CERT_SIZES[template.sizeId] ?? CERT_SIZES['a4-landscape'];
      const zip = new JSZip();
      for (let index = 0; index < limited.length; index += 1) {
        const row = limited[index];
        const student = students.find((item) => item.id === row.studentId);
        if (!student) {
          failed += 1;
          continue;
        }
        const number = numbers[index] ?? '';
        const achievement = row.achievement || defaultAchievement;
        try {
          setBulkSheet({
            template,
            schoolName,
            logoUrl,
            student,
            classNameLabel: row.className,
            achievement,
            certNumber: number,
            certDate
          });
          await wait(220);
          const el = document.querySelector<HTMLElement>('.cert-bulk-sheet');
          if (!el) throw new Error('Lembar piagam belum siap.');
          const img = await toJpeg(el, { pixelRatio: 2, quality: 0.92, backgroundColor: '#ffffff' });
          const pdf = new jsPDF({
            orientation: size.widthMm >= size.heightMm ? 'landscape' : 'portrait',
            unit: 'mm',
            format: [size.widthMm, size.heightMm]
          });
          pdf.addImage(img, 'JPEG', 0, 0, size.widthMm, size.heightMm);
          const blob = pdf.output('blob');
          zip.file(certificateFileName(number, student.full_name), blob);
          successes.push({ student, number, achievement, blob, name: student.full_name });
        } catch {
          failed += 1;
        }
        setProgress({ done: index + 1, total: limited.length });
      }

      if (successes.length > 0) {
        const batch = await createCertificateBatch({
          title: `Piagam massal ${certDate}`,
          templateName: template.titleText,
          count: successes.length,
          createdBy: profile?.id ?? null
        });
        await createCertificatesBulk(
          successes.map((row) => ({
            student_id: row.student.id,
            number: row.number,
            achievement: row.achievement,
            issued_on: certDate,
            payload: { template, batch_id: batch.id },
            batch_id: batch.id
          }))
        );
        onIssued();
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `piagam-massal-${certDate}.zip`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      setResult(
        `${successes.length} piagam dibuat${failed ? `, ${failed} gagal` : ''}. ZIP diunduh dan ${successes.length} piagam tersimpan di brankas.`
      );
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      document.body.classList.remove('pdf-exporting');
      setBulkSheet(null);
      setRunning(false);
      setProgress(null);
    }
  };

  const previewRows = limited.slice(0, 10);

  return (
    <>
      <Modal title="Terbitkan piagam massal" open={open} onClose={onClose}>
        <div className="space-y-3">
          <Field label="Sumber penerima">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(sourceLabel) as Source[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={source === item}
                  onClick={() => {
                    setSource(item);
                    reset();
                  }}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    source === item ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {sourceLabel[item]}
                </button>
              ))}
            </div>
          </Field>

          {source === 'kegiatan' && (
            <Field label="Kegiatan">
              <SelectInput value={activityId} onChange={(event) => setActivityId(event.target.value)}>
                <option value="">– Pilih kegiatan –</option>
                {activities.map((item) => (
                  <option key={item.id} value={item.id}>{item.name} · {item.kind}</option>
                ))}
              </SelectInput>
            </Field>
          )}

          {source === 'kelas' && (
            <Field label="Kelas (opsional)">
              <SelectInput value={classId} onChange={(event) => setClassId(event.target.value)}>
                <option value="">Semua kelas</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </SelectInput>
            </Field>
          )}

          {source === 'manual' && (
            <Field label="Daftar penerima" hint="Satu baris per penerima: Nama; Kelas; Prestasi (kelas dan prestasi opsional).">
              <TextareaInput
                rows={5}
                value={manualText}
                onChange={(event) => setManualText(event.target.value)}
                placeholder={'Ahmad Davin; 9B; Juara 1\nSiti Aminah; 8A'}
              />
            </Field>
          )}

          {source === 'excel' && (
            <Field label="Berkas Excel / CSV" hint="Baris pertama sebagai judul kolom: Nama, Kelas, Prestasi (boleh sebagian).">
              <input
                ref={excelRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(event) => void readExcel(event.target.files?.[0])}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" onClick={() => excelRef.current?.click()}>
                  <Upload className="h-4 w-4" /> Pilih berkas
                </Button>
                {excelName && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden /> {excelName} · {excelRows.length} baris
                  </span>
                )}
              </div>
            </Field>
          )}

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600">
            <p className="flex flex-wrap gap-x-3 gap-y-1 font-semibold">
              <span>{rawRows.length} penerima</span>
              <span className="text-emerald-700">{matched.length} cocok dengan data siswa</span>
              {unmatched.length > 0 && <span className="text-rose-700">{unmatched.length} belum cocok</span>}
              {duplicates.length > 0 && <span className="text-amber-700">{duplicates.length} duplikat diabaikan</span>}
            </p>
            {unmatched.length > 0 && (
              <p className="mt-1 text-rose-700">
                Belum cocok (periksa ejaan nama agar sama dengan data siswa): {unmatched.slice(0, 5).map((row) => row.name).join(', ')}
                {unmatched.length > 5 ? ', …' : ''}
              </p>
            )}
            <p className="mt-1">
              Maksimal {BATCH_LIMIT} piagam per batch. Kali ini: <strong>{limited.length}</strong> piagam.
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-1">
              <span className="font-semibold">Penandatangan:</span>
              {(template.signers ?? []).length === 0 ? (
                <span className="text-amber-700">belum ada penandatangan di template.</span>
              ) : (
                (template.signers ?? []).map((signer) => (
                  <Badge key={signer.id} tone="info">
                    {signer.name || 'Tanpa nama'} ·{' '}
                    {signer.mode === 'qr' ? 'QR' : signer.mode === 'image' ? 'TTD gambar' : 'tulisan'}
                  </Badge>
                ))
              )}
            </p>
            {(template.signers ?? []).some((signer) => signer.mode === 'qr') && (
              <p className="mt-1 text-[11px] text-slate-500">
                QR tanda tangan elektronik dibuat per penerima dari nomor piagam, tanggal, nama, dan prestasi.
              </p>
            )}
          </div>

          {loadingSource ? (
            <p className="text-sm text-slate-500">Memuat peserta…</p>
          ) : (
            previewRows.length > 0 && (
              <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th className="px-2 py-1.5">No</th>
                      <th className="px-2 py-1.5">Nama</th>
                      <th className="px-2 py-1.5">Kelas</th>
                      <th className="px-2 py-1.5">Nomor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewRows.map((row, index) => (
                      <tr key={row.studentId + index}>
                        <td className="px-2 py-1.5">{index + 1}</td>
                        <td className="px-2 py-1.5 font-medium">{row.name}</td>
                        <td className="px-2 py-1.5">{row.className || '–'}</td>
                        <td className="px-2 py-1.5 font-mono">{numbers[index]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {limited.length > previewRows.length && (
                  <p className="bg-slate-50 px-2 py-1.5 text-[11px] text-slate-500">
                    +{limited.length - previewRows.length} penerima lain.
                  </p>
                )}
              </div>
            )
          )}

          {progress && (
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Membuat PDF…</span>
                <span>{progress.done}/{progress.total}</span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuenow={progress.done}
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-label="Progres pembuatan piagam massal"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all"
                  style={{ width: `${progress.total > 0 ? (progress.done / progress.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          )}

          {result && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{result}</p>}
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="info">{template.titleText}</Badge>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose} disabled={running}>Tutup</Button>
              <Button onClick={() => void run()} disabled={running || limited.length === 0} loading={running}>
                <Download className="h-4 w-4" /> Buat {limited.length || ''} piagam & unduh ZIP
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {bulkSheet &&
        createPortal(
          <div className="print-sheet-root">
            <style>{`@page { size: ${CERT_SIZES[bulkSheet.template.sizeId].widthMm}mm ${CERT_SIZES[bulkSheet.template.sizeId].heightMm}mm; margin: 0; }`}</style>
            <div className="cert-bulk-sheet">
              <CertificateSheet {...bulkSheet} />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
