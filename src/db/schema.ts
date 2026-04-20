import { relations } from "drizzle-orm";
import { pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom().notNull(),
	name: text("name").notNull().unique(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at")
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const feeds = pgTable("feeds", {
	id: uuid("id").primaryKey().defaultRandom().notNull(),
	name: text("name").notNull().unique(),
	url: text("url").notNull().unique(),
	userId: uuid("user_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	lastFetchedAt: timestamp("last_fetched_at"),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at")
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const feedFollows = pgTable(
	"feed_follows",
	{
		id: uuid("id").primaryKey().defaultRandom().notNull(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		feedId: uuid("feed_id")
			.notNull()
			.references(() => feeds.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at")
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [unique("user_feed_unique").on(table.userId, table.feedId)],
);

export const posts = pgTable("posts", {
	id: uuid("id").primaryKey().defaultRandom().notNull(),
	title: text("title").notNull(),
	url: text("url").notNull().unique(),
	description: text("description").notNull(),
	publishedAt: timestamp("published_at").notNull(),
	feedId: uuid("feed_id")
		.notNull()
		.references(() => feeds.id, { onDelete: "cascade" }),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at")
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const usersRelations = relations(users, ({ many }) => ({
	feeds: many(feeds),
	feedFollows: many(feedFollows),
}));

export const feedsRelations = relations(feeds, ({ one, many }) => ({
	user: one(users, {
		fields: [feeds.userId],
		references: [users.id],
	}),
	feedFollows: many(feedFollows),
}));

export const feedFollowsRelations = relations(feedFollows, ({ one }) => ({
	user: one(users, {
		fields: [feedFollows.userId],
		references: [users.id],
	}),
	feed: one(feeds, {
		fields: [feedFollows.feedId],
		references: [feeds.id],
	}),
}));

export const postsRelations = relations(posts, ({ one }) => ({
	feed: one(feeds, {
		fields: [posts.feedId],
		references: [feeds.id],
	}),
}));

export type User = typeof users.$inferSelect;
export type Feed = typeof feeds.$inferSelect;
export type Post = typeof posts.$inferInsert;
