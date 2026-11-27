import * as React from 'react';
import { Database, DatabaseZap, Monitor, Moon, RefreshCcw, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/features/auth/AuthContext';
import { seedWorkspace, syncSeedContent, reseedSubject } from '@/features/seed';
import { DEFAULT_PREFERENCES, savePreferences } from '@/features/settings/api';
import { usePreferences, useTableInvalidator } from '@/hooks/queries';
import { useTheme } from '@/lib/theme-context';
import { useToast } from '@/components/ui/toast-context';
import { env } from '@/lib/env';
import { errorMessage } from '@/lib/utils';
import type { ThemePreference } from '@/types/database';

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const preferencesQuery = usePreferences();
  const invalidate = useTableInvalidator();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [displayName, setDisplayName] = React.useState('');
  const [weeklyGoal, setWeeklyGoal] = React.useState(5);
  const [fontScale, setFontScale] = React.useState(1);
  const [wideMode, setWideMode] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [reseeding, setReseeding] = React.useState(false);

  React.useEffect(() => {
    const prefs = preferencesQuery.data;
    if (prefs) {
      setDisplayName(prefs.display_name);
      setWeeklyGoal(prefs.weekly_goal);
      setFontScale(Number(prefs.font_scale) || 1);
      setWideMode(prefs.content_width === 'wide');
    } else if (preferencesQuery.isSuccess) {
      setDisplayName(DEFAULT_PREFERENCES.display_name);
      setWeeklyGoal(DEFAULT_PREFERENCES.weekly_goal);
      setFontScale(1);
      setWideMode(false);
    }
  }, [preferencesQuery.data, preferencesQuery.isSuccess]);

  React.useEffect(() => {
    document.documentElement.style.setProperty('--reading-scale', String(fontScale));
    return () => {
      document.documentElement.style.removeProperty('--reading-scale');
    };
  }, [fontScale]);

  const save = async () => {
    setSaving(true);
    try {
      await savePreferences({
        display_name: displayName.trim() || 'Learner',
        weekly_goal: weeklyGoal,
        font_scale: fontScale,
        content_width: wideMode ? 'wide' : 'comfortable',
        theme,
      });
      invalidate('preferences');
      toast({ title: 'Đã lưu cài đặt', variant: 'success' });
    } catch (error) {
      toast({ title: 'Lưu thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const syncContent = async () => {
    setSyncing(true);
    try {
      const result = await syncSeedContent();
      if (result.updated > 0) {
        invalidate('subjects', 'lessons', 'quizzes', 'questions');
      }
      toast({
        title: result.updated > 0 ? 'Đã đồng bộ nội dung bài học' : 'Không có bài học cần cập nhật',
        description:
          result.updated > 0
            ? `${result.updated} bài đã cập nhật · ${result.skipped} bài giữ nguyên do có chỉnh sửa.`
            : `${result.skipped} bài đã được chỉnh sửa nên được giữ nguyên${result.missing ? ` · ${result.missing} bài chưa có trong workspace` : ''}.`,
        variant: 'success',
      });
    } catch (error) {
      toast({ title: 'Đồng bộ thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  const reseed = async () => {
    setSeeding(true);
    try {
      const result = await seedWorkspace();
      toast({ title: result.seeded ? 'Đã seed khoá học mẫu' : 'Không cần seed', description: result.message, variant: 'success' });
      invalidate('subjects', 'lessons', 'quizzes', 'questions');
    } catch (error) {
      toast({ title: 'Seed thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setSeeding(false);
    }
  };

  const reseedPythonCourse = async () => {
    setReseeding(true);
    try {
      const result = await reseedSubject('Python for Data Science');
      toast({
        title: result.reseeded ? 'Đã cập nhật khoá học' : 'Không có gì thay đổi',
        description: result.message,
        variant: 'success',
      });
      invalidate('subjects', 'lessons', 'quizzes', 'questions');
    } catch (error) {
      toast({ title: 'Cập nhật thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setReseeding(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Cài đặt</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tuỳ chọn cá nhân được đồng bộ qua cơ sở dữ liệu (bảng <code className="font-mono text-xs">user_preferences</code>).
        </p>
      </div>

      {/* Account */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Tài khoản</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user?.email}</p>
              <p className="text-2xs text-muted-foreground">
                {env.backend === 'supabase' ? 'Supabase Auth (đăng nhập bằng email/mật khẩu)' : 'Backend cục bộ PGlite — chỉ dùng cho phát triển'}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => void signOut().then(() => window.location.assign(`${import.meta.env.BASE_URL}login`))}>
              Đăng xuất
            </Button>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-name">Tên hiển thị</Label>
            <Input id="settings-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Learner" />
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Giao diện</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Chủ đề</Label>
            <div className="flex overflow-hidden rounded-lg border border-input">
              {(
                [
                  { value: 'light' as ThemePreference, label: 'Sáng', icon: Sun },
                  { value: 'dark' as ThemePreference, label: 'Tối', icon: Moon },
                  { value: 'system' as ThemePreference, label: 'Theo hệ thống', icon: Monitor },
                ]
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition ${
                    theme === option.value ? 'bg-primary text-primary-foreground' : 'bg-surface text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  <option.icon className="size-3.5" /> {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-font">Cỡ chữ khi đọc ({fontScale.toFixed(2)}×)</Label>
            <input
              id="settings-font"
              type="range"
              min={0.85}
              max={1.4}
              step={0.05}
              value={fontScale}
              onChange={(event) => setFontScale(Number(event.target.value))}
              className="w-full accent-primary"
            />
            <p className="field-hint">Áp dụng cho nội dung bài học, công thức và code block.</p>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-sm">
            <span>
              Chế độ rộng
              <span className="block text-2xs text-muted-foreground">Dùng toàn bộ chiều rộng màn hình khi đọc bài học</span>
            </span>
            <Switch checked={wideMode} onCheckedChange={setWideMode} />
          </label>
        </CardContent>
      </Card>

      {/* Learning goals */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Mục tiêu học tập</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="settings-goal">Số bài học muốn hoàn thành mỗi tuần</Label>
            <Select id="settings-goal" value={String(weeklyGoal)} onChange={(event) => setWeeklyGoal(Number(event.target.value) || 5)}>
              {Array.from({ length: 14 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>{value} bài / tuần</option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Data & backend */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            {env.backend === 'supabase' ? <DatabaseZap className="size-4 text-primary" /> : <Database className="size-4 text-primary" />}
            Dữ liệu & backend
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            Backend hiện tại:{' '}
            <span className="font-semibold text-foreground">
              {env.backend === 'supabase' ? 'Supabase (PostgreSQL + RLS + Storage)' : 'PostgreSQL 16 cục bộ qua PGlite — dữ liệu lưu trong thư mục .localdb/'}
            </span>
            {env.supabaseMisconfigured ? ' · Cảnh báo: đã chọn Supabase nhưng thiếu VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.' : ''}
            <br />
            Để chuyển sang Supabase: điền các biến <code className="font-mono">VITE_SUPABASE_URL</code> và{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> trong file <code className="font-mono">.env</code> rồi{' '}
            <code className="font-mono">VITE_BACKEND=supabase</code>, chạy migration trong{' '}
            <code className="font-mono">supabase/migrations/</code>. Chi tiết xem README.md.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void reseed()} disabled={seeding}>
              <RefreshCcw className={`size-3.5 ${seeding ? 'animate-spin' : ''}`} />
              {seeding ? 'Đang seed…' : 'Seed lại khoá học mẫu (chỉ thêm khoá còn thiếu)'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => void syncContent()} disabled={syncing}>
              <RefreshCcw className={`size-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Đang đồng bộ…' : 'Đồng bộ nội dung bài học'}
            </Button>
            <Button variant="destructive" size="sm" onClick={() => void reseedPythonCourse()} disabled={reseeding}>
              <RefreshCcw className={`size-3.5 ${reseeding ? 'animate-spin' : ''}`} />
              {reseeding ? 'Đang cập nhật…' : 'Cập nhật Python for Data Science theo seed mới'}
            </Button>
          </div>
          <p className="text-2xs leading-relaxed text-muted-foreground">
            Seed an toàn để chạy lại: khoá học đã tồn tại sẽ không bị chạm tới. Đồng bộ nội dung chỉ
            cập nhật những bài còn nguyên bản seed — bài bạn đã tự chỉnh sửa sẽ được giữ nguyên.
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? 'Đang lưu…' : 'Lưu cài đặt'}
        </Button>
      </div>
    </div>
  );
}
