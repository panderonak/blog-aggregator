import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
	type Feed,
	feedFollows,
	feeds,
	type Post,
	posts,
	type User,
	users,
} from "@/db/schema";
import { fetchFeed } from "@/lib/rss";

async function createUser(name: string) {
	const [user] = await db
		.insert(users)
		.values({
			name,
		})
		.returning();

	return user;
}

async function getUser(name: string) {
	const user = await db.query.users.findFirst({
		where: (user, { eq }) => eq(user.name, name),
	});

	return user;
}

async function deleteUsers() {
	return await db.delete(users);
}

async function getUsers() {
	const users = await db.query.users.findMany({
		orderBy: ({ createdAt }, { desc }) => desc(createdAt),
	});

	return users;
}

async function createFeed(name: string, url: string, userId: string) {
	const existingFeed = await db.query.feeds.findFirst({
		where: (feed, { eq, or }) => or(eq(feed.name, name), eq(feed.url, url)),
	});

	if (existingFeed) {
		throw new Error("feed with this details already exists");
	}

	const [feed] = await db
		.insert(feeds)
		.values({
			name,
			url,
			userId,
		})
		.returning();

	return feed;
}

async function getFeeds() {
	return await db.query.feeds.findMany({
		with: {
			user: {
				columns: {
					name: true,
				},
			},
		},
	});
}

async function getFeed(url: string) {
	return db.query.feeds.findFirst({
		where: (feed, { eq }) => eq(feed.url, url),
	});
}

async function createFeedFollow(userId: string, feedId: string) {
	const existing = await db.query.feedFollows.findFirst({
		where: (feed, { eq, and }) =>
			and(eq(feed.userId, userId), eq(feed.feedId, feedId)),
	});

	if (existing) {
		throw new Error("You are already following");
	}

	const [follow] = await db
		.insert(feedFollows)
		.values({
			userId,
			feedId,
		})
		.returning();

	if (!follow) {
		throw new Error("unable to follow this feed");
	}

	const result = await db.query.feedFollows.findFirst({
		where: ({ id }, { eq }) => eq(id, follow.id),
		with: {
			user: {
				columns: {
					name: true,
				},
			},
			feed: {
				columns: {
					name: true,
				},
			},
		},
	});

	if (!result) {
		throw new Error("Unable to fetch follow details");
	}

	return {
		...follow,
		username: result.user.name,
		feedname: result.feed.name,
	};
}

async function getFeedFollowsForUser(user: User) {
	return await db.query.feedFollows.findMany({
		where: ({ userId }, { eq }) => eq(userId, user.id),
		with: {
			feed: {
				columns: {
					name: true,
				},
			},
			user: {
				columns: {
					name: true,
				},
			},
		},
	});
}

async function deleteFeedFollow(user: User, feed: Feed) {
	const existing = await db.query.feedFollows.findFirst({
		where: ({ userId, feedId }, { eq, and }) =>
			and(eq(userId, user.id), eq(feedId, feed.id)),
	});

	if (!existing) {
		throw new Error("you are not following this feed");
	}

	await db
		.delete(feedFollows)
		.where(
			and(eq(feedFollows.userId, user.id), eq(feedFollows.feedId, feed.id)),
		);
}

async function markFeedFetched(id: string) {
	return await db
		.update(feeds)
		.set({ lastFetchedAt: new Date() })
		.where(eq(feeds.id, id));
}

async function getNextFeedToFetch() {
	const [result] = await db
		.select()
		.from(feeds)
		.orderBy(sql`${feeds.lastFetchedAt} asc nulls first`)
		.limit(1);

	return result;
}

async function scrapeFeeds() {
	const feed = await getNextFeedToFetch();

	if (!feed) {
		throw new Error("unable to get the next feed");
	}

	const { id, url } = feed;

	const rss = await fetchFeed(url);

	await markFeedFetched(id);

	for (const item of rss.channel.item) {
		await createPost({
			title: item.title,
			description: item.description,
			publishedAt: new Date(item.pubDate),
			feedId: id,
			url: item.link,
		});
	}
}

async function createPost({
	title,
	url,
	description,
	publishedAt,
	feedId,
}: Pick<Post, "title" | "url" | "description" | "publishedAt" | "feedId">) {
	await db.insert(posts).values({
		title,
		url,
		description,
		publishedAt,
		feedId,
	});
}

export async function getPostsForUser(user: User, limit: number) {
	const result = await db
		.select({
			title: posts.title,
			url: posts.url,
			description: posts.description,
			publishedAt: posts.publishedAt,
		})
		.from(posts)
		.innerJoin(feeds, eq(feeds.id, posts.feedId))
		.innerJoin(users, eq(users.id, feeds.userId))
		.where(eq(users.id, user.id))
		.orderBy(desc(posts.publishedAt))
		.limit(limit);
	return result;
}

export {
	createFeed,
	createFeedFollow,
	createPost,
	createUser,
	deleteFeedFollow,
	deleteUsers,
	getFeed,
	getFeedFollowsForUser,
	getFeeds,
	getNextFeedToFetch,
	getUser,
	getUsers,
	markFeedFetched,
	scrapeFeeds,
};
