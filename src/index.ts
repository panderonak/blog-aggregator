import { argv } from "node:process";
import {
	type CommandsRegistry,
	middlewareLoggedIn,
	registerCommand,
	runCommand,
} from "@/commands";
import { handlerAgg } from "@/commands/aggregator";
import {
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
} from "@/commands/users";

async function main() {
	const args = argv.slice(2);

	if (!args || args.length === 0) {
		console.log("usage: cli <command> [args...]");
		process.exit(1);
	}

	const [commandName, ...commandArgs] = args;

	if (!commandName) {
		throw new Error("h");
	}

	const commandsRegistry: CommandsRegistry = {};

	registerCommand(commandsRegistry, "login", handlerLogin);
	registerCommand(commandsRegistry, "register", handlerRegister);
	registerCommand(commandsRegistry, "reset", handlerReset);
	registerCommand(commandsRegistry, "users", handlerListUsers);
	registerCommand(commandsRegistry, "agg", handlerAgg);
	registerCommand(
		commandsRegistry,
		"addfeed",
		middlewareLoggedIn(handlerAddFeed),
	);
	registerCommand(commandsRegistry, "feeds", handlerListFeeds);

	registerCommand(
		commandsRegistry,
		"follow",
		middlewareLoggedIn(handlerFollow),
	);

	registerCommand(
		commandsRegistry,
		"following",
		middlewareLoggedIn(handlerFollowing),
	);

	registerCommand(
		commandsRegistry,
		"unfollow",
		middlewareLoggedIn(handlerUnFollow),
	);

	registerCommand(
		commandsRegistry,
		"browse",
		middlewareLoggedIn(handlerBrowse),
	);

	try {
		await runCommand(commandsRegistry, commandName, ...commandArgs);
	} catch (err) {
		if (err instanceof Error) {
			console.error(`Error running command ${commandName}: ${err.message}`);
		} else {
			console.error(`Error running command ${commandName}: ${err}`);
		}

		process.exit(1);
	}
	process.exit(0);
}

main();
