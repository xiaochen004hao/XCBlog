import type { Root as MdRoot, Code, Paragraph } from "mdast";
import type { Root as HastRoot, Element } from "hast";
import { toString } from "mdast-util-to-string";
import { codeToHtml } from "shiki";
import { unified } from "unified";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { visit } from "unist-util-visit";

export type Heading = { id: string; text: string; depth: number };

const labels: Record<string, string> = { note: "笔记", tip: "提示", important: "重要", warning: "警告", caution: "注意" };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

async function githubCard(repo?: string, user?: string) {
  const id = repo || user;
  if (!id) return "";
  let desc = repo ? "GitHub 仓库" : "GitHub 用户";
  let meta = "";
  try {
    const res = await fetch(`https://api.github.com/${repo ? "repos" : "users"}/${id}`, {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 3600 },
    } as RequestInit);
    if (res.ok) {
      const d = await res.json();
      desc = d.description || d.bio || desc;
      meta = repo ? `★ ${d.stargazers_count} · ⑂ ${d.forks_count} · ${d.language ?? ""}` : `${d.public_repos} repos · ${d.followers} followers`;
    }
  } catch {
    /* offline: keep the static card */
  }
  return `<a class="gh-card" href="https://github.com/${esc(id)}" target="_blank" rel="noreferrer noopener"><span class="gh-mark">GH</span><span class="gh-body"><b>${esc(id)}</b><span>${esc(desc)}</span>${meta ? `<small>${esc(meta)}</small>` : ""}</span><span class="gh-go">↗</span></a>`;
}

function lineSet(meta: string, re: RegExp) {
  const set = new Set<number>();
  for (const m of meta.matchAll(re)) {
    for (const part of m[1].split(",")) {
      const [a, b] = part.trim().split("-").map(Number);
      for (let i = a; i <= (b || a); i++) set.add(i);
    }
  }
  return set;
}

async function codeBlock(node: Code) {
  const meta = node.meta ?? "";
  const title = /title="([^"]+)"/.exec(meta)?.[1];
  const del = lineSet(meta, /del=\{([^}]+)\}/g);
  const ins = lineSet(meta, /ins=\{([^}]+)\}/g);
  const mark = lineSet(meta, /(?:^|\s)\{([^}]+)\}/g);
  const lang = (node.lang || "text").toLowerCase();
  const render = (l: string) =>
    codeToHtml(node.value, {
      lang: l,
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
      transformers: [
        {
          line(el, n) {
            if (del.has(n)) this.addClassToHast(el, "del");
            if (ins.has(n)) this.addClassToHast(el, "ins");
            if (mark.has(n)) this.addClassToHast(el, "mark");
          },
        },
      ],
    });
  const html = await render(lang).catch(() => render("text"));
  return `<figure class="code" data-lenis-prevent-horizontal><figcaption><i></i><span>${esc(title ?? lang)}</span><button type="button" data-copy aria-label="复制代码">复制</button></figcaption>${html}</figure>`;
}

function remarkExtras() {
  return async (tree: MdRoot) => {
    const jobs: Promise<void>[] = [];
    visit(tree, (node, index, parent) => {
      if (node.type === "code" && parent && index !== undefined) {
        jobs.push(codeBlock(node).then((value) => void (parent.children[index] = { type: "html", value })));
      }
      if (node.type === "containerDirective") {
        const type = node.name in labels ? node.name : "note";
        const first = node.children[0] as Paragraph & { data?: { directiveLabel?: boolean } };
        let title = labels[type];
        if (first?.data?.directiveLabel) {
          title = toString(first);
          node.children.shift();
        }
        node.data = { hName: "aside", hProperties: { className: ["callout", `callout-${type}`] } };
        node.children.unshift({ type: "paragraph", data: { hProperties: { className: ["callout-title"] } }, children: [{ type: "text", value: title }] });
      }
      if (node.type === "leafDirective" && node.name === "github" && parent && index !== undefined) {
        const a = node.attributes ?? {};
        jobs.push(githubCard(a.repo ?? undefined, a.user ?? undefined).then((value) => void (parent.children[index] = { type: "html", value })));
      }
      // stray ":xx" inline directives (e.g. times) should stay as text
      if (node.type === "textDirective" && parent && index !== undefined) {
        parent.children[index] = { type: "text", value: `:${node.name}${toString(node)}` };
      }
    });
    await Promise.all(jobs);
  };
}

function rehypeEnhance(headings: Heading[]) {
  return () => (tree: HastRoot) => {
    visit(tree, "element", (el: Element) => {
      const id = String(el.properties.id ?? "");
      if (/^h[2-4]$/.test(el.tagName) && id && id !== "footnote-label") {
        const text = (function walk(n: Element["children"][number]): string {
          return n.type === "text" ? n.value : n.type === "element" ? n.children.map(walk).join("") : "";
        })(el);
        headings.push({ id, text, depth: Number(el.tagName[1]) });
        el.children.push({ type: "element", tagName: "a", properties: { href: `#${id}`, className: ["anchor"], ariaLabel: "章节链接" }, children: [{ type: "text", value: "#" }] });
      }
      if (el.tagName === "a" && /^https?:/.test(String(el.properties.href ?? ""))) {
        el.properties.target = "_blank";
        el.properties.rel = ["noreferrer", "noopener"];
      }
      if (el.tagName === "img") {
        el.properties.loading = "lazy";
        el.properties.decoding = "async";
        el.properties.dataZoom = "";
        el.properties.dataCursor = "zoom";
      }
    });
    const wrap = (nodes: HastRoot["children"] | Element["children"]) => {
      nodes.forEach((n, i) => {
        if (n.type !== "element") return;
        if (n.tagName === "table") {
          nodes[i] = { type: "element", tagName: "div", properties: { className: ["table-wrap"], dataLenisPreventHorizontal: "" }, children: [n] };
        } else wrap(n.children);
      });
    };
    wrap(tree.children);
  };
}

export async function renderMarkdown(src: string) {
  const headings: Heading[] = [];
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkExtras)
    .use(remarkRehype, { allowDangerousHtml: true, footnoteLabel: "脚注" })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(rehypeEnhance(headings))
    .use(rehypeStringify)
    .process(src);
  return { html: String(file), headings };
}
