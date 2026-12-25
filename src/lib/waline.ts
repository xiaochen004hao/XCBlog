import DOMPurify from "dompurify";
import { site } from "./site";

export type Comment = {
  objectId: string | number;
  comment: string;
  nick: string;
  avatar?: string;
  link?: string;
  time: number | string;
  like?: number | string;
  label?: string;
  type?: string;
  status?: string;
  browser?: string;
  os?: string;
  children?: Comment[];
  reply_user?: { nick: string };
  pid?: string | number | null;
};

const base = site.waline.replace(/\/$/, "");

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}/api/${path}`, { ...init, signal: AbortSignal.timeout(15000) });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.errno) throw new Error(json?.errmsg || `请求失败 (${res.status})`);
  return json.data as T;
}

export const listComments = (path: string, page: number, sort: string) =>
  call<{ count: number; totalPages: number; data: Comment[] }>(`comment?${new URLSearchParams({ path, page: String(page), pageSize: "10", sortBy: sort, lang: "zh-CN" })}`);

export const postComment = (body: Record<string, unknown>) =>
  call<Comment>("comment?lang=zh-CN", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const likeComment = (id: Comment["objectId"]) =>
  call(`comment/${id}?lang=zh-CN`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ like: true }) });

export type EmojiPack = { name: string; icon: string; items: { code: string; url: string }[] };

let packs: Promise<EmojiPack[]> | null = null;
export function loadEmoji() {
  packs ||= Promise.all(
    ["bmoji", "bilibili"].map(async (dir) => {
      const root = `https://cdn.jsdelivr.net/npm/@waline/emojis@1/${dir}`;
      const info = await fetch(`${root}/info.json`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json());
      const url = (n: string) => `${root}/${info.prefix ?? ""}${n}.${info.type}`;
      return { name: info.name, icon: url(info.icon), items: (info.items as string[]).map((n) => ({ code: `${info.prefix ?? ""}${n}`, url: url(n) })) };
    }),
  ).catch((e) => {
    packs = null;
    throw e;
  });
  return packs;
}

// same wire format as the official client, so emails and the admin panel show the pictures
export const embedEmoji = (text: string, emoji: Map<string, string>) =>
  text.replace(/:([\w-]+):/g, (raw, code: string) => (emoji.has(code) ? `![${code}](${emoji.get(code)})` : raw));

// sanitize server HTML, then swap :emoji: codes and "[x]" task markers inside text nodes
export function renderComment(html: string, emoji: Map<string, string>) {
  // visitors must not be able to borrow site classes or inline styles (overlays, fake UI)
  const clean = DOMPurify.sanitize(html, { FORBID_TAGS: ["style", "form", "button", "textarea", "select"], FORBID_ATTR: ["style", "class", "id", "name"] });
  const doc = new DOMParser().parseFromString(clean, "text/html");
  doc.querySelectorAll("li").forEach((li) => {
    const t = li.firstChild;
    const m = t?.nodeType === 3 ? /^\s*\[([ xX])\]\s*/.exec(t.textContent ?? "") : null;
    if (!m || !t) return;
    t.textContent = t.textContent!.slice(m[0].length);
    const box = doc.createElement("input");
    box.type = "checkbox";
    box.disabled = true;
    if (m[1] !== " ") box.setAttribute("checked", "");
    li.prepend(box);
  });
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    if (!node.data.includes(":") || node.parentElement?.closest("code, pre")) continue;
    const parts = node.data.split(/:([\w-]+):/);
    if (parts.length < 3) continue;
    node.replaceWith(
      ...parts.map((p, i) => {
        if (i % 2 === 0) return doc.createTextNode(p);
        const src = emoji.get(p);
        if (!src) return doc.createTextNode(`:${p}:`);
        const img = doc.createElement("img");
        img.className = "wl-emoji";
        img.src = src;
        img.alt = p;
        return img;
      }),
    );
  }
  doc.querySelectorAll("img").forEach((img) => {
    if (/\/emojis\b/.test(img.src)) img.className = "wl-emoji";
    img.loading = "lazy";
  });
  doc.querySelectorAll("a[href]").forEach((a) => {
    if (a.getAttribute("href")!.startsWith("#")) return; // replies jump within the page
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "nofollow noreferrer noopener");
  });
  return doc.body.innerHTML;
}
