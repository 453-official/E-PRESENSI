// Uji migrasi SQL pada PostgreSQL dalam-memory (PGlite).
// Stub auth dibuat hanya di memori untuk meniru auth.users Supabase.
// Tidak ada data dummy yang dipakai aplikasi produksi.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hash } from 'bcryptjs';
import { PGlite } from '@electric-sql/pglite';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const teacherId = '11111111-1111-4111-8111-111111111111';
const adminId = '22222222-2222-4222-8222-222222222222';

const stubSql = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    file_size_limit bigint
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text not null,
    name text not null,
    owner uuid,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );
  alter table storage.objects enable row level security;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    encrypted_password text,
    email_confirmed_at timestamptz,
    raw_user_meta_data jsonb,
    banned_until timestamptz,
    aud text,
    role text,
    created_at timestamptz,
    updated_at timestamptz
  );
  create table auth.identities (
    id uuid primary key default gen_random_uuid(),
    user_id uuid,
    provider_id text,
    identity_data jsonb,
    provider text,
    last_sign_in_at timestamptz,
    created_at timestamptz,
    updated_at timestamptz
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  $$;
`;

async function createDatabase() {
  const instance = new PGlite();
  await instance.exec(stubSql);
  await instance.exec(read('supabase/migrations/20261129000001_foundation.sql'));
  await instance.exec(read('supabase/migrations/20261129000002_policies_rpc.sql'));
  await instance.exec(read('supabase/migrations/20261129000003_school_settings.sql'));
  await instance.exec(read('supabase/migrations/20261210000003_certificates.sql'));
  await instance.exec(read('supabase/migrations/20261210000004_student_achievements.sql'));
  await instance.exec(read('supabase/migrations/20261210000005_student_groups.sql'));
  await instance.exec(read('supabase/migrations/20261211000006_security_hardening.sql'));
  await instance.exec(read('supabase/migrations/20261211000007_academic.sql'));
  await instance.exec(read('supabase/migrations/20261211000008_exams.sql'));
  await instance.exec(read('supabase/migrations/20261211000009_activities.sql'));
  await instance.exec(read('supabase/migrations/20261211000010_activity_attendance_custom.sql'));
  return instance;
}

const db = await createDatabase();

async function fails(label, fn) {
  try {
    await fn();
  } catch {
    console.log(`  ok  ${label}`);
    return;
  }
  throw new Error(`Gagal: ${label} seharusnya ditolak`);
}

async function claim(userId, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${userId}', false); set role authenticated;`);
  try {
    return await fn();
  } finally {
    await db.exec('reset role;');
  }
}

console.log('Struktur dan RLS');
const structure = await db.query(`
  select count(*)::int as total,
         count(*) filter (where c.relrowsecurity)::int as rls
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relname in (
    'profiles','students','classes','academic_years','student_qr_codes',
    'attendance_records','attendance_schedules','devices','attendance_audit_logs',
    'school_settings'
  );
`);
assert.equal(structure.rows[0].total, 10);
assert.equal(structure.rows[0].rls, 10);
const policies = await db.query("select count(*)::int as n from pg_policies where schemaname = 'public'");
// 36 dari migrasi awal + kebijakan tabel sertifikat/prestasi/kelompok (tidak berubah jumlahnya
// oleh migrasi pengerasan karena kebijakan diganti, bukan ditambah).
assert.ok(policies.rows[0].n >= 36, `jumlah kebijakan ${policies.rows[0].n}`);
const bucket = await db.query("select public, file_size_limit from storage.buckets where id = 'school-assets'");
assert.equal(bucket.rows[0].public, true);
console.log('  ok  10 tabel, RLS aktif pada semua tabel, 36 kebijakan publik, bucket logo publik');

