import React from 'react';
import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import * as coursesApi from '@/features/courses/api';
import * as lessonsApi from '@/features/lessons/api';
import * as quizzesApi from '@/features/quizzes/api';
import * as attemptsApi from '@/features/quizzes/attempts';
import * as progressApi from '@/features/progress/api';
import * as notesApi from '@/features/notes/api';
import * as analyticsApi from '@/features/analytics/api';
import { searchContent } from '@/features/search/api';
import { getPreferences } from '@/features/settings/api';
import type { SubjectRow } from '@/types/database';
import type { AttemptKind } from '@/types/database';

/**
 * React Query layer over the repository functions. One home for cache keys so
 * mutations can invalidate precisely (and never miss a view that derives from
 * the mutated table).
 */
export const qk = {
  subjects: ['subjects'] as const,
  subject: (id: string) => ['subjects', id] as const,
  subjectStats: ['subject-stats'] as const,
  chapters: (subjectId: string) => ['chapters', subjectId] as const,
  chapterStats: (subjectId: string) => ['chapter-stats', subjectId] as const,
  lesson: (id: string) => ['lessons', id] as const,
  lessonIndex: (subjectId: string) => ['lesson-index', subjectId] as const,
  allLessons: ['lesson-index', 'all'] as const,
  quizzes: (subjectId?: string) => ['quizzes', subjectId ?? 'all'] as const,
  quiz: (id: string) => ['quizzes', 'detail', id] as const,
  quizQuestions: (quizId: string) => ['quiz-questions', quizId] as const,
  lessonQuiz: (lessonId: string) => ['lesson-quiz', lessonId] as const,
  lessonQuestions: (lessonId: string) => ['lesson-questions', lessonId] as const,
  attempts: (subjectId?: string) => ['attempts', subjectId ?? 'all'] as const,
  attempt: (id: string) => ['attempts', 'detail', id] as const,
  inlineAnswers: (quizId: string) => ['inline-answers', quizId] as const,
  mistakes: (subjectId?: string) => ['mistakes', subjectId ?? 'all'] as const,
  progress: ['progress'] as const,
  activity: ['activity'] as const,
  activityDays: ['activity-days'] as const,
  notes: ['notes'] as const,
  bookmarks: ['bookmarks'] as const,
  lessonBookmarks: (lessonId: string) => ['bookmarks', lessonId] as const,
  preferences: ['preferences'] as const,
  search: (query: string) => ['search', query] as const,
};

/** Invalidates every cached view that reads from the given tables. */
export function useTableInvalidator() {
  const queryClient = useQueryClient();
  return React.useCallback(
    (...tables: Array<'subjects' | 'chapters' | 'lessons' | 'quizzes' | 'questions' | 'attempts' | 'progress' | 'activity' | 'notes' | 'bookmarks' | 'preferences'>) => {
      for (const table of tables) {
        switch (table) {
          case 'subjects':
            queryClient.invalidateQueries({ queryKey: qk.subjectStats });
            queryClient.invalidateQueries({ queryKey: ['subjects'] });
            break;
          case 'chapters':
            queryClient.invalidateQueries({ queryKey: ['chapters'] });
            queryClient.invalidateQueries({ queryKey: ['chapter-stats'] });
            queryClient.invalidateQueries({ queryKey: qk.subjectStats });
            break;
          case 'lessons':
            queryClient.invalidateQueries({ queryKey: ['lessons'] });
            queryClient.invalidateQueries({ queryKey: ['lesson-index'] });
            queryClient.invalidateQueries({ queryKey: ['chapter-stats'] });
            queryClient.invalidateQueries({ queryKey: qk.subjectStats });
            break;
          case 'quizzes':
            queryClient.invalidateQueries({ queryKey: ['quizzes'] });
            break;
          case 'questions':
            queryClient.invalidateQueries({ queryKey: ['quiz-questions'] });
            queryClient.invalidateQueries({ queryKey: ['lesson-questions'] });
            break;
          case 'attempts':
            queryClient.invalidateQueries({ queryKey: ['attempts'] });
            queryClient.invalidateQueries({ queryKey: qk.subjectStats });
            break;
          case 'progress':
            queryClient.invalidateQueries({ queryKey: qk.progress });
            queryClient.invalidateQueries({ queryKey: ['lesson-index'] });
            queryClient.invalidateQueries({ queryKey: ['chapter-stats'] });
            queryClient.invalidateQueries({ queryKey: qk.subjectStats });
            break;
          case 'activity':
            queryClient.invalidateQueries({ queryKey: qk.activity });
            queryClient.invalidateQueries({ queryKey: qk.activityDays });
            break;
          case 'notes':
            queryClient.invalidateQueries({ queryKey: qk.notes });
            break;
          case 'bookmarks':
            queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
            break;
          case 'preferences':
            queryClient.invalidateQueries({ queryKey: qk.preferences });
            break;
        }
      }
    },
    [queryClient],
  );
}

// ---------------------------------------------------------------------------
// Courses & chapters
// ---------------------------------------------------------------------------
export function useSubjects(): UseQueryResult<SubjectRow[], Error> {
  return useQuery({ queryKey: qk.subjects, queryFn: coursesApi.listSubjects });
}

export function useSubjectStats() {
  return useQuery({ queryKey: qk.subjectStats, queryFn: coursesApi.listSubjectStats });
}

