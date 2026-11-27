-- ===========================================================================
-- LearnHub · 0003_views_functions.sql
-- Read models (views) and server-side helpers.
--
-- All views use security_invoker = true (PG15+) so the querying role's RLS
-- policies apply to the underlying tables — a view must never become a way
-- to bypass row level security.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Per-course statistics
-- ---------------------------------------------------------------------------
create or replace view public.subject_stats
with (security_invoker = true) as
select
  s.id as subject_id,
  s.user_id,
  (select count(*) from public.chapters c where c.subject_id = s.id) as chapter_count,
  (select count(*) from public.lessons l
     join public.chapters c on c.id = l.chapter_id
    where c.subject_id = s.id) as lesson_count,
  (select count(*) from public.lessons l
     join public.chapters c on c.id = l.chapter_id
    where c.subject_id = s.id and l.status = 'published') as published_lesson_count,
  (select count(*) from public.lesson_progress p
     join public.lessons l on l.id = p.lesson_id
     join public.chapters c on c.id = l.chapter_id
    where c.subject_id = s.id and p.status = 'completed') as completed_lesson_count,
  (select count(*) from public.quizzes q
    where q.subject_id = s.id and q.kind = 'quiz') as quiz_count,
  (select count(*) from public.quiz_attempts a
    where a.subject_id = s.id and a.kind = 'quiz' and a.status = 'submitted') as attempt_count,
  (select coalesce(round(avg(a.score_percent), 1), 0) from public.quiz_attempts a
    where a.subject_id = s.id and a.kind = 'quiz' and a.status = 'submitted') as avg_score,
  (select max(al.occurred_at) from public.activity_log al where al.subject_id = s.id) as last_activity_at
from public.subjects s;

-- ---------------------------------------------------------------------------
-- Per-chapter statistics
-- ---------------------------------------------------------------------------
create or replace view public.chapter_stats
with (security_invoker = true) as
select
  c.id as chapter_id,
  c.subject_id,
  c.user_id,
  (select count(*) from public.lessons l where l.chapter_id = c.id) as lesson_count,
  (select count(*) from public.lessons l where l.chapter_id = c.id and l.status = 'published') as published_lesson_count,
  (select count(*) from public.lesson_progress p
     join public.lessons l on l.id = p.lesson_id
    where l.chapter_id = c.id and p.status = 'completed') as completed_lesson_count,
  (select coalesce(sum(l.estimated_minutes), 0) from public.lessons l where l.chapter_id = c.id) as total_minutes
from public.chapters c;

-- ---------------------------------------------------------------------------
-- Flattened lesson index (lesson + chapter + subject + progress)
-- Powers: All Lessons, course tree, prev/next navigation, resume.
-- ---------------------------------------------------------------------------
create or replace view public.lesson_index
with (security_invoker = true) as
select
  l.id as lesson_id,
  l.title,
  l.description,
  l.status,
  l.estimated_minutes,
  l.position,
  l.updated_at,
  l.chapter_id,
  c.title as chapter_title,
  c.position as chapter_position,
  c.subject_id,
  s.title as subject_title,
  s.color as subject_color,
  s.icon as subject_icon,
  coalesce(p.status, 'not_started') as progress_status,
  p.last_accessed_at,
  p.completed_at,
  (length(l.content_markdown) - length(replace(l.content_markdown, ' ', '')) + 1) as word_count
from public.lessons l
join public.chapters c on c.id = l.chapter_id
join public.subjects s on s.id = c.subject_id
left join public.lesson_progress p on p.lesson_id = l.id;

-- ---------------------------------------------------------------------------
-- Attempt overview (history list)
-- ---------------------------------------------------------------------------
create or replace view public.attempt_overview
with (security_invoker = true) as
select
  a.id as attempt_id,
  a.user_id,
  a.quiz_id,
  a.subject_id,
  a.kind,
  a.status,
  a.title,
  a.question_count,
  a.answered_count,
  a.correct_count,
  a.score_percent,
  a.duration_seconds,
  a.started_at,
  a.submitted_at,
  coalesce(q.title, a.title, 'Đã xoá') as quiz_title,
  q.scope as quiz_scope,
  s.title as subject_title,
  s.color as subject_color