console.log('Data master dan validasi backend');
const seeded = await db.query(`
  insert into academic_years (name, semester, start_date, end_date, is_active)
  values ('2026/2027', 1, '2026-07-01', '2027-06-30', true)
  returning id;
`);
const yearId = seeded.rows[0].id;
await db.exec(`
  insert into classes (name, academic_year_id) values ('7A', '${yearId}');
  insert into students (nis, full_name, class_id)
  values ('UJI001', 'Siswa Uji', (select id from classes where name = '7A'));
  insert into student_qr_codes (student_id, payload)
  values ((select id from students where nis = 'UJI001'), 'QR-UJI-1');
  insert into attendance_schedules (academic_year_id, class_id, attendance_date, session_type, expected_at, late_threshold_at)
  values ('${yearId}', (select id from classes where name = '7A'), '2026-01-01', 'check_in', '07:00', '07:15');
`);
const record = await db.query(`
  insert into attendance_records (student_id, schedule_id, session_type, recorded_at, status, source)
  select s.id, sc.id, 'check_in', '2026-01-01T01:00:00Z', 'present', 'manual'
  from students s, attendance_schedules sc
  where s.nis = 'UJI001' and sc.session_type = 'check_in'
  returning status;
`);
assert.equal(record.rows[0].status, 'late');
console.log('  ok  status terlambat dihitung database dari jadwal WIB');

await fails('satu QR aktif per siswa', () =>
  db.query(`
    insert into student_qr_codes (student_id, payload)
    select id, 'QR-UJI-2' from students where nis = 'UJI001'
  `)
);
await fails('hanya satu tahun pelajaran aktif', () =>
  db.query(`
    insert into academic_years (name, semester, start_date, end_date, is_active)
    values ('2028/2029', 1, '2028-07-01', '2029-06-30', true)
  `)
);
const audit = await db.query('select count(*)::int as n from attendance_audit_logs');
assert.ok(audit.rows[0].n >= 2);
console.log('  ok  constraint unik dan log audit berfungsi');

console.log('RLS dan RPC');
await db.exec(`
  insert into auth.users (id, email, encrypted_password, aud, role, created_at, updated_at)
  values
    ('${teacherId}', 'guru@uji.example', 'hash', 'authenticated', 'authenticated', now(), now()),
    ('${adminId}', 'admin@uji.example', 'hash', 'authenticated', 'authenticated', now(), now());
  insert into public.profiles (id, email, full_name, role, is_active)
  values
    ('${teacherId}', 'guru@uji.example', 'Guru Uji', 'teacher', true),
    ('${adminId}', 'admin@uji.example', 'Admin Uji', 'administrator', true);
`);

await db.exec('reset role; set role anon;');
let publicSettings;
try {
  publicSettings = await db.query('select count(*)::int as n from public.school_settings');
} finally {
  await db.exec('reset role;');
}
assert.equal(publicSettings.rows[0].n, 0);
console.log('  ok  identitas sekolah dapat dibaca publik sebelum data diisi');

await claim(teacherId, () =>
  fails('guru tidak dapat mengubah identitas sekolah', () =>
    db.query("insert into public.school_settings (school_name, npsn) values ('Sekolah Uji', '12345678')")
  )
);
const settingsRow = await claim(adminId, () =>
  db.query(`
    insert into public.school_settings (school_name, npsn, logo_path)
    values ('Sekolah Uji', '12345678', 'logo/current')
    returning id, updated_by
  `)
);
assert.equal(settingsRow.rows[0].id, 'main');
assert.equal(settingsRow.rows[0].updated_by, adminId);
await fails('format NPSN tidak valid ditolak database', () =>
  db.query("update public.school_settings set npsn = 'abc' where id = 'main'")
);
console.log('  ok  hanya administrator yang menulis identitas sekolah; constraint NPSN aktif');

const teacherRead = await claim(teacherId, () => db.query('select count(*)::int as n from students'));
assert.ok(teacherRead.rows[0].n >= 1);
await claim(teacherId, () =>
  fails('guru tidak dapat menambah siswa', () =>
    db.query("insert into students (nis, full_name) values ('UJI999', 'Tidak boleh')")
  )
);
const auditAsTeacher = await claim(teacherId, () =>
  db.query('select * from attendance_audit_logs')
);
assert.equal(auditAsTeacher.rows.length, 0);
console.log('  ok  guru tidak dapat membaca log audit');

