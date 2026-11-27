import { cn } from '@/lib/utils';
import type { ActivityDayRow } from '@/types/database';

const LEVEL_CLASSES = [
  'bg-muted',
  'bg-primary/25',
  'bg-primary/45',
  'bg-primary/70',
  'bg-primary',
];

function levelOf(total: number): number {
  if (total <= 0) return 0;
  if (total <= 1) return 1;
  if (total <= 3) return 2;
  if (total <= 6) return 3;
  return 4;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/** GitHub-style activity heatmap for the last `weeks` weeks. */
export function ActivityHeatmap({ days, weeks = 12 }: { days: ActivityDayRow[]; weeks?: number }) {
  const trimmed = days.slice(-weeks * 7);
  // Pad the front so the grid always starts on Monday (getDay(): Sun=0 → shift to 6).
  const first = trimmed[0] ? new Date(trimmed[0].day) : null;
  const lead = first ? (first.getDay() + 6) % 7 : 0;
  const cells: Array<ActivityDayRow | null> = [
    ...Array.from({ length: lead }, () => null),
    ...trimmed,
  ];
  const columns: Array<Array<ActivityDayRow | null>> = [];
  for (let i = 0; i < cells.length; i += 7) columns.push(cells.slice(i, i + 7));

  const monthLabels: Array<{ index: number; label: string }> = [];
  let lastMonth = -1;
  columns.forEach((column, index) => {
    const firstDay = column.find((cell) => cell !== null);
    if (!firstDay) return;
    const month = new Date(firstDay.day).getMonth();
    if (month !== lastMonth) {
      lastMonth = month;
      monthLabels.push({ index, label: new Date(firstDay.day).toLocaleDateString('vi-VN', { month: 'short' }) });
    }
  });

  return (
    <div className="overflow-x-auto">
      <div className="min-w-max">
        <div className="relative mb-1 h-4">
          {monthLabels.map(({ index, label }) => (
            <span
              key={`${index}-${label}`}
              className="absolute text-2xs text-muted-foreground"
              style={{ left: `${index * 18}px` }}
            >
              {label}
            </span>
          ))}
        </div>
        <div className="flex gap-[3px]">
          {columns.map((column, columnIndex) => (
            <div key={columnIndex} className="flex flex-col gap-[3px]">
              {Array.from({ length: 7 }, (_, row) => {
                const cell = column[row] ?? null;
                if (!cell) {
                  return <div key={row} className="size-[15px] rounded-sm bg-transparent" />;
                }
                const level = levelOf(cell.total);
                const title = `${new Date(cell.day).toLocaleDateString('vi-VN')}: ${cell.total} hoạt động (mở ${cell.lessons_opened}, hoàn thành ${cell.lessons_completed}, quiz ${cell.quizzes_submitted})`;
                return (
                  <div
                    key={row}
                    title={title}
                    className={cn('size-[15px] rounded-sm transition-colors', LEVEL_CLASSES[level])}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-3 text-2xs text-muted-foreground">
          <span className="flex gap-[3px]">
            {WEEKDAY_LABELS.map((label, index) => (
              <span key={label} className="w-[15px] text-center" aria-hidden>
                {index % 2 === 1 ? label : ''}
              </span>
            ))}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-2xs text-muted-foreground">
          <span>Ít</span>
          {LEVEL_CLASSES.map((cls) => (
            <span key={cls} className={cn('size-[10px] rounded-sm', cls)} />
          ))}
          <span>Nhiều</span>
        </div>
      </div>
    </div>
  );
}

/** Circular progress indicator. */
export function ProgressRing({
  value,
  size = 84,
  strokeWidth = 8,
  label,
  className,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={clamped >= 70 ? 'stroke-success' : clamped >= 40 ? 'stroke-primary' : 'stroke-warning'}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-semibold">{clamped}%</span>
        {label && <span className="text-2xs text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}

/** Horizontal bar list (course/chapter progress, score history). */
export function BarList({
  items,
  emptyLabel = 'Chưa có dữ liệu',
}: {
  items: Array<{ label: string; value: number; max: number; caption?: string; color?: string }>;
  emptyLabel?: string;
}) {
  if (items.length === 0) {
    return <p className="text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = item.max > 0 ? Math.round((item.value / item.max) * 100) : 0;
        return (
          <div key={item.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="truncate text-xs font-medium">{item.label}</span>
              <span className="shrink-0 text-2xs text-muted-foreground">
                {item.caption ?? `${item.value}/${item.max} · ${pct}%`}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={item.color ?? 'bg-primary'}
                style={{ width: `${pct}%`, height: '100%' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Small SVG line chart for score trends across attempts. */
export function ScoreTrendLine({ scores }: { scores: number[] }) {
  if (scores.length < 2) {
    return <p className="text-xs text-muted-foreground">Cần ít nhất 2 lượt làm bài để vẽ xu hướng điểm.</p>;
  }
  const width = 560;
  const height = 140;
  const padding = { top: 12, right: 12, bottom: 20, left: 30 };
  const maxIndex = scores.length - 1;
  const x = (index: number) =>
    padding.left + (index / maxIndex) * (width - padding.left - padding.right);
  const y = (score: number) =>
    padding.top + (1 - score / 100) * (height - padding.top - padding.bottom);
  const points = scores.map((score, index) => `${x(index)},${y(score)}`).join(' ');
  const area = `${padding.left},${y(0)} ${points} ${x(maxIndex)},${height - padding.bottom}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Xu hướng điểm quiz">
      {[0, 50, 100].map((tick) => (
        <g key={tick}>
          <line x1={padding.left} x2={width - padding.right} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeDasharray="3 3" />
          <text x={padding.left - 6} y={y(tick) + 3} textAnchor="end" className="fill-muted-foreground text-[9px]">
            {tick}
          </text>
        </g>
      ))}
      <polygon points={area} className="fill-primary/10" />
      <polyline points={points} fill="none" strokeWidth="2" className="stroke-primary" strokeLinejoin="round" />
      {scores.map((score, index) => (
        <circle key={index} cx={x(index)} cy={y(score)} r="3" className="fill-primary">
          <title>{`Lượt ${index + 1}: ${score}%`}</title>
        </circle>
      ))}
    </svg>
  );
}
