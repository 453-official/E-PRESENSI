-- Akademik & penilaian: mata pelajaran, guru pengampu, penilaian, dan nilai siswa.
-- Semua tabel additive; tidak mengubah data existing.

create table if not exists public.subjects (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 2 and 80),
  code       text not null default '' check (char_length(code) <= 20),
  created_at timestamptz not null default now(),
  unique (name)
);

create table if not exists public.teaching_assignments (
  id               uuid primary key default gen_random_uuid(),
  subject_id       uuid not null references public.subjects (id) on delete cascade,
  class_id         uuid not null references public.classes (id) on delete cascade,
  teacher_id       uuid references public.profiles (id) on delete set null,
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  created_at       timestamptz not null default now(),
  unique (subject_id, class_id, academic_year_id)
);

create index if not exists teaching_assignments_class_idx
  on public.teaching_assignments (class_id);
create index if not exists teaching_assignments_teacher_idx
  on public.teaching_assignments (teacher_id);

create table if not exists public.assessments (
  id               uuid primary key default gen_random_uuid(),
  subject_id       uuid not null references public.subjects (id) on delete cascade,
  class_id         uuid not null references public.classes (id) on delete cascade,
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  title            text not null check (char_length(btrim(title)) between 1 and 120),
  kind             text not null default 'tugas'
    check (kind in ('tugas', 'praktik', 'proyek', 'formatif', 'sumatif', 'pts', 'pas')),
  weight           numeric(5, 2) not null default 1 check (weight > 0 and weight <= 100),
  max_score        numeric(6, 2) not null default 100 check (max_score > 0),
  assessed_on      date not null default current_date,
  created_at       timestamptz not null default now()
);

create index if not exists assessments_class_subject_idx
  on public.assessments (class_id, subject_id, assessed_on desc);

create table if not exists public.assessment_scores (
  id            uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  score         numeric(6, 2) check (score >= 0),
  note          text not null default '' check (char_length(note) <= 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (assessment_id, student_id)
);

create index if not exists assessment_scores_student_idx
  on public.assessment_scores (student_id);

drop trigger if exists assessment_scores_updated_at on public.assessment_scores;
create trigger assessment_scores_updated_at
  before update on public.assessment_scores
  for each row execute function public.set_updated_at();

-- RLS: baca untuk pengguna aktif; tulis hanya administrator (pola yang sama dengan tabel lain).
alter table public.subjects enable row level security;
alter table public.teaching_assignments enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_scores enable row level security;

grant select, insert, update, delete on public.subjects to authenticated;
grant select, insert, update, delete on public.teaching_assignments to authenticated;
grant select, insert, update, delete on public.assessments to authenticated;
grant select, insert, update, delete on public.assessment_scores to authenticated;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['subjects', 'teaching_assignments', 'assessments', 'assessment_scores']
  loop
    execute format('drop policy if exists %I_select on public.%I', tbl, tbl);
    execute format(
      'create policy %I_select on public.%I for select to authenticated using (public.is_admin() or public.is_active_user())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_insert on public.%I', tbl, tbl);
    execute format(
      'create policy %I_insert on public.%I for insert to authenticated with check (public.is_admin())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_update on public.%I', tbl, tbl);
    execute format(
      'create policy %I_update on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_delete on public.%I', tbl, tbl);
    execute format(
      'create policy %I_delete on public.%I for delete to authenticated using (public.is_admin())',
      tbl, tbl
    );
  end loop;
end
$$;