// Pengerasan RLS: profil hanya milik sendiri, data khusus admin tidak terbaca guru.
const ownProfile = await claim(teacherId, () => db.query('select id from public.profiles'));
assert.deepEqual(ownProfile.rows.map((row) => row.id), [teacherId]);
const allProfiles = await claim(adminId, () => db.query('select id from public.profiles'));
assert.ok(allProfiles.rows.length >= 2);
await claim(adminId, () =>
  db.exec(`
    insert into public.certificates (student_id, achievement)
    select id, 'Juara Uji' from students where nis = 'UJI001';
    insert into public.student_achievements (student_id, title)
    select id, 'Prestasi Uji' from students where nis = 'UJI001';
    insert into public.student_groups (name) values ('Kelompok Uji');
  `)
);
for (const table of ['certificates', 'student_achievements', 'student_groups']) {
  const asTeacher = await claim(teacherId, () => db.query(`select count(*)::int as n from public.${table}`));
  assert.equal(asTeacher.rows[0].n, 0, `guru membaca ${table}`);
  const asAdmin = await claim(adminId, () => db.query(`select count(*)::int as n from public.${table}`));
  assert.ok(asAdmin.rows[0].n >= 1, `administrator tidak dapat membaca ${table}`);
}
console.log('  ok  guru hanya membaca profilnya sendiri; data khusus admin tertutup untuk guru');

// Akademik: baca untuk pengguna aktif, tulis hanya administrator, nilai unik per siswa.
const academicClass = (await db.query("select id from classes where name = '7A'")).rows[0].id;
const academicStudent = (await db.query("select id from students where nis = 'UJI001'")).rows[0].id;
const subjectId = await claim(adminId, async () => {
  const row = await db.query("insert into public.subjects (name, code) values ('Matematika', 'MTK') returning id");
  return row.rows[0].id;
});
const assessmentId = await claim(adminId, async () => {
  const row = await db.query(
    `insert into public.assessments (subject_id, class_id, academic_year_id, title, kind, weight)
     values ('${subjectId}', '${academicClass}', '${yearId}', 'Ulangan 1', 'sumatif', 2) returning id`
  );
  return row.rows[0].id;
});
await claim(adminId, () =>
  db.query(
    `insert into public.assessment_scores (assessment_id, student_id, score) values ('${assessmentId}', '${academicStudent}', 90)`
  )
);
await fails('satu nilai per siswa per penilaian', () =>
  db.query(
    `insert into public.assessment_scores (assessment_id, student_id, score) values ('${assessmentId}', '${academicStudent}', 80)`
  )
);
const teacherSubjectRead = await claim(teacherId, () => db.query('select count(*)::int as n from public.subjects'));
assert.ok(teacherSubjectRead.rows[0].n >= 1);
await claim(teacherId, () =>
  fails('guru tidak dapat mengisi nilai', () =>
    db.query(
      `insert into public.assessment_scores (assessment_id, student_id, score) values ('${assessmentId}', '${academicStudent}', 70)`
    )
  )
);
const cascade = await claim(adminId, async () => {
  await db.query(`delete from public.subjects where id = '${subjectId}'`);
  const row = await db.query(`select count(*)::int as n from public.assessments where id = '${assessmentId}'`);
  return row.rows[0].n;
});
assert.equal(cascade, 0);
console.log('  ok  akademik: nilai unik per siswa, guru hanya membaca, hapus mapel ikut menghapus penilaian');

