import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, UserRoundCheck, UserRoundX } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  TextInput
} from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { createTeacherAccount, getTeachers } from '../../lib/api';
import { parseDelimited, parseStudentImportFile, STUDENT_IMPORT_MAX_BYTES } from '../../lib/studentImport';
import { recordActivity } from '../../lib/audit';
import { errorMessage, requireSupabase } from '../../lib/supabase';
import { emailError, nameError, passwordError } from '../../lib/validation';

export function TeachersPage() {
  const { data, loading, error, reload } = useAsyncData(() => getTeachers(), []);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkRows, setBulkRows] = useState<Array<{ name: string; email: string; password: string }>>([]);
  const [bulkResults, setBulkResults] = useState<Array<{ email: string; ok: boolean; message: string }> | null>(null);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const arr = new Uint32Array(10);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => chars[n % chars.length]).join('');
  };

  const onBulkFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFormError(null);
    setBulkResults(null);
    if (file.size > STUDENT_IMPORT_MAX_BYTES) {
      setFormError('Berkas terlalu besar (maksimal 2 MB).');
      return;
    }
    try {
      const text = await parseStudentImportFile(file);
      const rows = parseDelimited(text);
      if (rows.length < 2) {
        setFormError('Berkas kosong atau hanya berisi judul kolom.');
        return;
      }
      const header = rows[0].map((h) => h.trim().toLowerCase());
      const findCol = (...aliases: string[]) => header.findIndex((h) => aliases.includes(h));
      const nameIdx = findCol('nama', 'nama_lengkap', 'name', 'full_name', 'nama guru');
      const emailIdx = findCol('email', 'e-mail', 'surel');
      const passIdx = findCol('password', 'kata sandi', 'sandi', 'password sementara');
      if (nameIdx < 0 || emailIdx < 0) {
        setFormError('Kolom nama dan email wajib ada pada baris judul.');
        return;
      }
      const parsed = rows
        .slice(1)
        .filter((row) => row.some((cell) => cell.trim() !== ''))
        .slice(0, 200)
        .map((row) => ({
          name: (row[nameIdx] ?? '').trim(),
          email: (row[emailIdx] ?? '').trim().toLowerCase(),
          password: passIdx >= 0 ? (row[passIdx] ?? '').trim() : ''
        }));
      setBulkRows(parsed);
    } catch (caught) {
      setFormError(`Gagal membaca berkas: ${errorMessage(caught)}`);
    }
  };

  const runBulkImport = async () => {
    if (bulkBusy || bulkRows.length === 0) return;
    setBulkBusy(true);
    setFormError(null);
    const results: Array<{ email: string; ok: boolean; message: string }> = [];
    let okCount = 0;
    for (const row of bulkRows) {
      const password = row.password || generateTempPassword();
      const invalid = emailError(row.email) ?? nameError(row.name) ?? passwordError(password);
      if (invalid) {
        results.push({ email: row.email || '(email kosong)', ok: false, message: `${row.name || 'Baris'}: ${invalid}` });
        continue;
      }
      try {
        await createTeacherAccount({ email: row.email, fullName: row.name, password });
        okCount += 1;
        results.push({
          email: row.email,
          ok: true,
          message: row.password ? 'Akun dibuat (kata sandi dari berkas)' : `Kata sandi sementara: ${password}`
        });
      } catch (caught) {
        results.push({ email: row.email, ok: false, message: errorMessage(caught) });
      }
    }
    setBulkResults(results);
    void recordActivity('guru-impor-massal', `${okCount} dari ${bulkRows.length} akun dibuat`);
    reload();
    setBulkBusy(false);
  };

  const createTeacher = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = emailError(email) ?? nameError(fullName) ?? passwordError(password);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      // Kata sandi dikirim aman lewat HTTPS ke Edge Function; service_role tidak pernah ke browser.
      await createTeacherAccount({
        email: email.trim(),
        fullName: fullName.trim(),
        password
      });
      setOpen(false);
      setEmail('');
      setFullName('');
      setPassword('');
      void recordActivity('guru-dibuat', email.trim());
      reload();
    } catch (caught) {
      setFormError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (id: string, current: boolean) => {
    setFormError(null);
    const { error: rpcError } = await requireSupabase().rpc('set_teacher_active', {
      p_user_id: id,
      p_active: !current
    });
    if (rpcError) {
      setFormError(errorMessage(rpcError));
      return;
    }
    reload();
  };

  return (
    <>
      <PageHeader
        title="Data Guru"
        subtitle="Pendaftaran publik dinonaktifkan. Akun guru hanya dibuat administrator."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setBulkOpen((value) => !value)}>
              Impor massal
            </Button>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Tambah guru
            </Button>
          </div>
        }
      />
      <ErrorBanner message={error ?? formError} />
      {loading && <LoadingState />}
      {!loading && (
        <Card>
          {!data || data.length === 0 ? (
            <EmptyState title="Belum ada akun guru" description="Gunakan tombol Tambah guru untuk membuat akun." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2">Nama</th>
                    <th className="py-2">Email</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((teacher) => (
                    <tr key={teacher.id}>
                      <td className="py-2 font-medium">{teacher.full_name}</td>
                      <td className="py-2 text-slate-600">{teacher.email ?? '-'}</td>
                      <td className="py-2">
                        <Badge tone={teacher.is_active ? 'success' : 'neutral'}>
                          {teacher.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="py-2 text-right">
                        <Button
                          variant={teacher.is_active ? 'secondary' : 'primary'}
                          onClick={() => toggleActive(teacher.id, teacher.is_active)}
                          aria-label={teacher.is_active ? `Nonaktifkan ${teacher.full_name}` : `Aktifkan ${teacher.full_name}`}
                          title={teacher.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                        >
                          {teacher.is_active ? <UserRoundX className="h-4 w-4" /> : <UserRoundCheck className="h-4 w-4" />}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

            {bulkOpen && (
        <Card className="mb-5">
          <h2 className="font-heading font-semibold text-slate-900">Impor Massal Guru</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            Berkas CSV/TSV/Excel dengan kolom <strong>nama</strong> dan <strong>email</strong> (kolom kata sandi
            opsional; bila kosong dibuatkan sementara dan ditampilkan di hasil untuk dibagikan ke guru terkait).
          </p>
          <input
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,.xls,text/csv,text/tab-separated-values,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            onChange={(event) => void onBulkFile(event)}
            aria-label="Berkas guru untuk impor massal"
            className="mt-3 w-full text-xs text-slate-600 file:mr-2 file:min-h-9 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:text-sm file:font-semibold file:text-white"
          />
          {bulkRows.length > 0 && (
            <p className="mt-2 text-sm text-slate-600">{bulkRows.length} baris terbaca dan siap diimpor.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => void runBulkImport()} loading={bulkBusy} disabled={bulkRows.length === 0}>
              Jalankan impor
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setBulkOpen(false);
                setBulkRows([]);
                setBulkResults(null);
              }}
            >
              Tutup
            </Button>
          </div>
          {bulkResults && (
            <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto text-xs">
              {bulkResults.map((result, resultIdx) => (
                <li key={resultIdx} className={result.ok ? 'text-emerald-700' : 'text-rose-600'}>
                  {result.ok ? '✓' : '×'} {result.email} — {result.message}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
<Modal open={open} title="Tambah akun guru" onClose={() => setOpen(false)}>
        <form onSubmit={createTeacher} className="space-y-4" noValidate>
          <ErrorBanner message={formError} />
          <Field label="Email">
            <TextInput type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="off" />
          </Field>
          <Field label="Nama lengkap">
            <TextInput value={fullName} onChange={(event) => setFullName(event.target.value)} required autoComplete="off" />
          </Field>
          <Field label="Kata sandi awal" hint="Minimal 10 karakter, memuat huruf besar, kecil, dan angka.">
            <TextInput type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="new-password" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" loading={busy}>Buat akun</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
