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
    globalForDb.__arenaNextJsPostgresqlPool ?? new Pool({ connectionString: databaseUrl });
  globalForDb.__arenaNextJsPostgresqlPool = pool;

  const instance = drizzle(pool);
  globalForDb.__arenaNextJsPostgresqlDb = instance;
  return instance;
}

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
