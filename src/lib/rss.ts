import { fetch } from "bun";
import { XMLParser } from "fast-xml-parser";

type RSSFeed = {
	channel: {
		title: string;
		link: string;
		description: string;
		item: RSSItem[];
	};
};

type RSSItem = {
	title: string;
	link: string;
	description: string;
	pubDate: string;
};

/**
 * ParsedChannel and ParsedRSS represent the raw shape of the XML after parsing. All fields are types loosely since we can't guarantee what the parser returns
 */
type ParsedChannel = {
	title: string;
	link: string;
	description: string;
	item: Partial<RSSItem>[];
};

type ParsedRSS = {
	rss: {
		channel: ParsedChannel;
	};
};

async function fetchFeed(feedURL: string): Promise<RSSFeed> {
	const res = await fetch(feedURL, {
		headers: {
			"User-Agent": "aggregator",
			accept: "application/rss+xml",
		},
	});

	if (!res.ok) {
		throw new Error(`Response status: ${res.status}`);
	}

	const xml = await res.text();
	const parser = new XMLParser();

	// parser.parse() returns `any` by default, so we cast it to ParsedRSS
	// to get type safety when accessing nested properties.
	const result: ParsedRSS = parser.parse(xml);

	const channel = result.rss.channel;

	if (!channel) {
		throw new Error("failed to parse channel");
	}

	if (
		!channel.title ||
		!channel.link ||
		!channel.description ||
		!channel.item
	) {
		throw new Error("failed to parse channel");
	}

	// Partial<RSSItem>[] is used here because the raw parsed data has no guarantees —
	// any field could be missing. This honestly represents the uncertainty of external data.
	// If there is only one item, the parser returns an object instead of an array, so
	// we normalize it into an array with [channel.item].
	const rawItems: Partial<RSSItem>[] = Array.isArray(channel.item)
		? channel.item
		: [channel.item];

	const rssItems: RSSItem[] = rawItems
		// Destructure each raw item and rebuild it with only the four fields we care about.
		// This strips out any extra fields the parser may have added.
		.map(({ title, pubDate, description, link }) => ({
			title,
			link,
			description,
			pubDate,
		}))
		// The !! double bang converts a value to a strict boolean:
		// undefined/null/empty string → false, a real string → true.
		// This filters out any items that are missing required fields.
		//
		// `item is RSSItem` is a type predicate. TypeScript's .filter() isn't smart
		// enough to narrow the type based on boolean checks alone — it would still
		// return Partial<RSSItem>[] even after filtering. The type predicate explicitly
		// tells the compiler: "if this function returns true, treat item as a full RSSItem".
		// This is how we "upgrade" the type from Partial<RSSItem>[] to RSSItem[].
		.filter(
			(item): item is RSSItem =>
				!!item.title && !!item.link && !!item.description && !!item.pubDate,
		);

	const rss: RSSFeed = {
		channel: {
			title: channel.title,
			description: channel.description,
			link: channel.link,
			item: rssItems,
		},
	};

	return rss;
}

export { fetchFeed };
