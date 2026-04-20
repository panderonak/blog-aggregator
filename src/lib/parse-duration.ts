function parseDuration(durationStr: string): number {
	const regex = /^(\d+)(ms|s|m|h)$/;
	const match = durationStr.match(regex);

	if (!match) {
		throw new Error("not a valid duration");
	}

	const value = Number(match[1]);
	const unit = match[2];

	if (!value || !unit) {
		throw new Error("not a valid duration");
	}

	if (!isUnit(unit)) {
		throw new Error("not a valid unit");
	}

	return value * getMultiplier(unit);
}

type Unit = "ms" | "s" | "m" | "h";

function isUnit(value: string): value is Unit {
	return ["ms", "s", "m", "h"].includes(value as Unit);
}

function getMultiplier(unit: Unit): number {
	switch (unit) {
		case "ms":
			return 1;
		case "s":
			return 1000;
		case "m":
			return 60 * 1000;
		case "h":
			return 60 * 60 * 1000;
		default:
			throw new Error(`Unsupported unit: ${unit}`);
	}
}

export { parseDuration };
