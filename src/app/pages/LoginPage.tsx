import * as React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/features/auth/AuthContext';
import { env } from '@/lib/env';
import { errorMessage } from '@/lib/utils';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = React.useState(env.backend === 'local' ? 'learner@local.dev' : '');
  const [password, setPassword] = React.useState(env.backend === 'local' ? 'learnhub' : '');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (signInError) {
      setError(errorMessage(signInError, 'Đăng nhập thất bại.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
            LH
          </span>
          <div>
            <h1 className="flex items-center justify-center gap-2 text-xl font-semibold">
              LearnHub <GraduationCap className="size-5 text-primary" />
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Không gian học tập cá nhân dạng giáo trình tương tác
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="surface-card space-y-4 rounded-xl p-6 shadow-sm">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-password">Mật khẩu</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </Button>

          {env.backend === 'local' && (
            <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-2xs leading-relaxed text-muted-foreground">
              Chế độ phát triển cục bộ: tài khoản demo <code className="font-mono">learner@local.dev</code> /
              <code className="font-mono"> learnhub</code> đã được điền sẵn. Với Supabase, hãy dùng tài khoản
              bạn đã tạo trong bảng điều khiển Supabase Auth.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
