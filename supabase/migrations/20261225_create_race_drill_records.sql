-- Race Control: per-student drill records
-- Applied to Supabase project yvthxrkvqlbeqrxfymyt.
create table if not exists public.race_drill_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.weekly_planning(id) on delete cascade,
  student_id uuid not null references public.race_students(id) on delete cascade,
  correct_count integer not null default 0 check (correct_count >= 0),
  total_questions integer not null check (total_questions > 0),
  notes text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint race_drill_records_correct_lte_total check (correct_count <= total_questions),
  constraint race_drill_records_session_student_unique unique (session_id, student_id)
);
create index if not exists idx_race_drill_records_session on public.race_drill_records(session_id);
create index if not exists idx_race_drill_records_student on public.race_drill_records(student_id);
alter table public.race_drill_records enable row level security;
drop policy if exists race_drill_read_scoped on public.race_drill_records;
create policy race_drill_read_scoped on public.race_drill_records for select to authenticated
using (
  private.current_app_role() in ('SUPERADMIN','ATASAN','MTC')
  and exists (select 1 from public.app_users au where au.auth_user_id=auth.uid() and au.active=true and au.module_scope='ALL')
  and exists (select 1 from public.weekly_planning wp where wp.id=race_drill_records.session_id
    and (private.current_app_role() in ('SUPERADMIN','ATASAN') or private.has_branch_access(wp.branch_id)))
);
drop policy if exists race_drill_insert_scoped on public.race_drill_records;
create policy race_drill_insert_scoped on public.race_drill_records for insert to authenticated
with check (
  private.can_write_data()
  and exists (select 1 from public.weekly_planning wp join public.race_students rs on rs.id=race_drill_records.student_id
    where wp.id=race_drill_records.session_id and wp.status='Finalized'
    and wp.rombel_id=rs.rombel_id and wp.branch_id=rs.branch_id and private.has_branch_access(wp.branch_id))
);
drop policy if exists race_drill_update_scoped on public.race_drill_records;
create policy race_drill_update_scoped on public.race_drill_records for update to authenticated
using (private.can_write_data() and exists (select 1 from public.weekly_planning wp
  where wp.id=race_drill_records.session_id and private.has_branch_access(wp.branch_id)))
with check (
  private.can_write_data()
  and exists (select 1 from public.weekly_planning wp join public.race_students rs on rs.id=race_drill_records.student_id
    where wp.id=race_drill_records.session_id and wp.status='Finalized'
    and wp.rombel_id=rs.rombel_id and wp.branch_id=rs.branch_id and private.has_branch_access(wp.branch_id))
);
