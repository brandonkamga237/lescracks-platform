import { headingId } from '@/lib/articleMarkdown';

export interface LessonSection {
  id: string;
  title: string;
}

const FENCE = /^ {0,3}(```|~~~)/;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*$/;

/** One address per title, two titles that read the same told apart. */
export function anchorNames(): (title: string) => string {
  const seen = new Map<string, number>();
  return (title) => {
    const id = headingId(title);
    const count = (seen.get(id) ?? 0) + 1;
    seen.set(id, count);
    return count === 1 ? id : `${id}-${count}`;
  };
}

/** Calls `onHeading` for the titles of the text itself: not those of a code, nor of a block of panels. */
function eachLine(markdown: string, onHeading: (level: number, title: string) => string | void): string {
  let fenced = false;
  let depth = 0;
  return markdown.split('\n').map((line) => {
    if (FENCE.test(line)) { fenced = !fenced; return line; }
    if (fenced) return line;
    if (line.trim() === ':::') { depth = Math.max(0, depth - 1); return line; }
    if (/^:::[a-z]/.test(line)) { depth += 1; return line; }
    const heading = depth === 0 ? HEADING.exec(line) : null;
    return heading ? onHeading(heading[1].length, heading[2]) ?? line : line;
  }).join('\n');
}

/**
 * A course imported from one file keeps `##` for its lessons, so their sections start at `###` and
 * would be drawn as small print. The highest title of a lesson is always a section, the next one a
 * part of it, and there is nothing deeper.
 */
export function levelHeadings(markdown: string): string {
  let top = 6;
  eachLine(markdown, (level) => { top = Math.min(top, level); });
  return eachLine(markdown, (level, title) => `${level === top ? '##' : '###'} ${title}`);
}

const plain = (title: string) => title.replace(/:icon\[[a-z-]+\]\s*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/==\{\w+\}|[*`]|==|\\(?=[^\w\s])/g, '').trim();

/** The sections of a lesson whose titles were levelled, for its table of contents. */
export function lessonSections(markdown: string): LessonSection[] {
  const sections: LessonSection[] = [];
  const name = anchorNames();
  eachLine(markdown, (level, title) => {
    const text = plain(title);
    const id = name(text);
    if (level === 2) sections.push({ id, title: text });
  });
  return sections;
}
