import { useMemo, useState } from 'react';
import { Search, UserCheck } from 'lucide-react';
import { TextInput } from './ui';
import { searchStudentsForManual } from '../lib/attendance';
import type { ClassRow, Student } from '../lib/types';

/**
 * Pemilih siswa untuk presensi manual (kartu tidak terbaca kamera).
 * Pencarian nama/NIS/NISN dari daftar siswa yang sudah dimuat aplikasi
 * (termasuk salinan offline), lalu satu ketuk mencatat presensinya.
 */
export function ManualStudentPicker({
  students,
  classes,
  onPick,
  disabled = false
}: {
  students: Student[];
  classes: ClassRow[];
  onPick: (student: Student) => void;
  disabled?: boolean;
}) {
  const [term, setTerm] = useState('');
  const classNames = useMemo(() => new Map(classes.map((item) => [item.id, item.name])), [classes]);
  const results = useMemo(() => searchStudentsForManual(students, term, 30), [students, term]);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <TextInput
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Cari nama siswa, NIS, atau NISN…"
          aria-label="Cari siswa untuk absen manual"
          className="pl-10"
        />
      </div>
      {results.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">
          {students.length === 0
            ? 'Daftar siswa belum tersedia di perangkat ini. Hubungkan internet sekali agar daftar tersimpan untuk mode offline.'
            : 'Tidak ada siswa yang cocok dengan pencarian.'}
        </p>
      ) : (
        <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
          {results.map((student) => (
            <li key={student.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(student)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-800">{student.full_name}</span>
                  <span className="block text-xs text-slate-500">
                    {student.nis ? `NIS ${student.nis} · ` : ''}
                    {student.class_id ? classNames.get(student.class_id) ?? '' : 'Tanpa kelas'}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-bold text-white">
                  <UserCheck className="h-3.5 w-3.5" aria-hidden /> Absenkan
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1.5 text-[11px] text-slate-400">Menampilkan maks. 30 siswa; ketik untuk mempersempit.</p>
    </div>
  );
}
