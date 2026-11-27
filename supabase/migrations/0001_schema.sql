-- ===========================================================================
-- LearnHub · 0001_schema.sql
-- Core relational schema for the personal interactive learning platform.
--
-- Conventions
--   * snake_case identifiers, plural table names, uuid primary keys.
--   * Every personal record carries user_id (defaults to auth.uid()).
--   * `position` columns provide explicit, user-controlled ordering.
--   * JSONB is used only for genuinely flexible payloads (lesson objectives,
--     quiz settings, immutable attempt snapshots, answer responses).
--   * Text + CHECK instead of PG enums so new values do not require a
--     destructive enum migration.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Shared trigger helpers
-- ---------------------------------------------------------------------------
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Assigns the next free `position` when the caller did not supply one.
-- TG_ARGV[0] = optional parent column name ('' for top-level tables).
-- NOTE: in a BEFORE INSERT trigger the new row is not yet in the table, so the
-- parent column must be read from NEW itself (via jsonb), never with a SELECT
-- against the target table.
create or replace function public.tg_assign_position()
returns trigger
language plpgsql
as $$
declare
  parent_col text := coalesce(TG_ARGV[0], '');
  parent_val uuid;
  next_pos   integer;
begin
  if new.position is not null and new.position > 0 then
    return new;
  end if;

  if parent_col = '' then
    execute format(
      'select coalesce(max(position), 0) + 1 from public.%I where user_id = $1',
      TG_TABLE_NAME
    ) into next_pos using new.user_id;
  else
    parent_val := (to_jsonb(new) ->> parent_col)::uuid;
    execute format(
      'select coalesce(max(position), 0) + 1 from public.%I where user_id = $1 and %I = $2',
      TG_TABLE_NAME, parent_col
    ) into next_pos using new.user_id, parent_val;
  end if;

  new.position := next_pos;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- subjects (= courses)
