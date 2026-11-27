import * as React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ToastProvider } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { LoadingState } from '@/components/ui/states';
import { AppLayout } from '@/components/layout/AppLayout';
import { syncSeedContent } from '@/features/seed';
import LoginPage from '@/app/pages/LoginPage';
import DashboardPage from '@/app/pages/DashboardPage';
import CoursesPage from '@/app/pages/CoursesPage';
import CourseDetailPage from '@/app/pages/CourseDetailPage';
import AllLessonsPage from '@/app/pages/AllLessonsPage';
import LessonPage from '@/app/pages/LessonPage';
import LessonEditorPage from '@/app/pages/LessonEditorPage';
import QuizCenterPage from '@/app/pages/QuizCenterPage';
import QuizEditorPage from '@/app/pages/QuizEditorPage';
import QuizRunPage from '@/app/pages/QuizRunPage';
import QuizResultPage from '@/app/pages/QuizResultPage';
import AttemptRunnerPage from '@/app/pages/AttemptRunnerPage';
import HistoryPage from '@/app/pages/HistoryPage';
import ReviewMistakesPage from '@/app/pages/ReviewMistakesPage';
import BookmarksPage from '@/app/pages/BookmarksPage';
import NotesPage from '@/app/pages/NotesPage';
import SearchPage from '@/app/pages/SearchPage';
import SettingsPage from '@/app/pages/SettingsPage';
import NotFoundPage from '@/app/pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState label="Đang kiểm tra phiên đăng nhập…" className="min-h-screen" />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <AppLayout>{children}</AppLayout>;
}

const CONTENT_SYNC_KEY = 'learnhub:seed-content-sync:v2';

function AppRoutes() {
  const { user } = useAuth();

  // Upgrade untouched seed lessons to the current revision once per browser.
  // The sync itself refuses to touch lessons with learner edits, so this can
  // never overwrite notes, progress or manual changes.
  React.useEffect(() => {
    if (!user) return;
    try {
      if (window.localStorage.getItem(CONTENT_SYNC_KEY)) return;
    } catch {
      // Storage unavailable — still attempt the safe sync.
    }
    let alive = true;
    void syncSeedContent()
      .then((result) => {
        if (!alive) return;
        if (result.updated > 0) {
          void queryClient.invalidateQueries();
        }
        // Only remember completion once every seed lesson exists; if the
        // workspace is still being seeded we retry on the next load.
        if (result.missing === 0) {
          try {
            window.localStorage.setItem(CONTENT_SYNC_KEY, new Date().toISOString());
          } catch {
            // Ignore storage failures.
          }
        }
      })
      .catch((error) => {
        console.warn('[learnhub:sync] content sync skipped:', error);
      });
    return () => {
      alive = false;
    };
  }, [user]);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <RequireAuth>
            <DashboardPage />
          </RequireAuth>
        }
      />
      <Route
        path="/courses"
        element={
          <RequireAuth>
            <CoursesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/courses/:subjectId"
        element={
          <RequireAuth>
            <CourseDetailPage />
          </RequireAuth>
        }
      />
      <Route
        path="/lessons"
        element={
          <RequireAuth>
            <AllLessonsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/lessons/:lessonId"
        element={
          <RequireAuth>
            <LessonPage />
          </RequireAuth>
        }
      />
      <Route
        path="/lessons/:lessonId/edit"
        element={
          <RequireAuth>
            <LessonEditorPage />
          </RequireAuth>
        }
      />
      <Route
        path="/quiz"
        element={
          <RequireAuth>
            <QuizCenterPage />
          </RequireAuth>
        }
      />
      <Route
        path="/quiz/:quizId/edit"
        element={
          <RequireAuth>
            <QuizEditorPage />
          </RequireAuth>
        }
      />
      <Route
        path="/quiz/:quizId/run"
        element={
          <RequireAuth>
            <QuizRunPage />
          </RequireAuth>
        }
      />
      <Route
        path="/run/:attemptId"
        element={
          <RequireAuth>
            <AttemptRunnerPage />
          </RequireAuth>
        }
      />
      <Route
        path="/attempts/:attemptId"
        element={
          <RequireAuth>
            <QuizResultPage />
          </RequireAuth>
        }
      />
      <Route
        path="/history"
        element={
          <RequireAuth>
            <HistoryPage />
          </RequireAuth>
        }
      />
      <Route
        path="/history/:attemptId"
        element={
          <RequireAuth>
            <QuizResultPage />
          </RequireAuth>
        }
      />
      <Route
        path="/review"
        element={
          <RequireAuth>
            <ReviewMistakesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/bookmarks"
        element={
          <RequireAuth>
            <BookmarksPage />
          </RequireAuth>
        }
      />
      <Route
        path="/notes"
        element={
          <RequireAuth>
            <NotesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/search"
        element={
          <RequireAuth>
            <SearchPage />
          </RequireAuth>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>
        }
      />
      <Route
        path="*"
        element={
          <RequireAuth>
            <NotFoundPage />
          </RequireAuth>
        }
      />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <TooltipProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </QueryClientProvider>
        </TooltipProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
