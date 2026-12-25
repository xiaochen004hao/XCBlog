import { getNotes, getPosts } from "@/lib/content";
import { nav } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const entries = [...getPosts(), ...getNotes()].map((e) => ({
    title: e.title,
    href: `/${e.kind}s/${e.slug}`,
    type: e.kind.toUpperCase(),
    text: `${e.description} ${e.tags.join(" ")} ${e.body.replace(/[#>*`_\[\]()!:-]+/g, " ").slice(0, 3000)}`,
  }));
  return Response.json([...entries, ...nav.map((n) => ({ title: n.label, href: n.href, type: "PAGE", text: n.en }))]);
}
