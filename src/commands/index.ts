import { readConfig } from "@/config";
import { getUser } from "@/db/queries";
import type { User } from "@/db/schema";

type CommandHandler = (commandName: string, ...args: string[]) => Promise<void>;
type CommandsRegistry = Record<string, CommandHandler>;

type UserCommandHandler = (
	commandName: string,
	user: User,
	...args: string[]
) => Promise<void>;

function registerCommand(
	registry: CommandsRegistry,
	commandName: string,
	handler: CommandHandler,
) {
	registry[commandName] = handler;
}

async function runCommand(
	registry: CommandsRegistry,
	commandName: string,
	...args: string[]
): Promise<void> {
	const handler = registry[commandName];

	if (!handler) {
		throw new Error(`Unknown command: ${commandName}`);
	}

	await handler(commandName, ...args);
}

async function getLoggedInUser() {
	const config = await readConfig();

	if (!config.username) {
		throw new Error("no user available");
	}

	const user = await getUser(config.username);

	if (!user) {
		throw new Error(`user ${config.username} not found`);
	}

	return user;
}

function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
	return async (commandName: string, ...args: string[]) => {
		const user = await getLoggedInUser();
		return handler(commandName, user, ...args);
	};
}

export type { CommandHandler, CommandsRegistry, UserCommandHandler };
export { middlewareLoggedIn, registerCommand, runCommand };
