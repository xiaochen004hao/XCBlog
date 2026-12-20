import { Link } from "../components/Link";
import { Page } from "../components/Page";
import { useDocumentTitle } from "../lib/hooks";

export function NotFound() {
  useDocumentTitle("页面走丢了");
  return (
    <Page className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="select-none text-[clamp(6rem,24vw,14rem)] font-bold leading-none tracking-tighter text-fg/10" aria-hidden="true">
        4<span className="inline-block animate-[wander_6s_ease-in-out_infinite] text-accent">0</span>4
      </p>
      <h1 className="-mt-4 text-2xl font-bold">这一页走丢了</h1>
      <p className="mt-3 max-w-sm text-sm text-muted">也许链接已经变化，或者它从来没有存在过。不如回到首页，或按 ⌘K 搜索想读的内容。</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-bg transition-transform hover:scale-105">
          回到首页
        </Link>
        <Link to="/posts" className="rounded-full border border-line px-6 py-2.5 text-sm text-muted transition-colors hover:border-accent hover:text-accent">
          浏览文章
        </Link>
      </div>
    </Page>
  );
}
