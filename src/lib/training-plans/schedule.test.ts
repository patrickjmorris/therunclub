import { afterEach, describe, expect, it, vi } from "vitest";
import { civilDate, localToday, parseIso, toIso, weekday } from "./civil-date";
import { getPlan, PLAN_SLUGS, TRAINING_PLANS, weekTotalKm } from "./plans";
import {
	buildSchedule,
	firstWeekendRace,
	fitsBefore,
	planStart,
} from "./schedule";

const plans = PLAN_SLUGS.map((slug) => TRAINING_PLANS[slug]);
const iso = (date: number | null) => (date === null ? null : toIso(date));
const day = (value: string) => {
	const date = parseIso(value);
	if (date === null) throw new Error(`bad date ${value}`);
	return date;
};

describe("plan distances", () => {
	it.each(plans)(
		"$slug: no long run is over 10% longer than the longest of the last 30 days",
		(plan) => {
			const longs = plan.weeks.map((week) => week.longKm ?? 0);
			longs.slice(0, -1).forEach((km, i) => {
				// Four earlier long runs fall inside 30 days, plus the base run
				// while week 1 is that recent.
				const recent = longs.slice(Math.max(0, i - 4), i);
				if (i < 4) recent.push(plan.baseKm);
				expect(km).toBeLessThanOrEqual(Math.max(...recent) * 1.1 + 1e-9);
			});
		},
	);

	it.each(plans)(
		"$slug: weekly distance stays within 15% of the highest so far",
		(plan) => {
			const totals = plan.weeks.map(weekTotalKm);
			totals.slice(1).forEach((total, i) => {
				const highest = Math.max(...totals.slice(0, i + 1));
				expect(total).toBeLessThanOrEqual(highest * 1.15);
			});
		},
	);

	it.each(plans)(
		"$slug: training drops by more than 40% before the race",
		(plan) => {
			const totals = plan.weeks.map(weekTotalKm);
			const peak = Math.max(...totals);
			const taper = plan.weeks.filter(
				(week) => week.focus === "taper" || week.focus === "race",
			);
			for (const week of taper) {
				expect(weekTotalKm(week)).toBeLessThan(peak * 0.6);
			}
		},
	);
});

describe("buildSchedule", () => {
	it("dates a 10K back from a Sunday race to week 1", () => {
		const weeks = buildSchedule(TRAINING_PLANS["10k"], day("2027-04-18"));
		expect(weeks[9].sessions.map((s) => [s.kind, iso(s.date)])).toEqual([
			["easy", "2027-04-13"],
			["easy", "2027-04-15"],
			["race", "2027-04-18"],
		]);
		expect(weeks[8].sessions.map((s) => iso(s.date))).toEqual([
			"2027-04-06",
			"2027-04-08",
			"2027-04-11",
		]);
		expect(weeks[0].sessions.map((s) => iso(s.date))).toEqual([
			"2027-02-09",
			"2027-02-11",
			"2027-02-14",
		]);
	});

	it("puts long runs on Saturday for a Saturday race", () => {
		const weeks = buildSchedule(
			TRAINING_PLANS["half-marathon"],
			day("2027-05-01"),
		);
		expect(weekday(weeks[0].sessions[2].date as number)).toBe(6);
		expect(iso(weeks[0].sessions[0].date)).toBe("2027-02-08");
	});

	it("counts through a leap day", () => {
		const weeks = buildSchedule(TRAINING_PLANS["10k"], day("2028-03-05"));
		expect(weeks[8].sessions.map((s) => iso(s.date))).toEqual([
			"2028-02-22",
			"2028-02-24",
			"2028-02-27",
		]);
		expect(iso(weeks[9].sessions[0].date)).toBe("2028-02-29");
	});

	it.each(plans)(
		"$slug: keeps every run in order for any race weekday",
		(plan) => {
			for (let race = day("2027-06-01"); race <= day("2028-07-01"); race++) {
				const sessions = buildSchedule(plan, race).flatMap((w) => w.sessions);
				const dates = sessions.map((s) => s.date as number);
				expect(dates.at(-1)).toBe(race);
				expect(dates[0]).toBe(planStart(plan, race));
				for (let i = 1; i < dates.length; i++) {
					const gap = dates[i] - dates[i - 1];
					expect(gap).toBeGreaterThanOrEqual(2);
					expect(gap).toBeLessThanOrEqual(5);
				}
				const longs = sessions.filter((s) => s.kind === "long");
				for (const { date } of longs) {
					expect(weekday(date as number)).toBe(weekday(race) === 6 ? 6 : 0);
				}
				expect(race - (longs.at(-1)?.date as number)).toBeGreaterThanOrEqual(4);
			}
		},
	);

	it("leaves dates empty without a race", () => {
		const weeks = buildSchedule(TRAINING_PLANS["10k"], null);
		expect(weeks).toHaveLength(10);
		expect(weeks.flatMap((w) => w.sessions).every((s) => !s.date)).toBe(true);
	});
});

describe("race too soon", () => {
	const plan = TRAINING_PLANS["10k"];

	it("fits when week 1 starts today, not when it started yesterday", () => {
		const race = day("2027-04-18");
		expect(fitsBefore(plan, race, day("2027-02-09"))).toBe(true);
		expect(fitsBefore(plan, race, day("2027-02-10"))).toBe(false);
	});

	it.each(plans)("$slug: offers the first weekend race that fits", (plan) => {
		for (let today = day("2026-12-24"); today < day("2027-02-01"); today++) {
			const race = firstWeekendRace(plan, today);
			expect(fitsBefore(plan, race, today)).toBe(true);
			for (let sooner = race - 1; sooner >= today; sooner--) {
				if (weekday(sooner) === 0 || weekday(sooner) === 6) {
					expect(fitsBefore(plan, sooner, today)).toBe(false);
				}
			}
		}
	});
});

describe("civil dates", () => {
	const originalTz = process.env.TZ;
	afterEach(() => {
		process.env.TZ = originalTz;
		vi.useRealTimers();
	});

	it("rejects dates that do not exist", () => {
		expect(parseIso("2027-02-29")).toBeNull();
		expect(parseIso("2028-02-29")).toBe(civilDate(2028, 2, 29));
		expect(parseIso("2027-13-01")).toBeNull();
		expect(parseIso("0002-04-18")).toBeNull();
		expect(parseIso("")).toBeNull();
	});

	it.each([
		// The same instant is a different day in different places.
		["Pacific/Kiritimati", "2027-01-01"],
		["Europe/London", "2026-12-31"],
		["America/Los_Angeles", "2026-12-31"],
	])("reads today from the clock in %s", (tz, expected) => {
		process.env.TZ = tz;
		expect(iso(localToday(new Date("2026-12-31T11:30:00Z")))).toBe(expected);
	});

	it.each([
		// Clocks change on 2027-03-14 (US), 2027-03-28 (EU), 2027-04-04 (AU).
		"America/New_York",
		"Europe/London",
		"Australia/Sydney",
		"Asia/Kolkata",
		"Pacific/Apia",
	])("gives the same plan across clock changes in %s", (tz) => {
		process.env.TZ = tz;
		const weeks = buildSchedule(TRAINING_PLANS["10k"], day("2027-04-18"));
		expect(iso(weeks[0].sessions[0].date)).toBe("2027-02-09");
		expect(weeks.map((w) => weekday(w.sessions[2].date as number))).toEqual(
			Array(10).fill(0),
		);
	});
});

it("only knows real plan slugs", () => {
	expect(getPlan("10k")?.raceName).toBe("10K");
	expect(getPlan("toString")).toBeUndefined();
});
