import { ensureSchema, getDb } from "@/db";
import { postStats } from "@/db/schema";
import { getPosts } from "@/lib/content";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

async function valid(ctx: Ctx) {
  const { slug } = await ctx.params;
  return getPosts().some((p) => p.slug === slug) ? slug : null;
}

export async function GET(_: Request, ctx: Ctx) {
  const slug = await valid(ctx);
  if (!slug) return Response.json({ error: "not found" }, { status: 404 });
  try {
    await ensureSchema();
    const [row] = await getDb().select().from(postStats).where(eq(postStats.slug, slug));
    return Response.json({ views: row?.views ?? 0, likes: row?.likes ?? 0 });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request, ctx: Ctx) {
  const slug = await valid(ctx);
  if (!slug) return Response.json({ error: "not found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { type?: string };
  const like = body.type === "like";
  if (!like && body.type !== "view") return Response.json({ error: "bad type" }, { status: 400 });
  try {
    await ensureSchema();
    const [row] = await getDb()
      .insert(postStats)
      .values({ slug, views: like ? 0 : 1, likes: like ? 1 : 0 })
      .onConflictDoUpdate({
        target: postStats.slug,
        set: like
          ? { likes: sql`${postStats.likes} + 1`, updatedAt: sql`now()` }
          : { views: sql`${postStats.views} + 1`, updatedAt: sql`now()` },
      })
      .returning();
    return Response.json({ views: row.views, likes: row.likes });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
