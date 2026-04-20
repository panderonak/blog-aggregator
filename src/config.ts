import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// App-level config (camelCase)
type Config = {
	dbUrl: string;
	username?: string;
};

// Raw JSON shape (snake_case)
type RawConfig = {
	db_url: unknown;
	username?: unknown;
};

async function setUser(username: string) {
	const currentConfig = await readConfig();

	const updatedConfig: Config = {
		...currentConfig,
		username,
	};

	console.log("Writing....");
	await writeConfig(updatedConfig);
}

async function readConfig(): Promise<Config> {
	const filePath = getConfigFilePath();

	const fileContent = await fs.readFile(filePath, "utf-8");
	const parsedJson = JSON.parse(fileContent);

	return validateConfig(parsedJson);
}

async function writeConfig(config: Config): Promise<void> {
	const filePath = getConfigFilePath();

	const rawConfig = {
		db_url: config.dbUrl,
		username: config.username,
	};

	const json = JSON.stringify(rawConfig, null, 2);

	await fs.writeFile(filePath, json, "utf-8");
}

function getConfigFilePath(): string {
	return path.join(os.homedir(), ".config.json");
}

function validateConfig(raw: unknown): Config {
	if (typeof raw !== "object" || raw === null) {
		throw new Error("Invalid config: not an object");
	}

	const obj = raw as RawConfig;

	if (typeof obj.db_url !== "string") {
		throw new Error("Invalid config: db_url must be a string");
	}

	if (obj.username !== undefined && typeof obj.username !== "string") {
		throw new Error("Invalid config: username must be a string");
	}

	return {
		dbUrl: obj.db_url,
		username: obj.username,
	};
}

export type { Config };
export { readConfig, setUser };
