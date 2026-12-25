import Link from "next/link";

export default function NotFound() {
  return (
    <div className="narrow page" style={{ textAlign: "center" }}>
      <p className="px accent" style={{ fontSize: "clamp(80px,20vw,180px)", lineHeight: 1 }}>404</p>
      <h1 style={{ fontSize: 26, fontWeight: 750, margin: "24px 0 8px" }}>这个区块还没有生成</h1>
      <p className="muted" style={{ marginBottom: 32 }}>可能被苦力怕炸掉了。</p>
      <Link href="/" className="btn solid">回到出生点</Link>
    </div>
  );
}
