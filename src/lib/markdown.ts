/**
 * A small Markdown parser for guides, policies and posts written in the admin portal.
 * Supports ## and ### headings, paragraphs, bullet and numbered lists, tables, **bold**, *italic*,
 * [links](https://...), > short answer box, ! note box, ^ small print, and ==placeholder== (text still to be filled in).
 * It returns plain data that <Markdown> turns into React elements, so a post can never inject HTML.
 */
export type Inline =
  | { type: 'text'; text: string }
  | { type: 'strong' | 'em' | 'placeholder'; children: Inline[] }
  | { type: 'link'; href: string; children: Inline[] };

export type Block =
  | { type: 'heading'; level: 2 | 3; id: string; text: string }
  | { type: 'paragraph' | 'answer' | 'note' | 'smallPrint'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] };

const INLINE =
  /\*\*(.+?)\*\*|(?<!\*)\*(?!\s)(.+?)\*(?!\*)|==(.+?)==|\[([^\]]+)\]\(((?:https?:\/\/|mailto:|\/(?!\/)|[a-z0-9-]+\.html)[^\s)]*|\/)\)/i;

export function parseInline(text: string): Inline[] {
  const match = INLINE.exec(text);
  if (!match) return text ? [{ type: 'text', text }] : [];
  const [whole, strong, em, placeholder, label, href] = match;
  const before = text.slice(0, match.index);
  const after = text.slice(match.index + whole.length);
  const node: Inline =
    label !== undefined && href !== undefined
      ? { type: 'link', href: href.replace(/^([a-z0-9-]+)\.html/i, '/$1'), children: parseInline(label) }
      : strong !== undefined
        ? { type: 'strong', children: parseInline(strong) }
        : em !== undefined
          ? { type: 'em', children: parseInline(em) }
          : { type: 'placeholder', children: parseInline(placeholder ?? '') };
  return [...(before ? [{ type: 'text' as const, text: before }] : []), node, ...parseInline(after)];
}

/** Text without its formatting. */
export const plainText = (text: string): string => {
  const flatten = (nodes: Inline[]): string =>
    nodes.map((n) => (n.type === 'text' ? n.text : flatten(n.children))).join('');
  return flatten(parseInline(text));
};

const BULLET = /^\s*[-*]\s+/;
const NUMBER = /^\s*\d+[.)]\s+/;
const TABLE = /^\|/;
const ANSWER = /^>\s?/;
const NOTE = /^!\s?/;
const SMALL_PRINT = /^\^\s+/;
const HEADING = /^(#{2,3})\s+(.*)/;
const STARTS_BLOCK = [HEADING, BULLET, NUMBER, TABLE, ANSWER, NOTE, SMALL_PRINT];

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  const usedIds = new Set<string>();
  let i = 0;

  /** Consume lines while they match, with the marker removed. */
  const takeWhile = (marker: RegExp) => {
    const taken: string[] = [];
    for (let line = lines[i]; line !== undefined && marker.test(line); line = lines[++i]) {
      taken.push(line.replace(marker, ''));
    }
    return taken;
  };
  const uniqueId = (text: string) => {
    const base =
      plainText(text)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) || 'section';
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
    usedIds.add(id);
    return id;
  };

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const heading = HEADING.exec(line);
    if (!line.trim()) {
      i++;
    } else if (heading) {
      const text = heading[2] ?? '';
      blocks.push({ type: 'heading', level: heading[1] === '##' ? 2 : 3, id: uniqueId(text), text });
      i++;
    } else if (BULLET.test(line)) {
      blocks.push({ type: 'list', ordered: false, items: takeWhile(BULLET) });
    } else if (NUMBER.test(line)) {
      blocks.push({ type: 'list', ordered: true, items: takeWhile(NUMBER) });
    } else if (TABLE.test(line)) {
      const [head = [], ...rows] = takeWhile(TABLE)
        .filter((row) => !/^\s*:?-{2,}/.test(row))
        .map((row) =>
          row
            .replace(/\|\s*$/, '')
            .split('|')
            .map((cell) => cell.trim()),
        );
      blocks.push({ type: 'table', head, rows });
    } else if (ANSWER.test(line)) {
      blocks.push({ type: 'answer', text: takeWhile(ANSWER).join(' ') });
    } else if (NOTE.test(line)) {
      blocks.push({ type: 'note', text: takeWhile(NOTE).join(' ') });
    } else if (SMALL_PRINT.test(line)) {
      blocks.push({ type: 'smallPrint', text: takeWhile(SMALL_PRINT).join(' ') });
    } else {
      const text = [line.trim()];
      i++;
      for (let next = lines[i]; next?.trim() && !STARTS_BLOCK.some((r) => r.test(next ?? '')); next = lines[++i]) {
        text.push(next.trim());
      }
      blocks.push({ type: 'paragraph', text: text.join(' ') });
    }
  }
  return blocks;
}
