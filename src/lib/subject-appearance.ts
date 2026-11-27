import {
  Atom,
  BarChart3,
  Binary,
  BookOpen,
  Brain,
  Braces,
  Calculator,
  Cpu,
  Database,
  FlaskConical,
  FunctionSquare,
  Globe2,
  GraduationCap,
  Languages,
  LineChart,
  Network,
  Sigma,
  Sparkles,
  Terminal,
  type LucideIcon,
} from 'lucide-react';

/** Static class maps — Tailwind cannot generate classes from dynamic strings. */
export interface SubjectColor {
  id: string;
  label: string;
  dot: string;
  soft: string;
  text: string;
  border: string;
  bar: string;
  ring: string;
}

export const SUBJECT_COLORS: SubjectColor[] = [
  { id: 'indigo', label: 'Indigo', dot: 'bg-indigo-500', soft: 'bg-indigo-500/10', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-500/30', bar: 'bg-indigo-500', ring: 'ring-indigo-500/40' },
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-500', soft: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30', bar: 'bg-emerald-500', ring: 'ring-emerald-500/40' },
  { id: 'sky', label: 'Sky', dot: 'bg-sky-500', soft: 'bg-sky-500/10', text: 'text-sky-600 dark:text-sky-400', border: 'border-sky-500/30', bar: 'bg-sky-500', ring: 'ring-sky-500/40' },
  { id: 'violet', label: 'Violet', dot: 'bg-violet-500', soft: 'bg-violet-500/10', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-500/30', bar: 'bg-violet-500', ring: 'ring-violet-500/40' },
  { id: 'amber', label: 'Amber', dot: 'bg-amber-500', soft: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30', bar: 'bg-amber-500', ring: 'ring-amber-500/40' },
  { id: 'rose', label: 'Rose', dot: 'bg-rose-500', soft: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/30', bar: 'bg-rose-500', ring: 'ring-rose-500/40' },
  { id: 'teal', label: 'Teal', dot: 'bg-teal-500', soft: 'bg-teal-500/10', text: 'text-teal-600 dark:text-teal-400', border: 'border-teal-500/30', bar: 'bg-teal-500', ring: 'ring-teal-500/40' },
  { id: 'orange', label: 'Orange', dot: 'bg-orange-500', soft: 'bg-orange-500/10', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-500/30', bar: 'bg-orange-500', ring: 'ring-orange-500/40' },
  { id: 'slate', label: 'Slate', dot: 'bg-slate-500', soft: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-300', border: 'border-slate-500/30', bar: 'bg-slate-500', ring: 'ring-slate-500/40' },
];

export const SUBJECT_ICONS: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  brain: Brain,
  terminal: Terminal,
  sigma: Sigma,
  database: Database,
  'line-chart': LineChart,
  'bar-chart': BarChart3,
  cpu: Cpu,
  atom: Atom,
  binary: Binary,
  braces: Braces,
  calculator: Calculator,
  flask: FlaskConical,
  function: FunctionSquare,
  globe: Globe2,
  graduation: GraduationCap,
  languages: Languages,
  network: Network,
  sparkles: Sparkles,
};

export function subjectColor(id: string | null | undefined): SubjectColor {
  return SUBJECT_COLORS.find((c) => c.id === id) ?? SUBJECT_COLORS[0];
}

export function subjectIcon(id: string | null | undefined): LucideIcon {
  return SUBJECT_ICONS[id ?? 'book-open'] ?? BookOpen;
}

export const DIFFICULTY_LABELS: Record<string, string> = {
  beginner: 'Cơ bản',
  intermediate: 'Trung cấp',
  advanced: 'Nâng cao',
};

export const QUESTION_DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  single: 'Một đáp án',
  multiple: 'Nhiều đáp án',
  boolean: 'Đúng / Sai',
  short: 'Trả lời ngắn',
};
