/**
 * Database row types — mirrors supabase/migrations/0001_schema.sql.
 * Keep in sync when adding a migration.
 */

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';
export type LessonStatus = 'draft' | 'published';
export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';
export type QuestionType = 'single' | 'multiple' | 'boolean' | 'short';
export type QuizScope = 'course' | 'chapter' | 'lesson';
export type QuizKind = 'quiz' | 'inline';
export type AttemptKind = 'quiz' | 'inline' | 'review';
export type AttemptStatus = 'in_progress' | 'submitted' | 'abandoned';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface SubjectRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  color: string;
  icon: string;
  cover_image_path: string | null;
  position: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChapterRow {
  id: string;
  user_id: string;
  subject_id: string;
  title: string;
  description: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface LessonRow {
  id: string;
  user_id: string;
  chapter_id: string;
  title: string;
  description: string;
  content_markdown: string;
  objectives: string[];
  key_concepts: string[];
  summary_markdown: string;
  estimated_minutes: number;
  status: LessonStatus;
  position: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuizSettings {
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  question_count?: number | null;
  time_limit_seconds?: number | null;
  pass_score?: number;
}

export interface QuizRow {
  id: string;
  user_id: string;
  subject_id: string;
  chapter_id: string | null;
  lesson_id: string | null;
  scope: QuizScope;
  kind: QuizKind;
  title: string;
  description: string;
  settings: QuizSettings;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface ShortAnswerKey {
  accepted?: string[];
  case_sensitive?: boolean;
  trim?: boolean;
}

export interface QuestionRow {
  id: string;
  user_id: string;
  quiz_id: string;
  subject_id: string;
  chapter_id: string | null;
  lesson_id: string | null;
  embed_key: string | null;
  type: QuestionType;
  prompt_markdown: string;
  explanation_markdown: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  image_path: string | null;
  answer_key: ShortAnswerKey;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface QuestionOptionRow {
  id: string;
  user_id: string;
  question_id: string;
  label_markdown: string;
  is_correct: boolean;
  position: number;
}

export interface AttemptQuestionSnapshot {
  question_id: string;
  option_order: string[];
}

export interface QuizAttemptRow {
  id: string;
  user_id: string;
  quiz_id: string | null;
  subject_id: string | null;
  kind: AttemptKind;
  status: AttemptStatus;
  title: string;
  question_snapshot: AttemptQuestionSnapshot[];
  question_count: number;
  answered_count: number;
  correct_count: number;
  score_percent: number;
  duration_seconds: number;
  started_at: string;
  submitted_at: string | null;
  created_at: string;
}

/** Frozen copy of a question at answer time — history survives later edits. */
export interface QuestionSnapshot {
  id: string;
  type: QuestionType;
  prompt_markdown: string;
  explanation_markdown: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  image_path: string | null;
  answer_key: ShortAnswerKey;
  options: { id: string; label_markdown: string; is_correct: boolean }[];
  lesson_id: string | null;
  chapter_id: string | null;
  subject_id: string | null;
}

export type AnswerResponse =
  | { option_ids: string[] }
  | { value: boolean }
  | { text: string }
  | Record<string, never>;

export interface AttemptAnswerRow {
  id: string;
  user_id: string;
  attempt_id: string;
  question_id: string | null;
  source_question_id: string;
  question_snapshot: QuestionSnapshot;
  response: AnswerResponse;
  is_correct: boolean;
  is_flagged: boolean;
  time_spent_seconds: number;
  answered_at: string;
}

export interface LessonProgressRow {
  id: string;
  user_id: string;
  lesson_id: string;
  status: ProgressStatus;
  read_seconds: number;
  first_accessed_at: string;
  last_accessed_at: string;
  completed_at: string | null;
}

export interface BookmarkRow {
  id: string;
  user_id: string;
  lesson_id: string;
  anchor: string;
  label: string;
  created_at: string;
}

export interface PersonalNoteRow {
  id: string;
  user_id: string;
  subject_id: string | null;
  chapter_id: string | null;
  lesson_id: string | null;
  question_id: string | null;
  content_markdown: string;
  created_at: string;
  updated_at: string;
}

export type ActivityKind =
  | 'lesson_opened'
  | 'lesson_completed'
  | 'lesson_reopened'
  | 'quiz_submitted'
  | 'review_submitted'
  | 'course_created'
  | 'lesson_created'
  | 'note_created'
  | 'bookmark_created';

export interface ActivityLogRow {
  id: string;
  user_id: string;
  kind: ActivityKind;
  subject_id: string | null;
  lesson_id: string | null;
  attempt_id: string | null;
  title: string;
  meta: Record<string, unknown>;
  occurred_at: string;
}

export interface UserPreferencesRow {
  user_id: string;
  display_name: string;
  theme: ThemePreference;
  font_scale: number;
  content_width: 'comfortable' | 'wide';
  last_lesson_id: string | null;
  last_subject_id: string | null;
  weekly_goal: number;
  updated_at: string;
}

// -- read models (views / functions) ----------------------------------------
export interface SubjectStatsRow {
  subject_id: string;
  user_id: string;
  chapter_count: number;
  lesson_count: number;
  published_lesson_count: number;
  completed_lesson_count: number;
  quiz_count: number;
  attempt_count: number;
  avg_score: number;
  last_activity_at: string | null;
}

export interface ChapterStatsRow {
  chapter_id: string;
  subject_id: string;
  user_id: string;
  lesson_count: number;
  published_lesson_count: number;
  completed_lesson_count: number;
  total_minutes: number;
}

export interface LessonIndexRow {
  lesson_id: string;
  title: string;
  description: string;
  status: LessonStatus;
  estimated_minutes: number;
  position: number;
  updated_at: string;
  chapter_id: string;
  chapter_title: string;
  chapter_position: number;
  subject_id: string;
  subject_title: string;
  subject_color: string;
  subject_icon: string;
  progress_status: ProgressStatus;
  last_accessed_at: string | null;
  completed_at: string | null;
  word_count: number;
}

export interface AttemptOverviewRow {
  attempt_id: string;
  user_id: string;
  quiz_id: string | null;
  subject_id: string | null;
  kind: AttemptKind;
  status: AttemptStatus;
  title: string;
  question_count: number;
  answered_count: number;
  correct_count: number;
  score_percent: number;
  duration_seconds: number;
  started_at: string;
  submitted_at: string | null;
  quiz_title: string;
  quiz_scope: QuizScope | null;
  subject_title: string | null;
  subject_color: string | null;
}

export interface SearchResultRow {
  entity_type: 'subject' | 'chapter' | 'lesson';
  entity_id: string;
  title: string;
  subtitle: string;
  snippet: string;
  subject_id: string;
  lesson_id: string | null;
  rank: number;
}

export interface ActivityDayRow {
  day: string;
  lessons_opened: number;
  lessons_completed: number;
  quizzes_submitted: number;
  total: number;
}

// -- table map ---------------------------------------------------------------
type Generated = 'id' | 'user_id' | 'created_at' | 'updated_at';

export interface TableDefs {
  subjects: {
    Row: SubjectRow;
    Insert: Pick<SubjectRow, 'title'> & Partial<Omit<SubjectRow, Generated>>;
  };
  chapters: {
    Row: ChapterRow;
    Insert: Pick<ChapterRow, 'subject_id' | 'title'> & Partial<Omit<ChapterRow, Generated>>;
  };
  lessons: {
    Row: LessonRow;
    Insert: Pick<LessonRow, 'chapter_id' | 'title'> & Partial<Omit<LessonRow, Generated>>;
  };
  quizzes: {
    Row: QuizRow;
    Insert: Pick<QuizRow, 'subject_id' | 'title'> & Partial<Omit<QuizRow, Generated>>;
  };
  questions: {
    Row: QuestionRow;
    Insert: Pick<QuestionRow, 'quiz_id' | 'subject_id' | 'type' | 'prompt_markdown'> &
      Partial<Omit<QuestionRow, Generated>>;
  };
  question_options: {
    Row: QuestionOptionRow;
    Insert: Pick<QuestionOptionRow, 'question_id' | 'label_markdown'> &
      Partial<Omit<QuestionOptionRow, 'id' | 'user_id'>>;
  };
  quiz_attempts: {
    Row: QuizAttemptRow;
    Insert: Partial<Omit<QuizAttemptRow, 'id' | 'user_id' | 'created_at'>>;
  };
  attempt_answers: {
    Row: AttemptAnswerRow;
    Insert: Pick<AttemptAnswerRow, 'attempt_id' | 'source_question_id'> &
      Partial<Omit<AttemptAnswerRow, 'id' | 'user_id'>>;
  };
  lesson_progress: {
    Row: LessonProgressRow;
    Insert: Pick<LessonProgressRow, 'lesson_id'> &
      Partial<Omit<LessonProgressRow, 'id' | 'user_id'>>;
  };
  bookmarks: {
    Row: BookmarkRow;
    Insert: Pick<BookmarkRow, 'lesson_id'> & Partial<Omit<BookmarkRow, Generated>>;
  };
  personal_notes: {
    Row: PersonalNoteRow;
    Insert: Partial<Omit<PersonalNoteRow, Generated>>;
  };
  activity_log: {
    Row: ActivityLogRow;
    Insert: Pick<ActivityLogRow, 'kind'> & Partial<Omit<ActivityLogRow, 'id' | 'user_id'>>;
  };
  user_preferences: {
    Row: UserPreferencesRow;
    Insert: Partial<Omit<UserPreferencesRow, 'updated_at'>>;
  };
  subject_stats: { Row: SubjectStatsRow; Insert: never };
  chapter_stats: { Row: ChapterStatsRow; Insert: never };
  lesson_index: { Row: LessonIndexRow; Insert: never };
  attempt_overview: { Row: AttemptOverviewRow; Insert: never };
}

export type TableName = keyof TableDefs;
export type RowOf<K extends TableName> = TableDefs[K]['Row'];
export type InsertOf<K extends TableName> = TableDefs[K]['Insert'];
export type UpdateOf<K extends TableName> = Partial<InsertOf<K>>;
