import { AtlasGraph } from "../components/AtlasGraph";
import { Link } from "../components/Link";
import { useDocumentTitle } from "../lib/hooks";
export function Atlas() {
  useDocumentTitle("星图");
  return (
    <div className="sky">
      <div className="sky-title">
        <h1>知识星图</h1>
        <p>
          拖动星点 · 点击探索　
          <Link className="u-link" to="/tags">
            浏览标签 →
          </Link>
        </p>
      </div>
      <AtlasGraph />
    </div>
  );
}