-- ---------------------------------------------------------------------------
create table public.subjects (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title            text not null check (length(btrim(title)) between 1 and 200),
  description      text not null default '',
  category         text not null default 'General',
  difficulty       text not null default 'beginner'
                     check (difficulty in ('beginner', 'intermediate', 'advanced')),
  color            text not null default 'indigo',
  icon             text not null default 'book-open',
  cover_image_path text,
  position         integer not null default 0 check (position >= 0),
  is_archived      boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index subjects_user_position_idx on public.subjects (user_id, position);
create trigger subjects_set_updated_at before update on public.subjects
  for each row execute function public.tg_set_updated_at();
create trigger subjects_assign_position before insert on public.subjects
  for each row execute function public.tg_assign_position('');

-- ---------------------------------------------------------------------------
-- chapters
-- ---------------------------------------------------------------------------
create table public.chapters (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id  uuid not null references public.subjects (id) on delete cascade,
  title       text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '',
  position    integer not null default 0 check (position >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index chapters_subject_position_idx on public.chapters (subject_id, position);
create index chapters_user_idx on public.chapters (user_id);
create trigger chapters_set_updated_at before update on public.chapters
  for each row execute function public.tg_set_updated_at();
create trigger chapters_assign_position before insert on public.chapters
  for each row execute function public.tg_assign_position('subject_id');

-- ---------------------------------------------------------------------------
-- lessons
-- ---------------------------------------------------------------------------
create table public.lessons (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id        uuid not null references public.chapters (id) on delete cascade,
  title             text not null check (length(btrim(title)) between 1 and 200),
  description       text not null default '',
  content_markdown  text not null default '',
  -- Structured, non-prose lesson fragments rendered around the markdown body.
  objectives        jsonb not null default '[]'::jsonb check (jsonb_typeof(objectives) = 'array'),
  key_concepts      jsonb not null default '[]'::jsonb check (jsonb_typeof(key_concepts) = 'array'),
  summary_markdown  text not null default '',
  estimated_minutes integer not null default 10 check (estimated_minutes between 1 and 600),
  status            text not null default 'draft' check (status in ('draft', 'published')),
  position          integer not null default 0 check (position >= 0),
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index lessons_chapter_position_idx on public.lessons (chapter_id, position);
create index lessons_user_idx on public.lessons (user_id);
create index lessons_status_idx on public.lessons (user_id, status);
create trigger lessons_set_updated_at before update on public.lessons
  for each row execute function public.tg_set_updated_at();
create trigger lessons_assign_position before insert on public.lessons
  for each row execute function public.tg_assign_position('chapter_id');

-- ---------------------------------------------------------------------------
-- quizzes
--   kind = 'quiz'   : an explicit assessment created by the learner
--   kind = 'inline' : auto-managed container for questions embedded in a lesson
-- ---------------------------------------------------------------------------
create table public.quizzes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id  uuid not null references public.subjects (id) on delete cascade,
  chapter_id  uuid references public.chapters (id) on delete cascade,
  lesson_id   uuid references public.lessons (id) on delete cascade,
  scope       text not null default 'course' check (scope in ('course', 'chapter', 'lesson')),
  kind        text not null default 'quiz' check (kind in ('quiz', 'inline')),
  title       text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '',
  settings    jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  position    integer not null default 0 check (position >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint quizzes_scope_targets check (
    (scope = 'course'  and chapter_id is null and lesson_id is null) or
    (scope = 'chapter' and chapter_id is not null and lesson_id is null) or
    (scope = 'lesson'  and lesson_id is not null)
  )
);
create index quizzes_subject_idx on public.quizzes (subject_id, position);
create index quizzes_chapter_idx on public.quizzes (chapter_id);
create index quizzes_lesson_idx on public.quizzes (lesson_id);
create unique index quizzes_one_inline_per_lesson on public.quizzes (lesson_id) where kind = 'inline';
create trigger quizzes_set_updated_at before update on public.quizzes
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------------
-- questions (question bank lives inside quizzes; inline questions carry an
-- embed_key referenced from lesson markdown via :::question{key="..."})
-- ---------------------------------------------------------------------------
create table public.questions (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quiz_id              uuid not null references public.quizzes (id) on delete cascade,
  subject_id           uuid not null references public.subjects (id) on delete cascade,
  chapter_id           uuid references public.chapters (id) on delete cascade,
  lesson_id            uuid references public.lessons (id) on delete cascade,
  embed_key            text,
  type                 text not null check (type in ('single', 'multiple', 'boolean', 'short')),
  prompt_markdown      text not null check (length(btrim(prompt_markdown)) > 0),
  explanation_markdown text not null default '',
  difficulty           text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  tags                 text[] not null default '{}',
  image_path           text,
  -- Only used by type = 'short': { "accepted": ["..."], "case_sensitive": false }
  answer_key           jsonb not null default '{}'::jsonb check (jsonb_typeof(answer_key) = 'object'),
  position             integer not null default 0 check (position >= 0),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index questions_quiz_position_idx on public.questions (quiz_id, position);
create index questions_subject_idx on public.questions (subject_id);
create index questions_lesson_idx on public.questions (lesson_id);
create unique index questions_embed_key_uidx on public.questions (quiz_id, embed_key)
  where embed_key is not null;
create trigger questions_set_updated_at before update on public.questions
  for each row execute function public.tg_set_updated_at();
create trigger questions_assign_position before insert on public.questions
  for each row execute function public.tg_assign_position('quiz_id');

create table public.question_options (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id    uuid not null references public.questions (id) on delete cascade,
  label_markdown text not null,
  is_correct     boolean not null default false,
  position       integer not null default 0 check (position >= 0)
);
create index question_options_question_idx on public.question_options (question_id, position);
create trigger question_options_assign_position before insert on public.question_options
  for each row execute function public.tg_assign_position('question_id');

-- ---------------------------------------------------------------------------
-- quiz_attempts — append-only history. An attempt is NEVER overwritten by a
-- later attempt; retries always create a new row.
-- ---------------------------------------------------------------------------
create table public.quiz_attempts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quiz_id           uuid references public.quizzes (id) on delete set null,
  subject_id        uuid references public.subjects (id) on delete set null,
  kind              text not null default 'quiz' check (kind in ('quiz', 'inline', 'review')),
  status            text not null default 'in_progress'
                      check (status in ('in_progress', 'submitted', 'abandoned')),
  title             text not null default '',
  -- Frozen presentation order: [{ "question_id": uuid, "option_order": [uuid] }]
  question_snapshot jsonb not null default '[]'::jsonb check (jsonb_typeof(question_snapshot) = 'array'),
  question_count    integer not null default 0 check (question_count >= 0),
  answered_count    integer not null default 0 check (answered_count >= 0),
  correct_count     integer not null default 0 check (correct_count >= 0),
  score_percent     numeric(5, 2) not null default 0 check (score_percent between 0 and 100),
  duration_seconds  integer not null default 0 check (duration_seconds >= 0),
  started_at        timestamptz not null default now(),
  submitted_at      timestamptz,
  created_at        timestamptz not null default now()
);
create index quiz_attempts_user_started_idx on public.quiz_attempts (user_id, started_at desc);
create index quiz_attempts_quiz_idx on public.quiz_attempts (quiz_id, started_at desc);
create index quiz_attempts_subject_idx on public.quiz_attempts (subject_id);
create unique index quiz_attempts_one_open_inline on public.quiz_attempts (quiz_id, user_id)
  where kind = 'inline' and status = 'in_progress';

-- ---------------------------------------------------------------------------
-- attempt_answers
--   question_id        : live FK, nulled if the question is later deleted
--   source_question_id : immutable id captured at answer time (no FK) so the
--                        historical record and its unique key survive edits
--   question_snapshot  : frozen copy of prompt/options/explanation
-- ---------------------------------------------------------------------------
create table public.attempt_answers (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  attempt_id         uuid not null references public.quiz_attempts (id) on delete cascade,
  question_id        uuid references public.questions (id) on delete set null,
  source_question_id uuid not null,
  question_snapshot  jsonb not null default '{}'::jsonb check (jsonb_typeof(question_snapshot) = 'object'),
  -- { option_ids: [uuid] } | { value: boolean } | { text: string }
  response           jsonb not null default '{}'::jsonb check (jsonb_typeof(response) = 'object'),
  is_correct         boolean not null default false,
  is_flagged         boolean not null default false,
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  answered_at        timestamptz not null default now(),
  constraint attempt_answers_unique_question unique (attempt_id, source_question_id)
);
create index attempt_answers_attempt_idx on public.attempt_answers (attempt_id);
create index attempt_answers_question_idx on public.attempt_answers (question_id);
create index attempt_answers_mistakes_idx on public.attempt_answers (user_id, is_correct);

-- Keeps attempt aggregates consistent with the answer rows (single source of
-- truth = attempt_answers, never the client).
create or replace function public.tg_recompute_attempt()
returns trigger
language plpgsql
as $$
declare
  aid uuid := coalesce(new.attempt_id, old.attempt_id);
begin
  update public.quiz_attempts a
  set answered_count = (
        select count(*) from public.attempt_answers x
        where x.attempt_id = aid and x.response <> '{}'::jsonb
      ),
      correct_count = (
        select count(*) from public.attempt_answers x
        where x.attempt_id = aid and x.is_correct
      ),
      score_percent = case
        when a.question_count > 0 then round(
          100.0 * (select count(*) from public.attempt_answers x
                   where x.attempt_id = aid and x.is_correct) / a.question_count, 2)
        else 0
      end
  where a.id = aid;
  return null;
end;
$$;
create trigger attempt_answers_recompute
  after insert or update or delete on public.attempt_answers
  for each row execute function public.tg_recompute_attempt();

-- ---------------------------------------------------------------------------
-- lesson_progress
-- ---------------------------------------------------------------------------
create table public.lesson_progress (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id         uuid not null references public.lessons (id) on delete cascade,
  status            text not null default 'not_started'
                      check (status in ('not_started', 'in_progress', 'completed')),
  read_seconds      integer not null default 0 check (read_seconds >= 0),
  first_accessed_at timestamptz not null default now(),
  last_accessed_at  timestamptz not null default now(),
  completed_at      timestamptz,
  constraint lesson_progress_unique_lesson unique (user_id, lesson_id)
);
create index lesson_progress_user_status_idx on public.lesson_progress (user_id, status);
create index lesson_progress_last_accessed_idx on public.lesson_progress (user_id, last_accessed_at desc);

create or replace function public.tg_lesson_progress_timestamps()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'completed' then
    new.completed_at := coalesce(old.completed_at, now());
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;
create trigger lesson_progress_timestamps before insert or update on public.lesson_progress
  for each row execute function public.tg_lesson_progress_timestamps();

-- ---------------------------------------------------------------------------
-- bookmarks (lesson level, optionally anchored to a heading)
-- ---------------------------------------------------------------------------
create table public.bookmarks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  anchor     text not null default '',
  label      text not null default '',
  created_at timestamptz not null default now(),
  constraint bookmarks_unique_anchor unique (user_id, lesson_id, anchor)
);
create index bookmarks_user_idx on public.bookmarks (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- personal_notes (attachable to a course / chapter / lesson / question)
-- ---------------------------------------------------------------------------
create table public.personal_notes (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id       uuid references public.subjects (id) on delete cascade,
  chapter_id       uuid references public.chapters (id) on delete cascade,
  lesson_id        uuid references public.lessons (id) on delete cascade,
  question_id      uuid references public.questions (id) on delete cascade,
  content_markdown text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint personal_notes_has_target check (
    subject_id is not null or chapter_id is not null or lesson_id is not null or question_id is not null
  )
);
create index personal_notes_lesson_idx on public.personal_notes (lesson_id, updated_at desc);
create index personal_notes_subject_idx on public.personal_notes (subject_id);
create index personal_notes_chapter_idx on public.personal_notes (chapter_id);
create index personal_notes_question_idx on public.personal_notes (question_id);
create trigger personal_notes_set_updated_at before update on public.personal_notes
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------------
-- activity_log — real events only, powers "recent activity" and the heatmap.
-- References are ON DELETE SET NULL + a title snapshot so history survives
-- content deletion.
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in (
                'lesson_opened', 'lesson_completed', 'lesson_reopened',
                'quiz_submitted', 'review_submitted',
                'course_created', 'lesson_created', 'note_created', 'bookmark_created'
              )),
  subject_id  uuid references public.subjects (id) on delete set null,
  lesson_id   uuid references public.lessons (id) on delete set null,
  attempt_id  uuid references public.quiz_attempts (id) on delete set null,
  title       text not null default '',
  meta        jsonb not null default '{}'::jsonb check (jsonb_typeof(meta) = 'object'),
  occurred_at timestamptz not null default now()
);
create index activity_log_user_time_idx on public.activity_log (user_id, occurred_at desc);
create index activity_log_subject_idx on public.activity_log (subject_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- user_preferences (single row per user)
-- ---------------------------------------------------------------------------
create table public.user_preferences (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name     text not null default 'Learner',
  theme            text not null default 'system' check (theme in ('light', 'dark', 'system')),
  font_scale       numeric(3, 2) not null default 1.0 check (font_scale between 0.85 and 1.4),
  content_width    text not null default 'comfortable' check (content_width in ('comfortable', 'wide')),
  last_lesson_id   uuid references public.lessons (id) on delete set null,
  last_subject_id  uuid references public.subjects (id) on delete set null,
  weekly_goal      integer not null default 5 check (weekly_goal between 1 and 50),
  updated_at       timestamptz not null default now()
);
create trigger user_preferences_set_updated_at before update on public.user_preferences
  for each row execute function public.tg_set_updated_at();
