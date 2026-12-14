import { useState } from 'react';
import { Badge, Button, Card, EmptyState, ErrorBanner, Field, LoadingState, PageHeader, TextInput } from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getClasses, getRecords, getStudents } from '../../lib/api';
import { buildRecapDetailRows, buildRecapSummaryRows } from '../../lib/recapExport';
import { buildNarrativeReport } from '../../lib/narrativeReport';
import { todayInJakarta } from '../../lib/time';
import type { AttendanceStatus } from '../../lib/types';
import { dateRangeError, statusLabel } from '../../lib/validation';
import { archiveToDriveInBackground } from '../../lib/googleDrive';
import { recapFolderFor, datedDriveFileName } from '../../lib/driveTaxonomy';

const statuses: AttendanceStatus[] = ['present', 'late', 'absent', 'sick', 'excused'];

export function RecapPage() {
  const [from, setFrom] = useState(() => todayInJakarta());
  const [to, setTo] = useState(() => todayInJakarta());
  const rangeValid = !dateRangeError(from, to);
  const [excelBusy, setExcelBusy] = useState(false);
  const [excelError, setExcelError] = useState<string | null>(null);
  const [narrativeCopied, setNarrativeCopied] = useState(false);

  const { data, loading, error } = useAsyncData(async () => {
    if (!rangeValid) return null;
    const [records, students, classes] = await Promise.all([
      getRecords({ from, to, limit: 2000 }),
      getStudents(),
      getClasses()
    ]);
    const byStudent = new Map<string, Record<AttendanceStatus, number>>();
    for (const record of records) {
      const current = byStudent.get(record.student_id) ?? {
        present: 0,
        late: 0,
        absent: 0,
        sick: 0,
        excused: 0
      };
      current[record.status] += 1;
      byStudent.set(record.student_id, current);
    }
    return { records, students, classes, byStudent };
  }, [from, to, rangeValid]);

  const exportExcel = async () => {
    if (!data || excelBusy) return;
    setExcelBusy(true);
    setExcelError(null);
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(buildRecapSummaryRows(data.students, data.classes, data.byStudent)),
        'Rekap per Siswa'
      );
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(buildRecapDetailRows(data.records, data.students, data.classes)),
        'Detail Catatan'
      );
      const fileName = `rekap-presensi-${from}-sd-${to}.xlsx`;
      const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as unknown as ArrayBuffer;
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(url);
      archiveToDriveInBackground(blob, recapFolderFor(from), datedDriveFileName(from, fileName));
    } catch {
      setExcelError('Ekspor Excel gagal dibuat di perangkat ini.');
    } finally {
      setExcelBusy(false);
    }
  };

  const narrative = data
    ? buildNarrativeReport({ from, to, records: data.records, students: data.students, classes: data.classes })
    : '';

  return (
    <>
      <PageHeader
        title="Rekap Kehadiran"
        subtitle="Rekapitulasi dihitung dari catatan presensi yang tersimpan."
        action={
          <Button variant="secondary" onClick={() => void exportExcel()} loading={excelBusy} disabled={!data}>
            Unduh Excel
          </Button>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <Field label="Dari tanggal">
          <TextInput
            type="date"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
        <Field label="Sampai tanggal">
          <TextInput
            type="date"
            value={to}
            min={from}
            max={todayInJakarta()}
            onChange={(event) => setTo(event.target.value)}
          />
        </Field>
      </div>
      {!rangeValid && (
        <ErrorBanner message={dateRangeError(from, to)} />
      )}
      <ErrorBanner message={error} />
      <ErrorBanner message={excelError} />
      {loading && rangeValid && <LoadingState />}
      {!loading && data && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="font-semibold text-slate-900">Rekap per siswa</h2>
            <Badge tone="info">{data.records.length} catatan</Badge>
          </div>
          {data.byStudent.size === 0 ? (
            <EmptyState title="Tidak ada catatan pada rentang ini" description="Ubah rentang tanggal atau tunggu presensi masuk." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2">Siswa</th>
                    {statuses.map((status) => (
                      <th key={status} className="py-2 text-center">{statusLabel(status)}</th>
                    ))}
                    <th className="py-2 text-center">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...data.byStudent.entries()].map(([studentId, counts]) => (
                    <tr key={studentId}>
                      <td className="py-2 font-medium">
                        {data.students.find((student) => student.id === studentId)?.full_name ?? '-'}
                      </td>
                      {statuses.map((status) => (
                        <td key={status} className="py-2 text-center tabular-nums">{counts[status]}</td>
                      ))}
                      <td className="py-2 text-center font-semibold tabular-nums">
                        {statuses.reduce((total, status) => total + counts[status], 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Ringkasan Naratif</h3>
              <Button
                variant="secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(narrative);
                    setNarrativeCopied(true);
                    window.setTimeout(() => setNarrativeCopied(false), 2000);
                  } catch {
                    // Penyalinan tidak tersedia; teks tetap dapat dipilih manual.
                  }
                }}
              >
                {narrativeCopied ? 'Tersalin' : 'Salin teks'}
              </Button>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{narrative}</p>
          </div>
        </Card>
      )}
    </>
  );
}
