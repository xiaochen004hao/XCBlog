import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import "lenis/dist/lenis.css";
import "./globals.css";
import Header from "@/components/Header";
import Splash, { bootScript } from "@/components/Splash";
import Extras from "@/components/fx/Extras";
import Motion from "@/components/fx/Motion";
import Peek from "@/components/fx/Peek";
import Transition from "@/components/fx/Transition";
import Palette from "@/components/fx/Palette";
import { nav, site, socials } from "@/lib/site";

// Self-hosted latin subsets (~40KB total, preloaded). CJK uses system fonts → zero download.
const pixel = localFont({
  src: "../../node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2",
  declarations: [{ prop: "size-adjust", value: "128%" }],
  variable: "--font-pixel",
  display: "swap",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.author}` },
  description: site.description,
  icons: { icon: "/icon.svg" },
  openGraph: { type: "website", locale: "zh_CN", siteName: site.title, images: ["/social-card.png"] },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eeeeee" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className={`${pixel.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <noscript>
          <style>{`.splash{display:none}`}</style>
        </noscript>
      </head>
      <body suppressHydrationWarning>
        <Splash />
        <a href="#main" className="sr-only focus:not-sr-only">跳到正文</a>
        <Header />
        <main id="main">{children}</main>
        <footer className="ftr">
          <svg className="terrain" viewBox="0 0 240 28" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 28V20h12v-4h8v4h16V12h8V8h12v8h12v4h20v-8h8v4h16V4h8v4h8v12h20v-4h12v-8h12v8h16v4h16v-8h8V8h12v8h16v12z" />
          </svg>
          <div className="wrap ftr-grid">
            <div>
              <p className="px accent" style={{ fontSize: 28 }}>XC4H</p>
              <p className="muted" style={{ fontSize: 13 }}>© {new Date().getFullYear()} {site.author}</p>
            </div>
            <nav className="ftr-links" aria-label="页脚导航">
              {nav.map((n) => (
                <Link key={n.href} href={n.href}>{n.label}</Link>
              ))}
              {socials.map((s) => (
                <a key={s.name} href={s.href} target="_blank" rel="noreferrer me">{s.name} ↗</a>
              ))}
              <a href="/rss.xml" target="_blank">RSS ↗</a>
            </nav>
          </div>
        </footer>
        <Motion />
        <Peek />
        <Palette />
        <Transition />
        <Extras />
      </body>
    </html>
  );
}
