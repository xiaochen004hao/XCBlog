/**
 * 轻量 Markdown 解析器（无依赖）。仅输出结构化数据，渲染由 components/Markdown.tsx 完成。
 * 支持：标题 / 段落 / 列表（含任务列表）/ 引用与提示块（> [!NOTE]）/ 围栏代码 / 表格 / 分隔线 / 图片，
 * 行内：加粗 / 斜体 / 删除线 / 行内代码 / 链接。
 */
export type CalloutKind = "note" | "tip" | "warning" | "important";

export type Block =
  | { type: "heading"; level: 2 | 3 | 4; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: { text: string; task?: boolean; checked?: boolean }[] }
  | { type: "quote"; text: string }
  | { type: "callout"; kind: CalloutKind; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "image"; alt: string; src: string }
  | { type: "hr" };

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "section";

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

const isTableSep = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

const calloutMap: Record<string, CalloutKind> = { NOTE: "note", TIP: "tip", WARNING: "warning", IMPORTANT: "important" };

const cache = new Map<string, Block[]>();

export function parseMarkdown(source: string): Block[] {
  const hit = cache.get(source);
  if (hit) return hit;

  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  const usedIds = new Map<string, number>();
  let i = 0;

  const uniqueId = (text: string) => {
    const base = slugify(text);
    const n = usedIds.get(base) ?? 0;
    usedIds.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = /^```\s*([\w+-]*)/.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++; // 跳过结束围栏；未闭合时视为到文末
      blocks.push({ type: "code", lang: fence[1] || "text", code: code.join("\n") });
      continue;
    }

    const heading = /^(#{2,4})\s+(.+?)\s*#*$/.exec(line);
    if (heading) {
      const text = heading[2];
      blocks.push({ type: "heading", level: heading[1].length as 2 | 3 | 4, text, id: uniqueId(text) });
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const img = /^!\[([^\]]*)\]\(([^)\s]+)[^)]*\)\s*$/.exec(line);
    if (img) {
      blocks.push({ type: "image", alt: img[1], src: img[2] });
      i++;
      continue;
    }

    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""));
      const tag = /^\[!(NOTE|TIP|WARNING|IMPORTANT)\]\s*$/i.exec(quote[0]);
      if (tag) blocks.push({ type: "callout", kind: calloutMap[tag[1].toUpperCase()], text: quote.slice(1).join("\n").trim() });
      else blocks.push({ type: "quote", text: quote.join("\n").trim() });
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(splitRow(lines[i++]));
      blocks.push({ type: "table", head, rows });
      continue;
    }

    const listMatch = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(line);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[2]);
      const items: { text: string; task?: boolean; checked?: boolean }[] = [];
      while (i < lines.length) {
        const m = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i]);
        if (!m || /\d/.test(m[2]) !== ordered) {
          // 缩进续行并入上一项
          if (m === null && /^\s{2,}\S/.test(lines[i]) && items.length) {
            items[items.length - 1].text += ` ${lines[i].trim()}`;
            i++;
            continue;
          }
          break;
        }
        const task = /^\[( |x|X)\]\s+(.*)$/.exec(m[3]);
        items.push(task ? { text: task[2], task: true, checked: task[1] !== " " } : { text: m[3] });
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    // 段落：吸收连续的普通行
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(```|#{2,4}\s|>|\s*([-*+]|\d+\.)\s|\s*(-{3,}|\*{3,})\s*$|!\[)/.test(lines[i])) {
      para.push(lines[i++].trim());
    }
    if (para.length) blocks.push({ type: "paragraph", text: para.join(" ") });
    else i++; // 防御：确保一定前进，避免死循环
  }

  cache.set(source, blocks);
  return blocks;
}

export const getHeadings = (source: string): Heading[] =>
  parseMarkdown(source)
    .filter((b): b is Extract<Block, { type: "heading" }> => b.type === "heading")
    .map((b) => ({ id: b.id, text: b.text.replace(/[`*_~]/g, ""), level: b.level }));

/* ---------- 行内 ---------- */
export type Inline =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "strong" | "em" | "del"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

const inlineRe = /(`[^`]+`)|(\*\*[^*]+?\*\*)|(~~[^~]+?~~)|(\*[^*\s][^*]*?\*)|(\[[^\]]+\]\([^)\s]+\))/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = inlineRe.exec(rest);
    if (!m) {
      out.push({ type: "text", value: rest });
      break;
    }
    if (m.index > 0) out.push({ type: "text", value: rest.slice(0, m.index) });
    const tok = m[0];
    if (m[1]) out.push({ type: "code", value: tok.slice(1, -1) });
    else if (m[2]) out.push({ type: "strong", children: parseInline(tok.slice(2, -2)) });
    else if (m[3]) out.push({ type: "del", children: parseInline(tok.slice(2, -2)) });
    else if (m[4]) out.push({ type: "em", children: parseInline(tok.slice(1, -1)) });
    else {
      const l = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok)!;
      out.push({ type: "link", href: l[2], children: parseInline(l[1]) });
    }
    rest = rest.slice(m.index + tok.length);
  }
  return out;
}