from public.quiz_attempts a
left join public.quizzes q on q.id = a.quiz_id
left join public.subjects s on s.id = a.subject_id;

-- ---------------------------------------------------------------------------
-- Global search across courses, chapters, lessons and lesson content.
-- SECURITY INVOKER (default) => RLS of the caller applies.
-- ---------------------------------------------------------------------------
create or replace function public.search_content(p_query text, p_limit integer default 30)
returns table (
  entity_type text,
  entity_id   uuid,
  title       text,
  subtitle    text,
  snippet     text,
  subject_id  uuid,
  lesson_id   uuid,
  rank        real
)
language sql
stable
as $$
  with q as (
    select '%' || btrim(coalesce(p_query, '')) || '%' as pat, btrim(coalesce(p_query, '')) as raw
  )
  select * from (
    select 'subject'::text as entity_type, s.id as entity_id, s.title, s.category as subtitle,
           left(s.description, 180) as snippet, s.id as subject_id, null::uuid as lesson_id,
           case when s.title ilike q.pat then 3.0 else 1.5 end as rank
    from public.subjects s, q
    where q.raw <> '' and (s.title ilike q.pat or s.description ilike q.pat or s.category ilike q.pat)

    union all

    select 'chapter', c.id, c.title, s.title,
           left(c.description, 180), c.subject_id, null::uuid,
           case when c.title ilike q.pat then 2.5 else 1.2 end
    from public.chapters c
    join public.subjects s on s.id = c.subject_id, q
    where q.raw <> '' and (c.title ilike q.pat or c.description ilike q.pat)

    union all

    select 'lesson', l.id, l.title, s.title || ' · ' || c.title,
           case
             when l.content_markdown ilike q.pat then
               ts_headline('simple', l.content_markdown, plainto_tsquery('simple', q.raw),
                           'StartSel=**,StopSel=**,MaxFragments=1,MaxWords=26,MinWords=10')
             else left(l.description, 180)
           end,
           c.subject_id, l.id,
           case when l.title ilike q.pat then 2.0 else 1.0 end
    from public.lessons l
    join public.chapters c on c.id = l.chapter_id
    join public.subjects s on s.id = c.subject_id, q
    where q.raw <> '' and (l.title ilike q.pat or l.description ilike q.pat or l.content_markdown ilike q.pat)
  ) results
  order by rank desc, title asc
  limit greatest(1, least(coalesce(p_limit, 30), 100));
$$;

-- ---------------------------------------------------------------------------
-- Daily activity buckets for the dashboard heatmap / streaks.
-- ---------------------------------------------------------------------------
create or replace function public.activity_by_day(p_days integer default 84)
returns table (day date, lessons_opened bigint, lessons_completed bigint, quizzes_submitted bigint, total bigint)
language sql
stable
as $$
  with days as (
    select (current_date - (greatest(1, least(coalesce(p_days, 84), 365)) - 1) + offs)::date as day
    from generate_series(0, greatest(1, least(coalesce(p_days, 84), 365)) - 1) as offs
  )
  select d.day,
         count(*) filter (where a.kind = 'lesson_opened'),
         count(*) filter (where a.kind = 'lesson_completed'),
         count(*) filter (where a.kind in ('quiz_submitted', 'review_submitted')),
         count(a.id)
  from days d
  left join public.activity_log a on a.occurred_at::date = d.day
  group by d.day
  order by d.day;
$$;

grant select on public.subject_stats, public.chapter_stats, public.lesson_index, public.attempt_overview to authenticated;
grant execute on function public.search_content(text, integer) to authenticated;
grant execute on function public.activity_by_day(integer) to authenticated;
