import { readConfig, setUser } from "@/config";
import {
	createFeed,
	createFeedFollow,
	createUser,
	deleteFeedFollow,
	deleteUsers,
	getFeed,
	getFeedFollowsForUser,
	getFeeds,
	getPostsForUser,
	getUser,
	getUsers,
} from "@/db/queries";
import type { Feed, User } from "@/db/schema";

async function handlerLogin(commandName: string, ...args: string[]) {
	if (args.length === 0) {
		throw new Error(`usage: ${commandName} <name>`);
	}

	const username = args[0];

	if (!username) {
		throw new Error("you must provide a username");
	}

	const existingUser = await getUser(username);

	if (!existingUser) {
		throw new Error(`User ${username} not found`);
	}

	await setUser(existingUser.name);
	console.log("User switched successfully!");
}

async function handlerRegister(commandName: string, ...args: string[]) {
	if (args.length === 0) {
		throw new Error(`usage: ${commandName} <name>`);
	}

	const username = args[0];

	if (!username) {
		throw new Error("you must provide a username");
	}

	const user = await createUser(username);

	if (!user) {
		throw new Error(`User ${username} not found`);
	}

	await setUser(user.name);
	console.log("User created successfully!");

	console.log(user);
}

async function handlerReset() {
	const users = await deleteUsers();

	if (!users) {
		throw new Error(`Unable to delete the users`);
	}

	console.log("Database reset successfully!");
}

async function handlerListUsers() {
	const users = await getUsers();
	const config = await readConfig();

	for (const user of users) {
		if (config.username === user.name) {
			console.log(`* ${user.name} (current)`);
			continue;
		}

		console.log(`* ${user.name}`);
	}
}

async function handlerAddFeed(
	commandName: string,
	user: User,
	...args: string[]
) {
	if (args.length === 0) {
		throw new Error(`usage: ${commandName} <name> <url>`);
	}

	const name = args[0];
	const url = args[1];

	if (!name) {
		throw new Error("you must provide a name");
	}

	if (!url) {
		throw new Error("you must provide a url");
	}

	const feed = await createFeed(name, url, user.id);

	if (!feed) {
		throw new Error(`Failed to create feed`);
	}

	const follow = await createFeedFollow(user.id, feed.id);

	console.log("Feed created successfully:");
	console.log(`${follow.feedname} - ${follow.username}`);
}

async function printFeed(feed: Feed, user: User) {
	console.log(`* ID:            ${feed.id}`);
	console.log(`* Created:       ${feed.createdAt}`);
	console.log(`* Updated:       ${feed.updatedAt}`);
	console.log(`* name:          ${feed.name}`);
	console.log(`* URL:           ${feed.url}`);
	console.log(`* User:          ${user.name}`);
}

async function handlerListFeeds(_: string) {
	const feeds = await getFeeds();

	if (feeds.length === 0) {
		console.log(`No feeds found.`);
		return;
	}

	console.log(`Found %d feeds:\n`, feeds.length);

	for (const feed of feeds) {
		console.log(`* name:          ${feed.name}`);
		console.log(`* URL:           ${feed.url}`);
		console.log(`* User:          ${feed.user.name}`);
		console.log(`=====================================`);
	}
}

async function handlerFollow(
	commandName: string,
	user: User,
	...args: string[]
) {
	if (args.length === 0) {
		throw new Error(`usage: ${commandName} <url>`);
	}

	const url = args[0];

	if (!url) {
		throw new Error("you must provide a url");
	}

	const feed = await getFeed(url);

	if (!feed) {
		throw new Error("there is no feed with this url");
	}

	const follow = await createFeedFollow(user.id, feed.id);

	if (!follow) {
		throw new Error("unable to follow the feed");
	}

	console.log(`${follow.username} is now following ${follow.feedname}`);
}

async function handlerFollowing(commandName: string, user: User) {
	const feeds = await getFeedFollowsForUser(user);

	if (feeds.length === 0) {
		console.log(`${commandName}: You are not following any feeds.`);
		return;
	}

	console.log(`${commandName}: You are following:\n`);

	for (const follow of feeds) {
		console.log(`- ${follow.feed.name}`);
	}
}

async function handlerUnFollow(
	commandName: string,
	user: User,
	...args: string[]
) {
	if (args.length === 0) {
		throw new Error(`usage: ${commandName} <url>`);
	}

	const url = args[0];

	if (!url) {
		throw new Error("you must provide a url");
	}

	const feed = await getFeed(url);

	if (!feed) {
		throw new Error("no feed found with this url");
	}

	await deleteFeedFollow(user, feed);

	console.log(`${user.name} unfollowed ${feed.name}`);
}

async function handlerBrowse(
	commandName: string,
	user: User,
	...args: string[]
) {
	console.log(`usage: ${commandName} optional <limit>`);

	const limit = args[0] ?? 2;

	const posts = await getPostsForUser(user, Number(limit));

	for (const post of posts) {
		console.log(`* Title:          ${post.title}`);
		console.log(`* URL:           ${post.url}`);
		console.log(`* Description:          ${post.description}`);
		console.log(`* Published At:          ${post.publishedAt}`);
		console.log(`=====================================`);
	}
}

export {
	handlerAddFeed,
	handlerBrowse,
	handlerFollow,
	handlerFollowing,
	handlerListFeeds,
	handlerListUsers,
	handlerLogin,
	handlerRegister,
	handlerReset,
	handlerUnFollow,
	printFeed,
};
