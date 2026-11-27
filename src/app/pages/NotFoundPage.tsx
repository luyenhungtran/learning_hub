import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Compass className="size-7" />
      </span>
      <div>
        <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Đường dẫn bạn truy cập không tồn tại hoặc đã bị đổi tên.
        </p>
      </div>
      <div className="flex gap-2">
        <Link to="/" className={buttonVariants()}>Về Dashboard</Link>
        <Link to="/courses" className={buttonVariants({ variant: 'outline' })}>Danh sách khoá học</Link>
      </div>
    </div>
  );
}
