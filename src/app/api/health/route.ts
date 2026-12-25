import { getDb, hasDatabase } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  // the blog itself works without a database; only views and likes need one
  if (!hasDatabase()) return Response.json({ ok: true, database: false });
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ ok: true, database: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
