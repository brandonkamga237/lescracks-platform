export const PANEL_KINDS = ['files', 'compare', 'steps', 'reveal', 'trace'] as const;
export type PanelKind = (typeof PANEL_KINDS)[number];

export interface PanelText {
  title: string;
  body: string;
}

interface PanelsText {
  kind: PanelKind;
  /** What stands before the first panel: only a trace has it, the code it runs. */
  lead: string;
  panels: PanelText[];
  raw: string;
}

const OPEN = new RegExp(`^:::(${PANEL_KINDS.join('|')})[ \\t]*$`);
const ANY_OPEN = /^:::[a-z]/;
const FENCE = /^ {0,3}(```|~~~)/;
const TITLE = /^\+\+\+(?:[ \t]+(.*))?$/;

/**
 * The block opened on the first line of `src`, or null when it is not one or is never closed:
 *
 *   :::steps
 *   +++ The title of a panel
 *   Its text, in Markdown, which may hold another block
 *   :::
 */
export function readPanels(src: string): PanelsText | null {
  const lines = src.split('\n');
  const open = OPEN.exec(lines[0]);
  if (!open) return null;
  const lead: string[] = [];
  const panels: { title: string; lines: string[] }[] = [];
  let depth = 0;
  let fenced = false;
  for (let at = 1; at < lines.length; at += 1) {
    const line = lines[at];
    if (FENCE.test(line)) fenced = !fenced;
    if (!fenced) {
      if (line.trim() === ':::') {
        if (depth === 0) {
          return {
            kind: open[1] as PanelKind,
            lead: lead.join('\n').trim(),
            panels: panels.map((panel) => ({ title: panel.title, body: panel.lines.join('\n').trim() })),
            raw: lines.slice(0, at + 1).join('\n') + (at + 1 < lines.length ? '\n' : ''),
          };
        }
        depth -= 1;
      } else if (ANY_OPEN.test(line)) depth += 1;
      const title = depth === 0 ? TITLE.exec(line) : null;
      if (title) {
        panels.push({ title: (title[1] ?? '').trim(), lines: [] });
        continue;
      }
    }
    (panels.length ? panels[panels.length - 1].lines : lead).push(line);
  }
  return null;
}

export interface TraceStep {
  from: number;
  to: number;
  values: { name: string; value: string }[];
  /** What this step prints; empty when it prints nothing. */
  output: string;
}

/** The title of a trace panel: `4-5 | total = 200 ; nom = "Awa" | what it prints`. */
export function readTraceStep(title: string): TraceStep {
  const [lines = '', values = '', ...output] = title.split('|').map((part) => part.trim());
  const range = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(lines);
  const from = range ? Number(range[1]) : 0;
  return {
    from,
    to: range?.[2] ? Math.max(from, Number(range[2])) : from,
    values: values.split(';').map((pair) => pair.trim()).filter(Boolean).map((pair) => {
      const equal = pair.indexOf('=');
      return equal < 0 ? { name: pair, value: '' } : { name: pair.slice(0, equal).trim(), value: pair.slice(equal + 1).trim() };
    }),
    output: output.join('|').trim(),
  };
}

export interface CodeInfo {
  language: string | null;
  title: string;
  /** Lines to bring forward, as written: `3,7-9`. */
  marked: string;
}

/** The words after the fence: ```java Caisse.java {4-6} */
export function readCodeInfo(info: string): CodeInfo {
  const marked = /\s*\{([\d\s,-]+)\}\s*$/.exec(info);
  const [language = '', ...title] = (marked ? info.slice(0, marked.index) : info).trim().split(/\s+/);
  return { language: language || null, title: title.join(' '), marked: marked ? marked[1].replace(/\s/g, '') : '' };
}

export function writeCodeInfo({ language, title, marked }: CodeInfo): string {
  // Without a language, the title would be read as one.
  return [language || (title || marked ? 'text' : ''), title.trim(), marked ? `{${marked}}` : ''].filter(Boolean).join(' ');
}

/** `3,7-9` as ranges, the nonsense left out. */
export function markedLines(marked: string): { from: number; to: number }[] {
  return marked.split(',').map((part) => /^(\d+)(?:-(\d+))?$/.exec(part)).filter((part): part is RegExpExecArray => Boolean(part))
    .map((part) => ({ from: Number(part[1]), to: Number(part[2] ?? part[1]) })).filter(({ from, to }) => from > 0 && to >= from);
}
