"use client";

/* eslint-disable @next/next/no-img-element */
import { embedEmoji, likeComment, listComments, loadEmoji, postComment, renderComment, type Comment, type EmojiPack } from "@/lib/waline";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";

const SORTS = [
  ["insertedAt_desc", "最新"],
  ["insertedAt_asc", "最早"],
  ["like_desc", "最热"],
] as const;

const pixelAvatar = (seed: string) => {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  let cells = "";
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++)
      if ((h >> (y * 3 + x)) & 1) for (const cx of new Set([x, 4 - x])) cells += `<rect x="${cx + 1}" y="${y + 1}" width="1.02" height="1.02" fill="#25eaea"/>`;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7"><rect width="7" height="7" fill="#031616"/>${cells}</svg>`)}`;
};

const ago = (t: number | string) => {
  const d = new Date(Number.isNaN(Number(t)) ? t : Number(t));
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "刚刚";
  if (s < 3600) return `${Math.floor(s / 60)} 分钟前`;
  if (s < 86400) return `${Math.floor(s / 3600)} 小时前`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} 天前`;
  return d.toLocaleDateString("zh-CN");
};

const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined);

const emojiMapOf = (packs: EmojiPack[] | null) => new Map(packs?.flatMap((k) => k.items.map((i) => [i.code, i.url] as [string, string])));

const bump = (list: Comment[], id: Comment["objectId"], by: number): Comment[] =>
  list.map((c) => ({ ...c, like: c.objectId === id ? Number(c.like || 0) + by : c.like, children: c.children && bump(c.children, id, by) }));

function jumpTo(id: string) {
  const el = document.getElementById(`c-${id}`);
  if (!el) return false;
  if (window.__lenis) window.__lenis.scrollTo(el, { offset: -100, force: true });
  else el.scrollIntoView();
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
  return true;
}

type Reply = { pid: Comment["objectId"]; rid: Comment["objectId"]; at: string };

function Editor({ path, reply, onDone, onCancel, packs }: { path: string; reply?: Reply; onDone: (c: Comment) => void; onCancel?: () => void; packs: EmojiPack[] | null }) {
  const [me, setMe] = useState({ nick: "", mail: "", link: "" });
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [emoji, setEmoji] = useState(false);
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const draft = `xc-draft-${path}-${reply?.pid ?? 0}`;

  // drafts survive navigating away and back
  useEffect(() => {
    try {
      setText(sessionStorage.getItem(draft) ?? "");
    } catch {}
  }, [draft]);
  const write = (v: string) => {
    setText(v);
    try {
      sessionStorage.setItem(draft, v);
    } catch {}
  };

  useEffect(() => {
    if (!emoji) return;
    const out = (e: Event) => {
      const t = e.target as Element;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !picker.current?.contains(t) && !t.closest("[data-emoji-toggle]")) setEmoji(false);
    };
    addEventListener("pointerdown", out);
    addEventListener("keydown", out);
    return () => {
      removeEventListener("pointerdown", out);
      removeEventListener("keydown", out);
    };
  }, [emoji]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("xc-visitor") || "null");
      if (saved) setMe(saved);
    } catch {}
    if (reply) area.current?.focus({ preventScroll: true });
  }, [reply]);

  const insert = (before: string, after = "") => {
    const el = area.current;
    const a = el?.selectionStart ?? text.length, b = el?.selectionEnd ?? text.length;
    setPreview(null);
    write(text.slice(0, a) + before + text.slice(a, b) + after + text.slice(b));
    requestAnimationFrame(() => {
      area.current?.focus({ preventScroll: true });
      area.current?.setSelectionRange(a + before.length, b + before.length);
    });
  };

  const togglePreview = async () => {
    if (preview !== null) return setPreview(null);
    const [{ unified }, p, gfm, r, s] = await Promise.all([import("unified"), import("remark-parse"), import("remark-gfm"), import("remark-rehype"), import("rehype-stringify")]);
    const html = String(await unified().use(p.default).use(gfm.default).use(r.default).use(s.default).process(text));
    setPreview(renderComment(html, emojiMapOf(packs)));
  };

  const submit = async () => {
    if (!me.nick.trim()) return setMsg({ text: "先告诉我怎么称呼你吧（昵称必填）", err: true });
    if (me.mail && !/^\S+@\S+\.\S+$/.test(me.mail)) return setMsg({ text: "邮箱格式好像不对", err: true });
    if (!text.trim()) return setMsg({ text: "评论内容还是空的", err: true });
    setBusy(true);
    setMsg(null);
    try {
      const link = me.link && !/^https?:\/\//.test(me.link) ? `https://${me.link}` : me.link;
      const data = await postComment({ ...me, link, comment: embedEmoji(text, emojiMapOf(packs)), url: path, ua: navigator.userAgent, ...reply });
      try {
        localStorage.setItem("xc-visitor", JSON.stringify(me));
      } catch {}
      write("");
      setEmoji(false);
      setPreview(null);
      if (data.status === "waiting") setMsg({ text: "已提交，审核通过后就会显示啦" });
      else onDone(data);
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "发送失败，请稍后重试", err: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cm-form">
      <div className="cm-meta">
        {(
          [
            ["nick", "昵称", "必填", "nickname"],
            ["mail", "邮箱", "选填", "email"],
            ["link", "网址", "选填", "url"],
          ] as const
        ).map(([k, label, ph, auto]) => (
          <label key={k}>
            {label}
            <input value={me[k]} placeholder={ph} autoComplete={auto} onChange={(e) => setMe({ ...me, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <div className="cm-text">
        {preview === null ? (
          <textarea
            ref={area}
            value={text}
            aria-label="评论内容"
            placeholder={reply ? `回复 @${reply.at}…` : "说点什么吧，支持 Markdown。Ctrl + Enter 发送"}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === "Enter" && !busy && submit()}
          />
        ) : (
          <div className="cm-preview wl-content" dangerouslySetInnerHTML={{ __html: preview || "<p>（空）</p>" }} />
        )}
      </div>
      <div className="cm-bar">
        <button type="button" className="tool" aria-label="加粗" onClick={() => insert("**", "**")}><b>B</b></button>
        <button type="button" className="tool" aria-label="斜体" onClick={() => insert("*", "*")}><i>I</i></button>
        <button type="button" className="tool mono" aria-label="代码" onClick={() => insert("`", "`")}>{"</>"}</button>
        <button type="button" className="tool" aria-label="链接" onClick={() => insert("[", "](https://)")}>链接</button>
        <button type="button" className="tool" aria-label="引用" onClick={() => insert("\n> ")}>引用</button>
        <button type="button" className="tool" data-emoji-toggle aria-pressed={emoji} onClick={() => setEmoji(!emoji)}>表情</button>
        <button type="button" className="tool" aria-pressed={preview !== null} onClick={togglePreview}>预览</button>
        {onCancel && <button type="button" className="tool" onClick={onCancel}>取消</button>}
        <button type="button" className="btn solid" disabled={busy} aria-busy={busy} onClick={submit}>{busy ? "发送中…" : "发送"}</button>
      </div>
      {msg && <p className={`cm-msg${msg.err ? " err" : ""}`} role="status">{msg.text}</p>}
      {emoji && (
        <div ref={picker} className="emoji" data-lenis-prevent>
          {!packs ? (
            <p className="cm-empty">表情加载中…</p>
          ) : (
            <>
              <div className="emoji-tabs chips">
                {packs.map((p, i) => (
                  <button key={p.name} type="button" className="chip" aria-pressed={i === tab} onClick={() => setTab(i)}>{p.name}</button>
                ))}
              </div>
              <div className="emoji-grid">
                {packs[tab]?.items.map((e) => (
                  <button key={e.code} type="button" aria-label={e.code} onClick={() => insert(`:${e.code}:`)}>
                    <img src={e.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function Comments({ path }: { path: string }) {
  const [list, setList] = useState<Comment[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [sort, setSort] = useState<string>(SORTS[0][0]);
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [packs, setPacks] = useState<EmojiPack[] | null>(null);
  const [replying, setReplying] = useState<Reply | null>(null);
  const [liked, setLiked] = useState<string[]>([]);
  const [near, setNear] = useState(false);
  const root = useRef<HTMLElement>(null);
  const request = useRef(0);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "500px" });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  const load = useCallback(
    async (p: number, s: string) => {
      const id = ++request.current;
      setState("loading");
      try {
        const data = await listComments(path, p, s);
        if (id !== request.current) return;
        setList((old) => (p === 1 ? data.data : [...old, ...data.data]));
        setCount(data.count);
        setPages(data.totalPages);
        setPage(p);
        setState("ok");
      } catch {
        if (id === request.current) setState("error");
      }
    },
    [path],
  );

  useEffect(() => {
    if (!near) return;
    load(1, sort);
    loadEmoji().then(setPacks, () => setPacks([]));
    try {
      setLiked(JSON.parse(localStorage.getItem("xc-liked-comments") || "[]"));
    } catch {}
  }, [near, sort, load]);

  const emojiMap = useMemo(() => emojiMapOf(packs), [packs]);

  // links from notification mails look like …#<comment id>
  const wanted = useRef("");
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!/^([0-9]+|[0-9a-f]{24})$/i.test(id)) return;
    wanted.current = id;
    setNear(true);
  }, []);
  useEffect(() => {
    if (wanted.current && state === "ok" && jumpTo(wanted.current)) wanted.current = "";
  }, [state]);

  const onAnchor = (e: MouseEvent) => {
    const a = (e.target as Element).closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    jumpTo(a.getAttribute("href")!.slice(1));
  };

  const like = async (c: Comment) => {
    const id = String(c.objectId);
    if (liked.includes(id)) return;
    const next = [...liked, id];
    setLiked(next);
    setList((l) => bump(l, c.objectId, 1));
    try {
      await likeComment(c.objectId);
      localStorage.setItem("xc-liked-comments", JSON.stringify(next));
    } catch {
      setLiked((l) => l.filter((x) => x !== id));
      setList((l) => bump(l, c.objectId, -1));
    }
  };

  const item = (c: Comment, rootId: Comment["objectId"], i = 0) => {
    const id = String(c.objectId);
    const mine = liked.includes(id);
    return (
      <article key={id} id={`c-${id}`} className="cm-item" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
        <img
          className="cm-av"
          src={safeUrl(c.avatar) ?? pixelAvatar(c.nick)}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = pixelAvatar(c.nick);
          }}
        />
        <div style={{ minWidth: 0 }}>
          <div className="cm-who">
            {safeUrl(c.link) ? <a href={safeUrl(c.link)} target="_blank" rel="nofollow noreferrer noopener"><b>{c.nick}</b></a> : <b>{c.nick}</b>}
            {c.type === "administrator" && <span className="cm-tag">博主</span>}
            {c.label && <span className="cm-tag">{c.label}</span>}
            <time>{ago(c.time)}</time>
            {c.os && <span className="ua">{c.os.split(" ")[0]} · {c.browser?.replace(/[\d.]+$/, "")}</span>}
          </div>
          <div className="wl-content">
            {/* older replies carry the mention inside the text; newer ones only carry reply_user */}
            {c.reply_user && !c.comment.includes(`href="#${c.pid}"`) && <a className="wl-at" href={`#${c.pid}`}>@{c.reply_user.nick}</a>}
            <div dangerouslySetInnerHTML={{ __html: renderComment(c.comment, emojiMap) }} />
          </div>
          <div className="cm-acts">
            <button type="button" className={mine ? "liked" : ""} onClick={() => like(c)} aria-label="点赞">▲ {Number(c.like || 0) || "赞"}</button>
            <button type="button" onClick={() => setReplying(replying?.pid === c.objectId ? null : { pid: c.objectId, rid: rootId, at: c.nick })}>回复</button>
          </div>
          {replying?.pid === c.objectId && (
            <Editor
              path={path}
              reply={replying}
              packs={packs}
              onCancel={() => setReplying(null)}
              onDone={() => {
                setReplying(null);
                load(1, sort);
              }}
            />
          )}
          {c.children?.map((k, n) => item(k, rootId, n))}
        </div>
      </article>
    );
  };

  return (
    <section ref={root} className="cm" id="comments" aria-label="评论区">
      <div className="cm-head">
        <div>
          <p className="kicker px">Signals</p>
          <h2>留言板 <em className="px">{state === "ok" ? count : ""}</em></h2>
        </div>
        <div className="chips">
          {SORTS.map(([v, l]) => (
            <button key={v} type="button" className="chip" aria-pressed={sort === v} onClick={() => setSort(v)}>{l}</button>
          ))}
        </div>
      </div>
      <Editor
        path={path}
        packs={packs}
        onDone={() => {
          if (sort === SORTS[0][0]) load(1, sort);
          else setSort(SORTS[0][0]);
        }}
      />
      <div className="cm-list" onClick={onAnchor}>
        {list.map((c, i) => item(c, c.objectId, i % 10))}
        {(state === "loading" || state === "idle") && [0, 1, 2].map((i) => <div key={i} className="skel" />)}
        {state === "error" && (
          <div className="cm-empty">
            <p>评论服务暂时连不上。</p>
            <button type="button" className="btn" onClick={() => load(1, sort)}>重新加载</button>
          </div>
        )}
        {state === "ok" && !list.length && <p className="cm-empty">这里还很安静，来放下第一个方块吧。</p>}
        {state === "ok" && page < pages && (
          <div className="cm-empty">
            <button type="button" className="btn" onClick={() => load(page + 1, sort)}>加载更多</button>
          </div>
        )}
      </div>
    </section>
  );
}