export function useSubject(id: string | undefined) {
  return useQuery({
    queryKey: qk.subject(id ?? 'none'),
    queryFn: () => coursesApi.getSubject(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useChapters(subjectId: string | undefined) {
  return useQuery({
    queryKey: qk.chapters(subjectId ?? 'none'),
    queryFn: () => coursesApi.listChapters(subjectId ?? ''),
    enabled: Boolean(subjectId),
  });
}

export function useChapterStats(subjectId: string | undefined) {
  return useQuery({
    queryKey: qk.chapterStats(subjectId ?? 'none'),
    queryFn: () => coursesApi.listChapterStats(subjectId ?? ''),
    enabled: Boolean(subjectId),
  });
}

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------
export function useLesson(id: string | undefined) {
  return useQuery({
    queryKey: qk.lesson(id ?? 'none'),
    queryFn: () => lessonsApi.getLesson(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useCourseLessonIndex(subjectId: string | undefined) {
  return useQuery({
    queryKey: qk.lessonIndex(subjectId ?? 'none'),
    queryFn: () => lessonsApi.listCourseLessonIndex(subjectId ?? ''),
    enabled: Boolean(subjectId),
  });
}

export function useAllLessons() {
  return useQuery({ queryKey: qk.allLessons, queryFn: lessonsApi.listAllLessons });
}

export function useLessonProgress() {
  return useQuery({ queryKey: qk.progress, queryFn: progressApi.listProgress });
}

// ---------------------------------------------------------------------------
// Quizzes & questions
// ---------------------------------------------------------------------------
export function useQuizzes(subjectId?: string) {
  return useQuery({ queryKey: qk.quizzes(subjectId), queryFn: () => quizzesApi.listQuizzes(subjectId) });
}

export function useQuiz(id: string | undefined) {
  return useQuery({
    queryKey: qk.quiz(id ?? 'none'),
    queryFn: () => quizzesApi.getQuiz(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useQuizQuestions(quizId: string | undefined) {
  return useQuery({
    queryKey: qk.quizQuestions(quizId ?? 'none'),
    queryFn: () => quizzesApi.listQuestionsWithOptions(quizId ?? ''),
    enabled: Boolean(quizId),
  });
}

export function useLessonInlineQuiz(lessonId: string | undefined) {
  return useQuery({
    queryKey: qk.lessonQuiz(lessonId ?? 'none'),
    queryFn: () => quizzesApi.getInlineQuizForLesson(lessonId ?? ''),
    enabled: Boolean(lessonId),
  });
}

export function useLessonInlineQuestions(lessonId: string | undefined, inlineQuizId?: string | null) {
  return useQuery({
    queryKey: qk.lessonQuestions(lessonId ?? 'none'),
    queryFn: () => quizzesApi.listQuestionsWithOptions(inlineQuizId ?? ''),
    enabled: Boolean(inlineQuizId),
  });
}

export function useInlineAnswers(quizId: string | undefined) {
  return useQuery({
    queryKey: qk.inlineAnswers(quizId ?? 'none'),
    queryFn: () => attemptsApi.loadInlineAnswers(quizId ?? ''),
    enabled: Boolean(quizId),
  });
}

// ---------------------------------------------------------------------------
// Attempts & mistakes
// ---------------------------------------------------------------------------
export function useAttemptHistory(options?: { subjectId?: string; kinds?: AttemptKind[]; limit?: number }) {
  return useQuery({
    queryKey: [...qk.attempts(options?.subjectId), options?.kinds ?? null, options?.limit ?? null],
    queryFn: () => attemptsApi.listAttemptHistory(options),
  });
}

export function useAttemptDetail(id: string | undefined) {
  return useQuery({
    queryKey: qk.attempt(id ?? 'none'),
    queryFn: () => attemptsApi.getAttemptDetail(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useMistakes(subjectId?: string) {
  return useQuery({
    queryKey: qk.mistakes(subjectId),
    queryFn: () => attemptsApi.listMistakes(subjectId),
  });
}

// ---------------------------------------------------------------------------
// Activity & analytics
// ---------------------------------------------------------------------------
export function useActivity(limit = 30) {
  return useQuery({ queryKey: [...qk.activity, limit], queryFn: () => progressApi.listActivity(limit) });
}

export function useActivityByDay(days = 84) {
  return useQuery({ queryKey: [...qk.activityDays, days], queryFn: () => analyticsApi.activityByDay(days) });
}

// ---------------------------------------------------------------------------
// Notes & bookmarks
// ---------------------------------------------------------------------------
export function useAllNotes() {
  return useQuery({ queryKey: qk.notes, queryFn: notesApi.listAllNotes });
}

export function useLessonNotes(lessonId: string | undefined) {
  return useQuery({
    queryKey: [...qk.notes, 'lesson', lessonId ?? 'none'],
    queryFn: () => notesApi.listNotes({ lesson_id: lessonId }),
    enabled: Boolean(lessonId),
  });
}

export function useBookmarks() {
  return useQuery({ queryKey: qk.bookmarks, queryFn: notesApi.listBookmarks });
}

export function useLessonBookmarks(lessonId: string | undefined) {
  return useQuery({
    queryKey: qk.lessonBookmarks(lessonId ?? 'none'),
    queryFn: () => notesApi.listLessonBookmarks(lessonId ?? ''),
    enabled: Boolean(lessonId),
  });
}

// ---------------------------------------------------------------------------
// Preferences & search
// ---------------------------------------------------------------------------
export function usePreferences() {
  return useQuery({ queryKey: qk.preferences, queryFn: getPreferences });
}

export function useSearch(query: string) {
  return useQuery({
    queryKey: qk.search(query),
    queryFn: () => searchContent(query),
    enabled: query.trim().length >= 2,
  });
}
