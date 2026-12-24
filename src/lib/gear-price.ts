const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Prices last updated before this moment are too old to show or compare. */
export function gearPriceCutoff(): Date {
	return new Date(Date.now() - MAX_AGE_MS);
}

export function isGearPriceFresh(updatedAt: Date | null): boolean {
	return updatedAt !== null && updatedAt >= gearPriceCutoff();
}
