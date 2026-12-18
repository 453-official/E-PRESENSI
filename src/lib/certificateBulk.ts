/** Penerbitan piagam massal: parsing penerima, pencocokan siswa, penomoran unik, berkas. */
import { formatCertificateNumber, type CertificateTemplate } from './certificateTemplate';

export interface BulkRecipient {
  key: string;
  name: string;
  className: string;
  achievement: string;
  studentId?: string | null;
}

/** Nama dinormalkan untuk pencocokan (huruf kecil, tanpa tanda baca). */
export function normalizeName(value: string): string {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Baris tempel manual: satu penerima per baris, "Nama; Kelas; Prestasi". */
export function parseRecipientLines(text: string): BulkRecipient[] {
  return String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [name = '', className = '', achievement = ''] = line.split(/\s*[;|\t]\s*/);
      return {
        key: `line-${index}`,
        name: name.trim(),
        className: className.trim(),
        achievement: achievement.trim()
      };
    })
    .filter((row) => row.name.length > 0);
}

/** Membuang nama ganda (nama + kelas sama). Baris kosong diabaikan. */
export function validateRecipients(rows: readonly BulkRecipient[]): {
  valid: BulkRecipient[];
  duplicates: string[];
} {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  const valid: BulkRecipient[] = [];
  for (const row of rows) {
    const name = row.name.trim();
    if (!name) continue;
    const key = `${normalizeName(name)}|${normalizeName(row.className)}`;
    if (seen.has(key)) {
      duplicates.push(name);
      continue;
    }
    seen.add(key);
    valid.push({ ...row, name });
  }
  return { valid, duplicates };
}

/** Mencocokkan penerima ke data siswa lewat id atau nama lengkap. */
export function matchStudents<T extends { name: string; studentId?: string | null }>(
  rows: readonly T[],
  students: ReadonlyArray<{ id: string; full_name: string }>
): { matched: Array<T & { studentId: string }>; unmatched: T[] } {
  const byName = new Map(students.map((student) => [normalizeName(student.full_name), student.id]));
  const ids = new Set(students.map((student) => student.id));
  const matched: Array<T & { studentId: string }> = [];
  const unmatched: T[] = [];
  for (const row of rows) {
    const id =
      row.studentId && ids.has(row.studentId)
        ? row.studentId
        : byName.get(normalizeName(row.name));
    if (id) matched.push({ ...row, studentId: id });
    else unmatched.push(row);
  }
  return { matched, unmatched };
}

/** Nomor unik berurutan, melewati nomor yang sudah terpakai (tanpa membedakan huruf besar). */
export function assignCertificateNumbers(input: {
  count: number;
  template: Pick<CertificateTemplate, 'certNumberPrefix' | 'certNumberStart' | 'certNumberDigits'>;
  dateIso: string;
  usedNumbers: Iterable<string>;
  maxAttempts?: number;
}): string[] {
  const used = new Set(
    [...input.usedNumbers].map((number) => number.trim().toUpperCase()).filter(Boolean)
  );
  const result: string[] = [];
  const maxAttempts = Math.max(1, input.maxAttempts ?? input.count + used.size + 1000);
  for (let sequence = 1; result.length < input.count && sequence <= maxAttempts; sequence += 1) {
    const candidate = formatCertificateNumber(input.template, sequence, input.dateIso);
    const key = candidate.trim().toUpperCase();
    if (used.has(key)) continue;
    used.add(key);
    result.push(candidate);
  }
  return result;
}

/** Nama berkas aman: piagam-<nomor>-<nama>.pdf. */
export function certificateFileName(number: string, name: string): string {
  const clean = (value: string) =>
    String(value ?? '')
      .normalize('NFKD')
      .replace(/[^\w-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
  const parts = [clean(number), clean(name)].filter(Boolean);
  return `piagam-${parts.join('-') || 'sertifikat'}.pdf`;
}

/** Memotong daftar menjadi bagian berukuran tertentu (batas batch). */
export function chunkList<T>(items: readonly T[], size: number): T[][] {
  const chunkSize = Math.max(1, Math.floor(size));
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }
  return chunks;
}