// Ujian: peserta otomatis bernomor, penomoran ulang, dan guru tidak bisa mengelola.
const examSubject = await claim(adminId, async () => {
  const row = await db.query("insert into public.subjects (name, code) values ('Bahasa Indonesia', 'BIN') returning id");
  return row.rows[0].id;
});
const examId = await claim(adminId, async () => {
  const row = await db.query(
    `insert into public.exams (name, code, kind, academic_year_id)
     values ('PTS Uji', 'PTS1', 'pts', '${yearId}') returning id`
  );
  return row.rows[0].id;
});
await claim(adminId, () =>
  db.query(
    `insert into public.exam_schedules (exam_id, subject_id, class_id, exam_date, start_time, end_time, room)
     values ('${examId}', '${examSubject}', '${academicClass}', '2026-03-01', '07:30', '09:30', 'R-01')`
  )
);
const generated = await claim(adminId, () => db.query(`select public.generate_exam_participants('${examId}') as n`));
assert.ok(generated.rows[0].n >= 1);
const numbers = await db.query('select participant_number from exam_participants where exam_id = $1 order by participant_number', [examId]);
assert.equal(numbers.rows[0].participant_number, 'PTS1-001');
const renumbered = await claim(adminId, () => db.query(`select public.renumber_exam_participants('${examId}') as n`));
assert.equal(renumbered.rows[0].n, numbers.rows.length);
await claim(teacherId, () =>
  fails('guru tidak dapat mengelola peserta ujian', () =>
    db.query(`select public.generate_exam_participants('${examId}')`)
  )
);
console.log('  ok  ujian: nomor peserta otomatis berurutan, guru tidak dapat mengelola peserta');

// Kegiatan: peserta otomatis & eksternal bernomor, presensi unik per tanggal, guru tidak mengelola.
const activityId = await claim(adminId, async () => {
  const row = await db.query(
    `insert into public.activities (name, code, kind, academic_year_id, location)
     values ('MPLS Uji', 'MPLS', 'mpls', '${yearId}', 'Aula') returning id`
  );
  return row.rows[0].id;
});
const activityGenerated = await claim(adminId, () =>
  db.query(`select public.generate_activity_participants('${activityId}') as n`)
);
assert.ok(activityGenerated.rows[0].n >= 1);
const externalNumber = await claim(adminId, () =>
  db.query(`select public.add_activity_participant('${activityId}', null, 'Peserta Luar', 'Sekolah Lain', 'Kelompok A') as n`)
);
assert.equal(externalNumber.rows[0].n, 'MPLS-002');
await claim(adminId, () =>
  fails('siswa yang sama tidak didaftarkan dua kali', () =>
    db.query(`select public.add_activity_participant('${activityId}', '${academicStudent}')`)
  )
);
const externalId = (await db.query(
  "select id from activity_participants where activity_id = $1 and external_name = 'Peserta Luar'",
  [activityId]
)).rows[0].id;
await claim(adminId, () =>
  db.query(
    `insert into public.activity_attendance (activity_id, participant_id, attendance_date, status)
     values ('${activityId}', '${externalId}', '2026-03-01', 'present')`
  )
);
await fails('satu presensi per peserta per tanggal', () =>
  db.query(
    `insert into public.activity_attendance (activity_id, participant_id, attendance_date, status)
     values ('${activityId}', '${externalId}', '2026-03-01', 'late')`
  )
);
await claim(teacherId, () =>
  fails('guru tidak dapat menambah peserta kegiatan', () =>
    db.query(`select public.add_activity_participant('${activityId}', null, 'Tidak Boleh')`)
  )
);
console.log('  ok  kegiatan: nomor peserta otomatis, presensi unik per tanggal, guru tidak mengelola');

