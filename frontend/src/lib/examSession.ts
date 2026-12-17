import type { ExamBlock } from '@/services/types';

/** What a candidate has put under one block: text, the ticked positions, or the files of code. */
export type Answer = string | number[] | Record<string, string>;
export type Answers = Record<string, Answer | undefined>;

/** The kinds that expect something to be typed, ticked, ordered or sent. */
export const asksAnswer = (block: ExamBlock) => !['TEXT', 'RECALL', 'FILE'].includes(block.type);

export function isAnswered(block: ExamBlock, answer: Answer | undefined): boolean {
  if (answer === undefined) return false;
  if (typeof answer === 'string') return answer.trim().length > 0;
  if (Array.isArray(answer)) return answer.length > 0;
  // Starter files left as they were are not an answer.
  return Object.entries(answer).some(([name, content]) => {
    const starter = block.files.find((file) => file.name === name)?.content ?? '';
    return content.trim().length > 0 && content !== starter;
  });
}

/** Minutes before the end at which the candidate is told the time. */
export const REMINDERS = [60, 30, 10];

/** The reminder passed between two readings of the clock, if any: the nearest to the end wins. */
export function reminderPassed(before: number, after: number, duration: number): number | null {
  const passed = REMINDERS.filter((minutes) => minutes * 60 < duration && before > minutes * 60 && after <= minutes * 60);
  return passed.length ? Math.min(...passed) : null;
}

export function formatRemaining(seconds: number): string {
  const left = Math.max(0, seconds);
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(left / 3600);
  const rest = `${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}

/**
 * The order in which a candidate first sees the stages to sort. It depends only on the block,
 * so a reload shows the same list, and it is never the right one already.
 */
export function shuffled(count: number, seed: string): number[] {
  let state = [...seed].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const next = () => { state = (state * 1103515245 + 12345) >>> 0; return state; };
  const order = Array.from({ length: count }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = (next() >>> 16) % (index + 1);
    [order[index], order[other]] = [order[other], order[index]];
  }
  if (count > 1 && order.every((value, index) => value === index)) order.push(order.shift()!);
  return order;
}

/** « 3 h », « 1 h 30 », « 45 minutes ». */
export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} minutes`;
  return `${hours} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
}
