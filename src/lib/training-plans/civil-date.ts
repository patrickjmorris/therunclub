// A calendar date as whole days since 1970-01-01, with no time or time zone.
// Adding 7 is always one week later, whatever daylight saving does.
export type CivilDate = number;

const MS_PER_DAY = 86_400_000;

export const SUNDAY = 0;
export const SATURDAY = 6;

export function civilDate(year: number, month: number, day: number): CivilDate {
	return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

export function toIso(date: CivilDate) {
	return new Date(date * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Null for anything that is not a real date from 2000 to 2099. */
export function parseIso(value: string): CivilDate | null {
	const match = /^(20\d{2})-(\d{2})-(\d{2})$/.exec(value);
	if (!match) return null;
	const date = civilDate(Number(match[1]), Number(match[2]), Number(match[3]));
	return toIso(date) === value ? date : null;
}

/** The date on the runner's own clock. */
export function localToday(now = new Date()): CivilDate {
	return civilDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** The date where the day starts last (UTC-12), for code with no runner clock. */
export function earliestToday(now = Date.now()): CivilDate {
	return Math.floor((now - MS_PER_DAY / 2) / MS_PER_DAY);
}

/** 0 is Sunday, as in Date.getDay(). 1970-01-01 was a Thursday. */
export function weekday(date: CivilDate) {
	return (date + 4) % 7;
}

export function formatDate(
	date: CivilDate,
	options: Intl.DateTimeFormatOptions,
) {
	return new Intl.DateTimeFormat("en-US", {
		...options,
		timeZone: "UTC",
	}).format(date * MS_PER_DAY);
}

export function longDate(date: CivilDate) {
	return formatDate(date, {
		weekday: "long",
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}
