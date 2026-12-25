/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Comments from "@/components/Comments";
import FriendGrid from "@/components/FriendGrid";
import { friendRules, site } from "@/lib/site";

export const metadata: Metadata = { title: "友人" };

const info = `name: Xiaochen004hao
description: 一个小萌新（也许是苦力怕）
url: ${site.url}
avatar: ${site.url}icon.svg
siteshot: ${site.url}siteshot.png`;

export default function Friends() {
  return (
    <div className="wrap page">
      <p className="kicker px">Allies</p>
      <h1 className="h-page">友人</h1>
      <p className="lead">随机排列，每次刷新都会看到不同的顺序。把鼠标停在卡片上，可以先偷看一眼对方的小站。</p>
      <FriendGrid />
      <div className="split section">
        <section data-reveal>
          <p className="kicker px">Rules</p>
          <h2 style={{ fontSize: 24, fontWeight: 750, margin: "10px 0 24px" }}>申请须知</h2>
          <ol className="rules">{friendRules.map((r) => <li key={r}>{r}</li>)}</ol>
        </section>
        <section data-reveal>
          <p className="kicker px">My Card</p>
          <h2 style={{ fontSize: 24, fontWeight: 750, margin: "10px 0 24px" }}>本站信息</h2>
          <pre className="info">{info}</pre>
          <div className="hero-actions" style={{ marginTop: 16 }}>
            <button type="button" className="btn" data-copy={info}>复制信息</button>
            <a className="btn" href={`${site.repo}/issues`} target="_blank" rel="noreferrer">GitHub Issues ↗</a>
          </div>
        </section>
      </div>
      <div className="narrow" style={{ width: "min(760px, 100%)" }}>
        <Comments path="/friends/" />
      </div>
    </div>
  );
}
