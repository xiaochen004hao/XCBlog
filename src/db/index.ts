import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: NodePgDatabase;
};

/**
 * 懒加载数据库连接。
 * 不在模块顶层校验 DATABASE_URL，避免 `next build` 收集路由配置时因缺少环境变量而失败。
 * 连接池与 drizzle 实例缓存在 globalThis 上，避免重复创建连接。
 */
export function getDb(): NodePgDatabase {
  if (globalForDb.__arenaNextJsPostgresqlDb) {
    return globalForDb.__arenaNextJsPostgresqlDb;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const pool =
    globalForDb.__arenaNextJsPostgresqlPool ?? // small pool: every serverless instance keeps its own
    new Pool({ connectionString: databaseUrl, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 5_000 });
  globalForDb.__arenaNextJsPostgresqlPool = pool;

  const instance = drizzle(pool);
  globalForDb.__arenaNextJsPostgresqlDb = instance;
  return instance;
}

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

let ready: Promise<unknown> | null = null;
/** Creates the stats table on first use, so a fresh deployment needs no migration step. */
export function ensureSchema() {
  ready ||= getDb()
    .execute(sql`create table if not exists post_stats (slug text primary key, views integer not null default 0, likes integer not null default 0, updated_at timestamp not null default now())`)
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}
