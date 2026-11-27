-- ===========================================================================
-- LearnHub · 0002_rls.sql
-- Row Level Security: every personal record is readable/writable only by its
-- owner. There is no public access and no anonymous access anywhere.
--
-- Single-user model: the account is pre-created in Supabase Auth (public sign
-- ups disabled). RLS is still enforced per-row so the database stays safe if
-- a second account is ever added.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Ownership integrity: a child row must belong to the same user as its parent.
-- RLS alone cannot express cross-table checks in WITH CHECK cheaply, so we
-- validate ownership with a lightweight trigger.
-- ---------------------------------------------------------------------------
create or replace function public.tg_enforce_parent_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  parent_table text := TG_ARGV[0];
  parent_col   text := TG_ARGV[1];
  parent_owner uuid;
  parent_val   uuid;
begin
  execute format('select $1.%I', parent_col) into parent_val using new;
  if parent_val is null then
    return new;
  end if;
  execute format('select user_id from public.%I where id = $1', parent_table)
    into parent_owner using parent_val;
  if parent_owner is null then
    raise exception 'Parent row % (%) not found', parent_val, parent_table
      using errcode = '23503';
  end if;
  if parent_owner <> new.user_id then
    raise exception 'Cross-owner reference is not allowed (%.%)', TG_TABLE_NAME, parent_col
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger chapters_owner_check before insert or update on public.chapters
  for each row execute function public.tg_enforce_parent_owner('subjects', 'subject_id');
create trigger lessons_owner_check before insert or update on public.lessons
  for each row execute function public.tg_enforce_parent_owner('chapters', 'chapter_id');
create trigger quizzes_owner_check before insert or update on public.quizzes
  for each row execute function public.tg_enforce_parent_owner('subjects', 'subject_id');
create trigger questions_owner_check before insert or update on public.questions
  for each row execute function public.tg_enforce_parent_owner('quizzes', 'quiz_id');
create trigger question_options_owner_check before insert or update on public.question_options
  for each row execute function public.tg_enforce_parent_owner('questions', 'question_id');
create trigger quiz_attempts_owner_check before insert or update on public.quiz_attempts
  for each row execute function public.tg_enforce_parent_owner('quizzes', 'quiz_id');
create trigger attempt_answers_owner_check before insert or update on public.attempt_answers
  for each row execute function public.tg_enforce_parent_owner('quiz_attempts', 'attempt_id');
create trigger lesson_progress_owner_check before insert or update on public.lesson_progress
  for each row execute function public.tg_enforce_parent_owner('lessons', 'lesson_id');
create trigger bookmarks_owner_check before insert or update on public.bookmarks
  for each row execute function public.tg_enforce_parent_owner('lessons', 'lesson_id');
create trigger personal_notes_owner_check before insert or update on public.personal_notes
  for each row execute function public.tg_enforce_parent_owner('lessons', 'lesson_id');

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table public.subjects          enable row level security;
alter table public.chapters          enable row level security;
alter table public.lessons           enable row level security;
alter table public.quizzes           enable row level security;
alter table public.questions         enable row level security;
alter table public.question_options  enable row level security;
alter table public.quiz_attempts     enable row level security;
alter table public.attempt_answers   enable row level security;
alter table public.lesson_progress   enable row level security;
alter table public.bookmarks         enable row level security;
alter table public.personal_notes    enable row level security;
alter table public.activity_log      enable row level security;
alter table public.user_preferences  enable row level security;

-- ---------------------------------------------------------------------------
-- Policies: owner-only SELECT / INSERT / UPDATE / DELETE
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
  owner_tables text[] := array[
    'subjects', 'chapters', 'lessons', 'quizzes', 'questions', 'question_options',
    'quiz_attempts', 'attempt_answers', 'lesson_progress', 'bookmarks',
    'personal_notes', 'activity_log', 'user_preferences'
  ];
begin
  foreach t in array owner_tables loop
    execute format('create policy %I on public.%I for select to authenticated using (user_id = auth.uid())', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid())', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = auth.uid())', t || '_delete', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants (explicit so the schema also works outside Supabase defaults).
-- No grants to anon: unauthenticated clients get nothing.
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;
