import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const postStats = pgTable("post_stats", {
  slug: text("slug").primaryKey(),
  views: integer("views").notNull().default(0),
  likes: integer("likes").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
