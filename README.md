# LearnHub — Personal Interactive Learning Platform

Nền tảng học tập cá nhân dạng **giáo trình tương tác** (single-user): khoá học → chương → bài học với Markdown + LaTeX, câu hỏi tương tác nhúng trong bài, quiz engine, lịch sử học tập và thống kê. Không đăng ký công khai, không social — chỉ một tài khoản của bạn.

> Giao diện tiếng Việt · Code/tên component/tài liệu kỹ thuật bằng tiếng Anh · Light/Dark mode · Responsive desktop/tablet/mobile.

---

## Kiến trúc

```
src/
  app/            App bootstrap, router (react-router-dom), mọi trang (pages/)
  components/     UI kit (shadcn-style + Radix), layout (sidebar/topbar), charts (SVG thuần)
  features/       Feature-based modules: auth, courses, lessons, content, quizzes,
                  progress, notes, search, settings, seed
  hooks/          React Query hooks (queries.ts) + tiện ích (useDebounce, useMediaQuery)
  lib/            db abstraction (PostgREST-shaped executor), env, supabase client, storage
  types/          database.ts — row types khớp 1:1 với migrations
server/           Dev-only backend: PGlite engine + auth + HTTP API (/__localdb/*)
supabase/
  migrations/     0001 schema · 0002 RLS · 0003 views/functions · 0004 storage
tests/            Integration tests chạy trên PGlite thật (RLS, seed, grading, history…)
```

**Hai backend, một codebase.** Toàn bộ ứng dụng nói chuyện với DB qua interface hình PostgREST
(`src/lib/db`), nên repository code viết một lần chạy trên cả hai:

- `VITE_BACKEND=supabase` → Supabase (PostgreSQL + RLS + Auth + Storage) cho production.
- `VITE_BACKEND=local` → PostgreSQL 16 thật (PGlite/WASM) chạy trong Vite dev server,
  áp dụng **cùng migration + cùng RLS policy** với Supabase; kèm auth demo và API `/__localdb/*`.

Không hardcode dữ liệu khoá học trong React: hai khoá học mẫu được **seed vào PostgreSQL**
qua đúng tầng repository (`src/features/seed`), idempotent (chạy lại chỉ thêm khoá còn thiếu).

## Tính năng đã triển khai

- **Đọc bài học**: sidebar mục lục 2 cấp (mở/đóng chương, dot tiến độ), nội dung Markdown + GFM,
  công thức KaTeX ($…$ và $$…$$), code block có nút chép + highlight, bảng, ảnh, callout
  (`:::info/warning/tip/…`), khối gợi ý `:::reveal`, TOC bên phải, khái niệm chính, ghi chú cá nhân,
  đánh dấu (bookmark), prev/next, "Đánh dấu hoàn thành", theo dõi thời gian đọc tự động.
- **Quản trị nội dung (CRUD đầy đủ)**: khoá học (ảnh bìa upload, màu/icon, thứ tự), chương,
  bài học (nháp/xuất bản, thời gian đọc tự tính, nhân bản, xoá, đổi thứ tự); trình soạn thảo
  Markdown với preview song song + toolbar chèn snippet + quản lý câu hỏi nhúng.
- **Câu hỏi tương tác trong bài**: 4 loại (một đáp án / nhiều đáp án / đúng-sai / trả lời ngắn),
  chấm điểm tức thì, giải thích, làm lại **không ghi đè** lịch sử (mỗi lần làm lại mở phiên mới).
- **Quiz engine**: quiz theo khoá/chương, cài đặt (tráo câu, tráo phương án, số câu lấy từ ngân hàng,
  giới hạn thời gian, điểm đạt), runner tập trung (điều hướng theo câu, đánh dấu xem lại, timer,
  resume lượt làm dở), chấm điểm tự động, xem lại từng câu + giải thích sau nộp.
- **Lịch sử bất biến**: mỗi lượt nộp bài là 1 bản ghi riêng (`quiz_attempts` + `attempt_answers`
  với snapshot đóng băng câu hỏi); mở lại lượt cũ để xem toàn bộ đáp án đã chọn.
- **Ôn lại câu sai**: liệt kê câu có **câu trả lời mới nhất** là sai; tạo phiên review dạng attempt mới,
  lịch sử cũ giữ nguyên.
- **Dashboard & thống kê thật**: tiến độ tổng thể, heatmap hoạt động 12 tuần (dữ liệu từ
  `activity_log`), streak, xu hướng điểm quiz, tiến độ từng khoá — không có số liệu fake.
- **Toàn sàn**: tìm kiếm toàn cục (tiêu đề + nội dung bài, chạy trong PostgreSQL `search_content`),
  bookmark, ghi chú gắn với bài học/câu hỏi, trang tất cả bài học có bộ lọc, cài đặt cá nhân
  (tên hiển thị, theme, cỡ chữ, chiều rộng đọc, mục tiêu tuần) đồng bộ DB.

## Cài đặt (chế độ dev, không cần Supabase)