// Presensi kegiatan kustom: jenis bebas, status & kolom tambahan tersimpan.
await claim(adminId, () =>
  db.query(
    `update public.activities
       set kind = 'LDKS Gabungan',
           attendance_config = '{"statuses":[{"value":"present","label":"Hadir"},{"value":"menginap","label":"Menginap"}],"fields":[{"id":"kondisi","label":"Kondisi","type":"text"}],"layout":"detail"}'::jsonb
     where id = '${activityId}'`
  )
);
const customConfig = await db.query('select kind, attendance_config from activities where id = $1', [activityId]);
assert.equal(customConfig.rows[0].kind, 'LDKS Gabungan');
assert.equal(customConfig.rows[0].attendance_config.fields[0].id, 'kondisi');
await claim(adminId, () =>
  db.query(
    `update public.activity_attendance
       set status = 'menginap', meta = '{"kondisi":"Sehat"}'::jsonb
     where participant_id = '${externalId}' and attendance_date = '2026-03-01'`
  )
);
const customAttendance = await db.query(
  'select status, meta from activity_attendance where participant_id = $1',
  [externalId]
);
assert.equal(customAttendance.rows[0].status, 'menginap');
assert.equal(customAttendance.rows[0].meta.kondisi, 'Sehat');
console.log('  ok  kegiatan: jenis bebas, status kustom & kolom tambahan tersimpan');
await claim(teacherId, () =>
  fails('guru tidak dapat membuat akun guru', () =>
    db.query("select public.create_teacher_account('baru@uji.example', 'Guru Baru', '$2b$12$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZabcd12')")
  )
);
console.log('  ok  guru hanya membaca data; tulis dan RPC admin ditolak');

const validHash = await hash('KataSandiUji2026', 10);
const created = await claim(adminId, () =>
  db.query(`select public.create_teacher_account('guru2@uji.example', 'Guru Baru', '${validHash}') as id`)
);
const newUserId = created.rows[0].id;
const newProfile = await db.query('select role, is_active from public.profiles where id = $1', [newUserId]);
assert.equal(newProfile.rows[0].role, 'teacher');
assert.equal(newProfile.rows[0].is_active, true);

await claim(adminId, () =>
  db.query(`select public.set_teacher_active('${newUserId}', false)`)
);
const inactive = await db.query('select is_active from public.profiles where id = $1', [newUserId]);
const banned = await db.query('select banned_until from auth.users where id = $1', [newUserId]);
assert.equal(inactive.rows[0].is_active, false);
assert.ok(banned.rows[0].banned_until);
console.log('  ok  administrator dapat membuat dan menonaktifkan guru');

const studentId = (await db.query("select id from students where nis = 'UJI001'")).rows[0].id;
const newPayload = await claim(adminId, () =>
  db.query(`select public.issue_student_qr_code('${studentId}') as payload`)
);
assert.notEqual(newPayload.rows[0].payload, 'QR-UJI-1');
const qrStates = await db.query('select is_active from student_qr_codes where student_id = $1 order by issued_at', [studentId]);
assert.deepEqual(qrStates.rows.map((row) => row.is_active), [false, true]);
console.log('  ok  penerbitan ulang QR mencabut kartu lama');

await db.query("update auth.users set email = 'admin-baru@uji.example' where id = $1", [adminId]);
const syncedEmail = await db.query('select email from public.profiles where id = $1', [adminId]);
assert.equal(syncedEmail.rows[0].email, 'admin-baru@uji.example');
console.log('  ok  email profil mengikuti email Auth setelah perubahan dikonfirmasi');

console.log('Bootstrap administrator');
const bootstrapDb = await createDatabase();
const bootstrapSql = read('supabase/bootstrap-admin.sql.template')
  .replace('REPLACE_WITH_EMAIL', 'admin@uji.example')
  .replace('REPLACE_WITH_BCRYPT_HASH', await hash('BootstrapAdmin2026', 10))
  .replace('REPLACE_WITH_FULL_NAME', 'Administrator Uji');
await bootstrapDb.exec(bootstrapSql);
const bootProfile = await bootstrapDb.query(
  "select email, full_name, role, is_active from public.profiles where role = 'administrator'"
);
assert.equal(bootProfile.rows.length, 1);
assert.equal(bootProfile.rows[0].email, 'admin@uji.example');
await fails('bootstrap administrator hanya sekali', () => bootstrapDb.exec(bootstrapSql));
await bootstrapDb.close();
console.log('  ok  administrator pertama dibuat sekali dengan hash bcrypt');

await db.close();
console.log('\nSemua pengujian SQL berhasil.');
