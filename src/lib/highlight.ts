/** 极简语法高亮：注释 / 字符串 / 数字 / 关键字 / 函数调用。足够覆盖博客代码片段，零依赖。 */
export type TokenType = "comment" | "string" | "keyword" | "number" | "fn" | "plain";
export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = new Set(
  (
    "const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of null undefined true false this super static public private readonly interface type enum implements as void " +
    "def lambda pass None True False self elif with yield print " +
    "fn mut pub struct impl use match loop " +
    "select from where insert update delete create table " +
    "sudo npm npx pnpm git cd echo install run"
  ).split(" "),
);

const hashComment = new Set(["bash", "sh", "shell", "python", "py", "yaml", "yml", "toml"]);
const markupLangs = new Set(["html", "xml", "astro", "jsx", "tsx", "svg"]);

export function highlight(code: string, lang: string): Token[] {
  const l = lang.toLowerCase();
  const comment = hashComment.has(l) ? "#[^\\n]*" : markupLangs.has(l) ? "<!--[\\s\\S]*?-->|//[^\\n]*|/\\*[\\s\\S]*?\\*/" : "//[^\\n]*|/\\*[\\s\\S]*?\\*/";
  const re = new RegExp(
    `(?<comment>${comment})|(?<string>"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(?<number>\\b\\d[\\d_.]*\\b)|(?<word>[A-Za-z_$][\\w$]*)`,
    "g",
  );
  const out: Token[] = [];
  let last = 0;
  const push = (type: TokenType, text: string) => {
    if (!text) return;
    const prev = out[out.length - 1];
    if (prev && prev.type === type) prev.text += text;
    else out.push({ type, text });
  };
  if (l === "text" || l === "txt") return [{ type: "plain", text: code }];
  for (const m of code.matchAll(re)) {
    const idx = m.index ?? 0;
    push("plain", code.slice(last, idx));
    const g = m.groups ?? {};
    if (g.comment !== undefined) push("comment", m[0]);
    else if (g.string !== undefined) push("string", m[0]);
    else if (g.number !== undefined) push("number", m[0]);
    else if (g.word !== undefined) {
      const after = code[idx + m[0].length];
      if (KEYWORDS.has(m[0])) push("keyword", m[0]);
      else if (after === "(") push("fn", m[0]);
      else push("plain", m[0]);
    }
    last = idx + m[0].length;
  }
  push("plain", code.slice(last));
  return out;
}