```bash
npm install
cp .env.example .env   # mặc định VITE_BACKEND=local
npm run dev            # http://localhost:5173
```

- Đăng nhập bằng tài khoản demo dev: **`learner@local.dev` / `learnhub`** (được điền sẵn ở trang login).
- Dữ liệu lưu tại `.localdb/` (git-ignored). Lần đầu chạy sẽ tự seed 2 khoá học mẫu:
  *Python for Data Science* (9 chương · 42 bài · 1 bài mẫu đầy đủ "Vectorization") và
  *Introduction to Artificial Intelligence* (9 chương · 39 bài · 1 bài mẫu đầy đủ "Probability foundations"),
  kèm 2 quiz đầu-terminal và 16 câu hỏi.
- Lệnh hữu ích: `npm run test` (18 integration tests trên PGlite thật), `npm run lint`,
  `npm run typecheck`, `npm run build`, `npm run db:reset` / `db:seed`.

> Lưu ý dev backend: file DB nằm trong `.localdb/pgdata`; session secret nằm ở `.localdb/`.
> Hai thư mục này **phải** tách nhau (plugin đã tự xử lý) vì PGlite yêu cầu data dir sạch.

## Triển khai với Supabase

1. Tạo project trên [supabase.com](https://supabase.com) → copy URL + **anon key** (không bao giờ dùng
   `service_role` trong frontend).
2. Chạy migration theo thứ tự trong SQL Editor (hoặc `supabase db push` với CLI):
   `supabase/migrations/0001_schema.sql` → `0002_rls.sql` → `0003_views_functions.sql` → `0004_storage.sql`.
3. **Tạo tài khoản duy nhất** trong Dashboard → Authentication → Users → *Add user*
   (email + mật khẩu). Vì đăng ký công khai tắt mặc định, đây là cách khởi tạo chính thức.
4. Điền `.env`:

```bash
VITE_BACKEND=supabase
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_SUPABASE_COVER_BUCKET=course-covers
```

5. `npm run dev` rồi đăng nhập bằng tài khoản vừa tạo; mở trang **Cài đặt → Seed lại 2 khoá học mẫu**
   nếu muốn seed nội dung ban đầu (idempotent). Có thể seed tự động bằng cách gọi
   `seedWorkspace()` từ một script Node có `VITE_BACKEND=supabase`.

### Bảo mật

- RLS bật trên **tất cả** 13 bảng; mọi policy là owner-only (`user_id = auth.uid()`), 4 operations.
- Trigger kiểm tra parent-owner chống chèn chéo tài khoản; `security_invoker` cho toàn bộ view.
- Storage `course-covers`: đọc public, ghi/xoá chỉ trong thư mục `{auth.uid()}/`.
- `anon` không được grant gì; service key không bao giờ xuất hiện trong bundle.

## Deploy trên GitHub Pages

1. Hoàn tất cấu hình Supabase ở trên, bao gồm migration và tài khoản đăng nhập.
2. Trong **Settings → Secrets and variables → Actions → Variables** của kho GitHub,
   tạo `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`. Dùng khóa publishable hoặc
   anon của Supabase.
3. Trong **Settings → Pages**, chọn **GitHub Actions** cho mục **Source**.
4. Chạy workflow **Deploy to GitHub Pages** trên nhánh `main` trong tab **Actions**.
   Mỗi lần push lên `main` sẽ tự triển khai lại sau khi cấu hình xong.

## Deploy (Vercel / Cloudflare Pages)

- Framework: **Vite** · Build command: `npm run build` · Output: `dist`.
- Environment variables: `VITE_BACKEND=supabase`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  `VITE_SUPABASE_COVER_BUCKET`. Redirect SPA: thêm rewrite `/* → /index.html` (Vercel tự nhận với
  Vite; Cloudflare Pages thêm `_redirects`: `/* /index.html 200`).
- Node 20+.

## Ghi chú kỹ thuật

- **Thứ tự các bảng** do trigger `tg_assign_position` tự gán khi không truyền `position`
  (đọc cột cha trực tiếp từ `NEW` vì đây là BEFORE INSERT trigger — đã sửa một bug tra cứu
  `NEW.id` trước khi row tồn tại).
- **Aggregate điểm** (`answered_count`, `correct_count`, `score_percent`) do trigger
  `tg_recompute_attempt` tính lại từ `attempt_answers` — client không bao giờ tự ghi số điểm.
- **Snapshot đóng băng**: mỗi đáp án lưu toàn bộ prompt/options/explanation tại thời điểm trả lời,
  nên lịch sử sống sót cả khi câu hỏi bị sửa/xoá (`question_id` FK nullable + `source_question_id`).
- **Tìm kiếm** dùng `search_content()` (ILIKE + `ts_headline` highlight); **heatmap** dùng
  `activity_by_day()`.

## Roadmap gợi ý

- Chạy code Python ngay trong bài (Pyodide) — đã chừa chỗ kiến trúc.
- Export/backup toàn bộ workspace ra JSON/Markdown.
- Thẻ (tags) toàn cục và lọc theo thẻ ở Quiz Center.
