import { scrapeFeeds } from "@/db/queries";
import { parseDuration } from "@/lib/parse-duration";

async function handlerAgg(commandName: string, ...args: string[]) {
	if (args.length === 0) {
		throw new Error(`usage: ${commandName} <time_between_reqs>`);
	}

	const timeBetweenRequests = args[0];

	if (!timeBetweenRequests) {
		throw new Error("you must provide a <time_between_reqs>");
	}

	const duration = parseDuration(timeBetweenRequests);

	console.log(`Collecting feeds every ${timeBetweenRequests}`);

	await scrapeFeeds().catch(console.error);

	const interval = setInterval(() => {
		scrapeFeeds().catch(console.error);
	}, duration);

	await new Promise<void>((resolve) => {
		process.on("SIGINT", () => {
			console.log("Shutting down feed aggregator...");
			clearInterval(interval);
			resolve();
		});
	});
}

export { handlerAgg };
