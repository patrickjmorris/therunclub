import { absoluteUrl } from "@/config/site";
import { type CivilDate, toIso } from "@/lib/training-plans/civil-date";
import {
	easyPace,
	formatDistance,
	formatPace,
	predictedTime,
	sessionTitle,
	steadyPace,
	type Unit,
} from "@/lib/training-plans/pace";
import { planPath, type TrainingPlan } from "@/lib/training-plans/plans";
import { buildSchedule, type Session } from "@/lib/training-plans/schedule";

export interface CalendarOptions {
	plan: TrainingPlan;
	race: CivilDate;
	/** 5K pace in seconds per km. */
	pace: number | null;
	unit: Unit;
	now?: Date;
}

export function calendarPath(
	plan: TrainingPlan,
	race: CivilDate,
	pace: number | null,
	unit: Unit,
) {
	const params = new URLSearchParams({ race: toIso(race), unit });
	if (pace !== null) params.set("pace", formatPace(pace, unit));
	return `${planPath(plan.slug)}/calendar.ics?${params}`;
}

const escapeText = (text: string) =>
	text.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");

// RFC 5545: lines are at most 75 octets; a continuation starts with a space.
function fold(line: string) {
	const encoder = new TextEncoder();
	const lines: string[] = [];
	let current = "";
	let octets = 0;
	for (const char of line) {
		const size = encoder.encode(char).length;
		if (octets + size > 75) {
			lines.push(current);
			current = " ";
			octets = 1;
		}
		current += char;
		octets += size;
	}
	return [...lines, current].join("\r\n");
}

const basicDate = (date: CivilDate) => toIso(date).replaceAll("-", "");

function describe(
	session: Session,
	{ plan, pace, unit }: Pick<CalendarOptions, "plan" | "pace" | "unit">,
) {
	const easy = `Easy pace${pace ? `: ${easyPace(pace, unit)}` : ""}. You should be able to talk in full sentences.`;
	switch (session.kind) {
		case "easy":
			return easy;
		case "long":
			return `${easy} Walk breaks are fine.`;
		case "steady": {
			const ends = formatDistance((session.km - session.steadyKm) / 2, unit);
			return `Start with about ${ends} easy, run ${formatDistance(session.steadyKm, unit)} steady, then finish easy to reach ${formatDistance(session.km, unit)}.\n${easy}\nSteady pace${pace ? `: ${steadyPace(pace, unit)}` : ""}. You can talk, but only in short sentences.`;
		}
		case "race":
			return `Start slower than you think you need to.${
				pace
					? ` Estimated finish from your 5K pace: about ${predictedTime(pace, plan.raceKm)}.`
					: ""
			}`;
	}
}

export function buildCalendar({
	plan,
	race,
	pace,
	unit,
	now = new Date(),
}: CalendarOptions) {
	const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
	const weeks = buildSchedule(plan, race);
	const events = weeks.flatMap((week) =>
		week.sessions.flatMap((session, index) => {
			if (session.date === null) return [];
			return [
				"BEGIN:VEVENT",
				// Stable, so a second download updates the runs instead of
				// adding them twice.
				`UID:${plan.slug}-${toIso(race)}-w${week.number}-${index}@therunclub.xyz`,
				`DTSTAMP:${stamp}`,
				`DTSTART;VALUE=DATE:${basicDate(session.date)}`,
				`DTEND;VALUE=DATE:${basicDate(session.date + 1)}`,
				`SUMMARY:${escapeText(sessionTitle(session, plan.raceName, unit))}`,
				`DESCRIPTION:${escapeText(
					`${describe(session, { plan, pace, unit })}\n\nWeek ${week.number} of ${weeks.length}. Stop and get medical help for chest pain, dizziness, or unusual shortness of breath.\n${absoluteUrl(planPath(plan.slug))}`,
				)}`,
				"TRANSP:TRANSPARENT",
				"END:VEVENT",
			];
		}),
	);
	return `${[
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//The Run Club//Training Plans//EN",
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
		`X-WR-CALNAME:${escapeText(`${plan.raceName} training plan`)}`,
		...events,
		"END:VCALENDAR",
	]
		.map(fold)
		.join("\r\n")}\r\n`;
}
