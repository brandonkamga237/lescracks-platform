import { asksAnswer } from '@/lib/examSession';
import type { ExamBlock, ExamBlockType, ExamOutline, ExamStep } from '@/services/types';

interface BlockKind {
  label: string;
  grading: string;
  /** A recall or a file to download asks nothing. */
  scored: boolean;
}

/** What each block is called and who gives its points, as the editor says it. */
export const BLOCK_KINDS: Record<ExamBlockType, BlockKind> = {
  TEXT: { label: 'Consigne', grading: 'Des points seulement s’ils se vérifient dans ce que le candidat rend.', scored: true },
  RECALL: { label: 'Rappel', grading: 'Rien à corriger.', scored: false },
  FILE: { label: 'Fichier', grading: 'Rien à corriger.', scored: false },
  QUIZ: { label: 'Quiz', grading: 'Corrigé automatiquement.', scored: true },
  SHORT: { label: 'Réponse courte', grading: 'Une note est proposée, le correcteur la confirme.', scored: true },
  WRITTEN: { label: 'Réponse rédigée', grading: 'Corrigé par un correcteur.', scored: true },
  CODE: { label: 'Code', grading: 'Corrigé par un correcteur. Le code n’est jamais exécuté.', scored: true },
  SPOT: { label: 'Trouver l’erreur', grading: 'Corrigé automatiquement.', scored: true },
  ORDER: { label: 'Remettre en ordre', grading: 'Corrigé automatiquement.', scored: true },
  LINK: { label: 'Adresse en ligne', grading: 'Corrigé par un correcteur.', scored: true },
  DEPOSIT: { label: 'Dépôt', grading: 'Corrigé par un correcteur.', scored: true },
};

export const BLOCK_TYPES = Object.keys(BLOCK_KINDS) as ExamBlockType[];

export const CODE_LANGUAGES = ['Commandes shell', 'Python', 'Java', 'JavaScript', 'TypeScript', 'SQL', 'YAML', 'Dockerfile', 'Autre'];

const randomId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** The same block again, under its own identifier. */
export const copyBlock = (block: ExamBlock): ExamBlock => ({ ...structuredClone(block), id: randomId() });

export function newBlock(type: ExamBlockType): ExamBlock {
  return {
    id: randomId(),
    type,
    prompt: '',
    points: 0,
    options: type === 'QUIZ' || type === 'ORDER' ? ['', ''] : [],
    correct: [],
    answerKey: '',
    language: type === 'CODE' ? CODE_LANGUAGES[0] : '',
    files: [],
    pasteBlocked: type === 'WRITTEN',
  };
}

export const stepPoints = (step: ExamStep) => step.blocks.reduce((sum, block) => sum + block.points, 0);

/** What the public page tells of a step; the editor's preview tells the same, from the draft. */
export const outlineOf = (steps: ExamStep[]): ExamOutline[] => steps.map((step) => ({
  title: step.title,
  points: stepPoints(step),
  minimumPoints: step.minimumPoints,
  questions: step.blocks.filter(asksAnswer).length,
  typed: step.blocks.some((block) => block.pasteBlocked),
}));

export const totalPoints = (steps: ExamStep[]) => steps.reduce((sum, step) => sum + stepPoints(step), 0);

/** The list with one item moved up or down; unchanged at either end. */
export function moved<T>(list: T[], index: number, offset: number): T[] {
  const target = index + offset;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** A block with one option gone, the right answers still pointing at the same options. */
export function withoutOption(block: ExamBlock, index: number): ExamBlock {
  return {
    ...block,
    options: block.options.filter((_, position) => position !== index),
    correct: block.correct.filter((position) => position !== index).map((position) => (position > index ? position - 1 : position)),
  };
}

/** Lines of code to inspect, with the right answers kept on the lines that still exist. */
export function withLines(block: ExamBlock, source: string): ExamBlock {
  const options = source === '' ? [] : source.split('\n');
  return { ...block, options, correct: block.correct.filter((position) => position < options.length) };
}
