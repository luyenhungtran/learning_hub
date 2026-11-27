import type {
  AnswerResponse,
  QuestionOptionRow,
  QuestionRow,
  QuestionType,
  ShortAnswerKey,
} from '@/types/database';

/**
 * Pure grading logic — shared by the quiz runner, inline lesson questions and
 * the mistake-review flow, and covered by unit tests.
 *
 * Single-choice / True-False : exactly the one correct option.
 * Multiple-select            : exact set match (all-or-nothing, no partial credit).
 * Short answer               : normalised string match against accepted answers,
 *                              with numeric comparison for numeric answers.
 */

export interface GradableQuestion {
  type: QuestionType;
  answer_key: ShortAnswerKey;
  options: Pick<QuestionOptionRow, 'id' | 'is_correct'>[];
}

export function isAnswered(response: AnswerResponse | undefined | null): boolean {
  if (!response) return false;
  if ('option_ids' in response) return Array.isArray(response.option_ids) && response.option_ids.length > 0;
  if ('text' in response) return typeof response.text === 'string' && response.text.trim().length > 0;
  return false;
}

export function normalizeAnswer(value: string, caseSensitive = false): string {
  const collapsed = value.trim().replace(/\s+/g, ' ');
  return caseSensitive ? collapsed : collapsed.toLocaleLowerCase();
}

function numericEqual(a: string, b: string): boolean {
  const parse = (value: string) => Number(value.replace(',', '.').replace(/\s/g, ''));
  const na = parse(a);
  const nb = parse(b);
  if (!Number.isFinite(na) || !Number.isFinite(nb)) return false;
  return Math.abs(na - nb) < 1e-9;
}

export function gradeAnswer(question: GradableQuestion, response: AnswerResponse): boolean {
  if (!isAnswered(response)) return false;

  if (question.type === 'short') {
    if (!('text' in response)) return false;
    const accepted = question.answer_key.accepted ?? [];
    const caseSensitive = question.answer_key.case_sensitive ?? false;
    const given = normalizeAnswer(response.text, caseSensitive);
    return accepted.some((candidate) => {
      const expected = normalizeAnswer(candidate, caseSensitive);
      return given === expected || numericEqual(given, expected);
    });
  }

  if (!('option_ids' in response)) return false;
  const selected = new Set(response.option_ids);
  const correct = question.options.filter((o) => o.is_correct).map((o) => o.id);

  if (question.type === 'single' || question.type === 'boolean') {
    return selected.size === 1 && correct.length === 1 && selected.has(correct[0]);
  }

  // multiple
  if (correct.length === 0) return false;
  if (selected.size !== correct.length) return false;
  return correct.every((id) => selected.has(id));
}

export function correctOptionIds(question: GradableQuestion): string[] {
  return question.options.filter((o) => o.is_correct).map((o) => o.id);
}

export interface AnswerTextQuestion {
  type: QuestionType;
  answer_key: ShortAnswerKey;
  options: Array<{ id: string; label_markdown: string; is_correct: boolean }>;
}

export function correctAnswerText(question: AnswerTextQuestion): string {
  if (question.type === 'short') {
    return (question.answer_key.accepted ?? []).join(' · ');
  }
  return question.options
    .filter((o) => o.is_correct)
    .map((o) => o.label_markdown)
    .join(' · ');
}

export function emptyResponse(type: QuestionType): AnswerResponse {
  return type === 'short' ? { text: '' } : { option_ids: [] };
}

export function toggleOption(
  response: AnswerResponse,
  optionId: string,
  type: QuestionType,
): AnswerResponse {
  const current = 'option_ids' in response ? response.option_ids : [];
  if (type === 'multiple') {
    return {
      option_ids: current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId],
    };
  }
  return { option_ids: [optionId] };
}

export function questionToGradable(
  question: Pick<QuestionRow, 'type' | 'answer_key'>,
  options: Pick<QuestionOptionRow, 'id' | 'is_correct'>[],
): GradableQuestion {
  return { type: question.type, answer_key: question.answer_key ?? {}, options };
}
