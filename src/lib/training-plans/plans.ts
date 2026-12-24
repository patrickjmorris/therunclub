export type PlanSlug = "10k" | "half-marathon";

export interface PlanWeek {
	/** Easy run, five days before the long run. */
	easyKm: number;
	/** Second short run, three days before the long run. */
	secondKm: number;
	/** Part of the second run at steady effort. The rest is easy. */
	steadyKm: number;
	/** Null in race week: the race is the long run. */
	longKm: number | null;
	focus?: "cutback" | "taper" | "race";
}

export interface TrainingPlan {
	slug: PlanSlug;
	raceName: string;
	raceKm: number;
	/** Longest run a runner should already manage before week 1. */
	baseKm: number;
	weeks: PlanWeek[];
}

const week = (
	easyKm: number,
	secondKm: number,
	steadyKm: number,
	longKm: number | null,
	focus?: PlanWeek["focus"],
): PlanWeek => ({ easyKm, secondKm, steadyKm, longKm, focus });

// The distances are our own. The limits they respect (checked in
// schedule.test.ts) come from the sources listed on the plan pages:
// - no long run is more than 10% longer than the longest of the last 30 days
// - weekly distance stays within 15% of the highest week so far
// - training volume drops by 41-60% or more in the last week or two
export const TRAINING_PLANS: Record<PlanSlug, TrainingPlan> = {
	"10k": {
		slug: "10k",
		raceName: "10K",
		raceKm: 10,
		baseKm: 5,
		weeks: [
			week(3, 3, 0, 5),
			week(3, 3, 0, 5.5),
			week(4, 3, 1, 6),
			week(4, 3, 1, 6.5),
			week(3, 3, 0, 5, "cutback"),
			week(4, 4, 2, 7),
			week(5, 4, 2, 7.5),
			week(5, 4, 2, 8),
			week(5, 4, 2, 8.5),
			week(4, 3, 0, null, "race"),
		],
	},
	"half-marathon": {
		slug: "half-marathon",
		raceName: "Half marathon",
		raceKm: 21.0975,
		baseKm: 10,
		weeks: [
			week(5, 5, 0, 10),
			week(5, 5, 2, 11),
			week(6, 5, 2, 12),
			week(5, 4, 0, 9, "cutback"),
			week(6, 6, 3, 13),
			week(7, 6, 3, 14),
			week(7, 6, 3, 15),
			week(5, 5, 0, 11, "cutback"),
			week(8, 6, 3, 16),
			week(8, 7, 4, 17),
			week(5, 4, 2, 10, "taper"),
			week(5, 3, 0, null, "race"),
		],
	},
};

export const PLAN_SLUGS = Object.keys(TRAINING_PLANS) as PlanSlug[];

export function getPlan(slug: string): TrainingPlan | undefined {
	return PLAN_SLUGS.includes(slug as PlanSlug)
		? TRAINING_PLANS[slug as PlanSlug]
		: undefined;
}

export function planPath(slug: PlanSlug) {
	return `/training-plans/${slug}`;
}

export function weekTotalKm(week: PlanWeek) {
	return week.easyKm + week.secondKm + (week.longKm ?? 0);
}

export function longestRunKm(plan: TrainingPlan) {
	return Math.max(...plan.weeks.map((week) => week.longKm ?? 0));
}
