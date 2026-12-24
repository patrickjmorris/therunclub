import {
	type CivilDate,
	SATURDAY,
	SUNDAY,
	weekday,
} from "@/lib/training-plans/civil-date";
import type { PlanWeek, TrainingPlan } from "@/lib/training-plans/plans";

export type SessionKind = "easy" | "steady" | "long" | "race";

export interface Session {
	kind: SessionKind;
	km: number;
	steadyKm: number;
	/** Null until the runner picks a race date. */
	date: CivilDate | null;
}

export interface ScheduledWeek {
	number: number;
	focus: PlanWeek["focus"];
	/** Training distance. Leaves the race out of race week. */
	totalKm: number;
	sessions: Session[];
}

const WEEK = 7;
const EASY_BEFORE_LONG = 5;
const SECOND_BEFORE_LONG = 3;

/**
 * The last long run: the race's own weekday for a Saturday or Sunday race,
 * otherwise the last Sunday at least four days before the race.
 */
function lastLongRun(race: CivilDate): CivilDate {
	const day = weekday(race);
	if (day === SATURDAY || day === SUNDAY) return race - WEEK;
	return day >= 4 ? race - day : race - day - WEEK;
}

function raceWeekDates(race: CivilDate) {
	// After a Sunday long run, a Thursday or Friday race leaves room for one
	// short run, not two.
	return race - lastLongRun(race) >= WEEK
		? { easy: race - EASY_BEFORE_LONG, second: race - SECOND_BEFORE_LONG }
		: { easy: null, second: race - 2 };
}

function shortRuns(
	week: PlanWeek,
	easy: CivilDate | null,
	second: CivilDate | null,
): Session[] {
	return [
		{ kind: "easy", km: week.easyKm, steadyKm: 0, date: easy },
		{
			kind: week.steadyKm > 0 ? "steady" : "easy",
			km: week.secondKm,
			steadyKm: week.steadyKm,
			date: second,
		},
	];
}

export function buildSchedule(
	plan: TrainingPlan,
	race: CivilDate | null,
): ScheduledWeek[] {
	return plan.weeks.map((week, index) => {
		let sessions: Session[];
		if (week.longKm === null) {
			const dates = race === null ? null : raceWeekDates(race);
			sessions = shortRuns(week, dates?.easy ?? null, dates?.second ?? null);
			if (dates && dates.easy === null) sessions = sessions.slice(1);
			sessions.push({
				kind: "race",
				km: plan.raceKm,
				steadyKm: 0,
				date: race,
			});
		} else {
			const weeksToLast = plan.weeks.length - 2 - index;
			const long =
				race === null ? null : lastLongRun(race) - weeksToLast * WEEK;
			sessions = [
				...shortRuns(
					week,
					long === null ? null : long - EASY_BEFORE_LONG,
					long === null ? null : long - SECOND_BEFORE_LONG,
				),
				{ kind: "long", km: week.longKm, steadyKm: 0, date: long },
			];
		}
		return {
			number: index + 1,
			focus: week.focus,
			totalKm: sessions.reduce(
				(total, { kind, km }) => (kind === "race" ? total : total + km),
				0,
			),
			sessions,
		};
	});
}

export function planStart(plan: TrainingPlan, race: CivilDate): CivilDate {
	const weeksBeforeLast = plan.weeks.length - 2;
	return lastLongRun(race) - weeksBeforeLast * WEEK - EASY_BEFORE_LONG;
}

export function fitsBefore(
	plan: TrainingPlan,
	race: CivilDate,
	today: CivilDate,
) {
	return planStart(plan, race) >= today;
}

/** The first Saturday or Sunday race the whole plan fits in front of. */
export function firstWeekendRace(
	plan: TrainingPlan,
	today: CivilDate,
): CivilDate {
	let race = today + (plan.weeks.length - 1) * WEEK;
	while (
		(weekday(race) !== SATURDAY && weekday(race) !== SUNDAY) ||
		!fitsBefore(plan, race, today)
	) {
		race += 1;
	}
	return race;
}
