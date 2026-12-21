import { createContext, type ReactNode } from 'react';

/** What draws a lesson's question from its key. The reading screen provides it; elsewhere a reference shows nothing. */
export const QuestionRefContext = createContext<((key: string) => ReactNode) | null>(null);
