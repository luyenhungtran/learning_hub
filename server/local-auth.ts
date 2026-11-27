import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

/**
 * Dev-only authentication for the offline backend.
 *
 * Mirrors the shape of a Supabase session so the frontend auth layer is
 * identical in both modes. Tokens are HMAC signed with a secret persisted in
 * the (git-ignored) local database directory, so sessions survive a restart of
 * the dev server. This is NOT a production auth system.
 */

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;

export interface LocalSession {
  access_token: string;
  user: { id: string; email: string };
  expires_at: number;
}

export class LocalAuth {
  private readonly secret: Buffer;

  constructor(
    dataDir: string,
    private readonly userId: string,
    private readonly email: string,
    private readonly password: string,
  ) {
    mkdirSync(dataDir, { recursive: true });
    const secretPath = path.join(dataDir, 'session-secret.key');
    if (existsSync(secretPath)) {
      this.secret = readFileSync(secretPath);
    } else {
      this.secret = randomBytes(32);
      writeFileSync(secretPath, this.secret, { mode: 0o600 });
    }
  }

  private sign(payload: string): string {
    return createHmac('sha256', this.secret).update(payload).digest('base64url');
  }

  signIn(email: string, password: string): LocalSession | null {
    const emailOk = email.trim().toLowerCase() === this.email.toLowerCase();
    const a = Buffer.from(password);
    const b = Buffer.from(this.password);
    const passwordOk = a.length === b.length && timingSafeEqual(a, b);
    if (!emailOk || !passwordOk) return null;
    const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
    const payload = `${this.userId}.${expiresAt}`;
    return {
      access_token: `${payload}.${this.sign(payload)}`,
      user: { id: this.userId, email: this.email },
      expires_at: expiresAt,
    };
  }

  verify(token: string | null | undefined): { id: string; email: string } | null {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [userId, expiresAt, signature] = parts;
    const expected = this.sign(`${userId}.${expiresAt}`);
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
    if (Number(expiresAt) * 1000 < Date.now()) return null;
    if (userId !== this.userId) return null;
    return { id: this.userId, email: this.email };
  }

  get demoEmail(): string {
    return this.email;
  }
}
