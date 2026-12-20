export type FrontmatterValue = string | boolean | string[];

export interface Parsed {
  data: Record<string, FrontmatterValue>;
  body: string;
}

const unquote = (s: string) => s.replace(/^(["'])(.*)\1$/, "$2");

/** 解析 `---` 包裹的简易 YAML frontmatter（字符串 / 布尔 / 行内数组），足够覆盖博客字段 */
export function parseFrontmatter(raw: string): Parsed {
  const text = raw.replace(/\r\n?/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!match) return { data: {}, body: text.trim() };

  const data: Record<string, FrontmatterValue> = {};
  for (const line of match[1].split("\n")) {
    const m = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line.trim());
    if (!m) continue;
    const [, key, valueRaw] = m;
    const value = valueRaw.trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value
        .slice(1, -1)
        .split(",")
        .map((v) => unquote(v.trim()))
        .filter(Boolean);
    } else if (value === "true" || value === "false") {
      data[key] = value === "true";
    } else {
      data[key] = unquote(value);
    }
  }
  return { data, body: text.slice(match[0].length).trim() };
}
