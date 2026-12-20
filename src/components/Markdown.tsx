import { memo, useState, type ReactNode } from "react";
import { copyText } from "../lib/clipboard";
import { highlight } from "../lib/highlight";
import { parseInline, parseMarkdown, type Block, type CalloutKind, type Inline } from "../lib/markdown";
import { toast } from "../lib/toast";
import { Icon } from "./Icon";
import { ExternalLink, Link } from "./Link";

function renderInline(nodes: Inline[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return n.value;
      case "code":
        return <code key={i}>{n.value}</code>;
      case "strong":
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case "em":
        return <em key={i}>{renderInline(n.children)}</em>;
      case "del":
        return <del key={i}>{renderInline(n.children)}</del>;
      case "link":
        return n.href.startsWith("/") ? (
          <Link key={i} to={n.href} className="u-link">
            {renderInline(n.children)}
          </Link>
        ) : (
          <ExternalLink key={i} href={n.href} className="u-link">
            {renderInline(n.children)}
          </ExternalLink>
        );
    }
  });
}

const Inl = ({ text }: { text: string }) => <>{renderInline(parseInline(text))}</>;

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    const ok = await copyText(code);
    if (!ok) return toast("复制失败，请手动选择代码");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="group/code relative overflow-hidden rounded-lg border border-line bg-soft">
      <div className="flex items-center justify-between border-b border-line px-4 py-1.5 text-[11px] text-faint">
        <span className="uppercase tracking-widest">{lang}</span>
        <button
          type="button"
          onClick={onCopy}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:text-accent"
          aria-label="复制代码"
        >
          <Icon name={copied ? "check" : "copy"} size={13} />
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-4 text-[13px] leading-[1.75]" tabIndex={0}>
        <code>
          {highlight(code, lang).map((t, i) =>
            t.type === "plain" ? t.text : (
              <span key={i} className={`tok-${t.type}`}>
                {t.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  );
}

const calloutMeta: Record<CalloutKind, { label: string; color: string }> = {
  note: { label: "注", color: "var(--c-link)" },
  tip: { label: "提示", color: "oklch(65% 0.14 160)" },
  warning: { label: "注意", color: "oklch(74% 0.15 75)" },
  important: { label: "重要", color: "var(--c-accent)" },
};

function Callout({ kind, text }: { kind: CalloutKind; text: string }) {
  const m = calloutMeta[kind];
  return (
    <aside
      className="rounded-r-lg border-l-2 px-5 py-4 text-[0.95em]"
      style={{ borderColor: m.color, background: `color-mix(in oklab, ${m.color} 8%, transparent)` }}
    >
      <p className="mb-1 font-mono text-xs font-bold tracking-widest" style={{ color: m.color }}>
        {m.label}
      </p>
      <p className="whitespace-pre-line">
        <Inl text={text} />
      </p>
    </aside>
  );
}

interface MarkdownProps {
  source: string;
  /** 当前条目路由，用于生成“复制章节链接” */
  entryPath?: string;
}

function BlockView({ block, entryPath }: { block: Block; entryPath?: string }) {
  switch (block.type) {
    case "heading": {
      const Tag = `h${block.level}` as "h2" | "h3" | "h4";
      const copyAnchor = async () => {
        const url = `${location.origin}${location.pathname}#${entryPath ?? ""}?s=${encodeURIComponent(block.id)}`;
        toast((await copyText(url)) ? "已复制章节链接" : "复制失败");
      };
      return (
        <Tag id={block.id}>
          {entryPath && (
            <a
              href={`#${entryPath}?s=${encodeURIComponent(block.id)}`}
              className="anchor"
              aria-label={`复制「${block.text}」章节链接`}
              onClick={(e) => {
                e.preventDefault();
                void copyAnchor();
              }}
            >
              #
            </a>
          )}
          <Inl text={block.text} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p>
          <Inl text={block.text} />
        </p>
      );
    case "list": {
      const L = block.ordered ? "ol" : "ul";
      return (
        <L>
          {block.items.map((it, i) => (
            <li key={i} className={it.task ? "task list-none" : undefined}>
              {it.task && (
                <input type="checkbox" checked={it.checked} readOnly tabIndex={-1} aria-hidden="true" className="mr-2 -ml-[1.4em] translate-y-px" />
              )}
              <Inl text={it.text} />
            </li>
          ))}
        </L>
      );
    }
    case "quote":
      return (
        <blockquote>
          <p className="whitespace-pre-line">
            <Inl text={block.text} />
          </p>
        </blockquote>
      );
    case "callout":
      return <Callout kind={block.kind} text={block.text} />;
    case "code":
      return <CodeBlock lang={block.lang} code={block.code} />;
    case "table":
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i}>
                    <Inl text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <Inl text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "image":
      return (
        <figure>
          <img src={block.src} alt={block.alt} loading="lazy" className="rounded-lg border border-line" />
          {block.alt && <figcaption className="mt-2 text-center text-xs text-muted">{block.alt}</figcaption>}
        </figure>
      );
    case "hr":
      return <hr />;
  }
}

/** 渲染 Markdown。每个块都是 .prose-hush 的直接子元素，聚光灯阅读依赖这一结构 */
export const Markdown = memo(function Markdown({ source, entryPath }: MarkdownProps) {
  const blocks = parseMarkdown(source);
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} entryPath={entryPath} />
      ))}
    </>
  );
});
