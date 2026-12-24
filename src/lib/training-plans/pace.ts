import type { Session } from "@/lib/training-plans/schedule";
import { zonePaceRange } from "@/lib/training-zones";
import { formatTime } from "@/lib/utils/time";

export type Unit = "mi" | "km";

const KM_PER_MILE = 1.609344;
const FASTEST_SECONDS_PER_KM = 150; // about world-record 5K pace
const SLOWEST_SECONDS_PER_KM = 15 * 60; // a walk

export function parseUnit(value: string | null | undefined): Unit {
	return value === "km" ? "km" : "mi";
}

const kmPerUnit = (unit: Unit) => (unit === "mi" ? KM_PER_MILE : 1);

/** "10:30" per unit to seconds per km. Null if it is not a running pace. */
export function parsePace(value: string, unit: Unit): number | null {
	const match = /^(\d{1,2}):([0-5]?\d)?$/.exec(value);
	if (!match) return null;
	const seconds = Number(match[1]) * 60 + Number(match[2] ?? 0);
	const perKm = seconds / kmPerUnit(unit);
	return perKm >= FASTEST_SECONDS_PER_KM && perKm <= SLOWEST_SECONDS_PER_KM
		? perKm
		: null;
}

/** Seconds per km to "10:30" in the runner's unit, with no unit label. */
export function formatPace(secondsPerKm: number, unit: Unit) {
	return formatTime(Math.round(secondsPerKm * kmPerUnit(unit)));
}

// Rounded down, so a week-on-week step never reads as more than 10%.
const shownTenths = (km: number, unit: Unit) =>
	Math.floor((km / kmPerUnit(unit)) * 10);

export function formatDistance(km: number, unit: Unit) {
	return `${shownTenths(km, unit) / 10} ${unit}`;
}

/** Adds the distances as shown, so a total always matches its runs. */
export function formatTotal(kms: number[], unit: Unit) {
	const tenths = kms.reduce((sum, km) => sum + shownTenths(km, unit), 0);
	return `${tenths / 10} ${unit}`;
}

function paceRange(zone: "easy" | "endurance", fiveKPace: number, unit: Unit) {
	const { fastest, slowest } = zonePaceRange(zone, fiveKPace);
	return `${formatPace(fastest, unit)}–${formatPace(slowest, unit)} /${unit}`;
}

export const easyPace = (fiveKPace: number, unit: Unit) =>
	paceRange("easy", fiveKPace, unit);

export const steadyPace = (fiveKPace: number, unit: Unit) =>
	paceRange("endurance", fiveKPace, unit);

export const fiveKTime = (fiveKPace: number) =>
	formatTime(Math.round(fiveKPace * 5));

/** Riegel's formula: T2 = T1 x (D2 / D1)^1.06. */
export function predictedTime(fiveKPace: number, raceKm: number) {
	const seconds = fiveKPace * 5 * (raceKm / 5) ** 1.06;
	// An estimate, so no seconds.
	const total = Math.round(seconds / 60);
	const hours = Math.floor(total / 60);
	const minutes = `${total % 60} min`;
	return hours > 0 ? `${hours} hr ${minutes}` : minutes;
}

export function sessionTitle(session: Session, raceName: string, unit: Unit) {
	const distance = formatDistance(session.km, unit);
	switch (session.kind) {
		case "easy":
			return `${distance} easy`;
		case "steady":
			return `${distance} with ${formatDistance(session.steadyKm, unit)} steady`;
		case "long":
			return `${distance} long run`;
		case "race":
			return `${raceName} race`;
	}
}
