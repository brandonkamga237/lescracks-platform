/**
 * One line of an exam text without its marks, for outlines. Unlike `markdownToPlainText`, it
 * keeps section titles (a block may be nothing else) and reads what the visual editor writes.
 */
export function outlineText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*>\s?(\[![^\]]+\])?/gm, '')
    .replace(/^\s*(#{1,6}|[-+*]( \[[ x]\])?|\d+\.)\s+/gm, '')
    .replace(/==(\{\w+\})?|\*\*|~~|(?<!\\)[*`|]/g, '')
    .replace(/\\(.)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
