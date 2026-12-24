import { describe, expect, it } from "vitest";
import { buildCalendar, calendarPath } from "./calendar";
import { parseIso } from "./civil-date";
import {
	easyPace,
	fiveKTime,
	formatDistance,
	formatTotal,
	parsePace,
	predictedTime,
	steadyPace,
} from "./pace";
import { TRAINING_PLANS } from "./plans";

const plan = TRAINING_PLANS["10k"];
const race = parseIso("2027-04-18") as number;

describe("pace", () => {
	it("reads minutes and seconds per mile or km", () => {
		expect(parsePace("10:00", "km")).toBe(600);
		expect(parsePace("10:00", "mi")).toBeCloseTo(372.8, 1);
		expect(parsePace("10:", "km")).toBe(600);
		for (const bad of ["", ":30", "10:75", "1:00", "40:00", "ten"]) {
			expect(parsePace(bad, "mi")).toBeNull();
		}
	});

	it("uses the calculator's zones on the 5K pace", () => {
		const pace = parsePace("10:00", "mi") as number;
		expect(easyPace(pace, "mi")).toBe("12:00–14:00 /mi");
		expect(steadyPace(pace, "mi")).toBe("10:30–12:00 /mi");
		expect(fiveKTime(pace)).toBe("31:04");
		expect(predictedTime(300, 10)).toBe("52 min");
		expect(predictedTime(300, 21.0975)).toBe("1 hr 55 min");
	});

	it("shows distances in either unit", () => {
		expect(formatDistance(10, "mi")).toBe("6.2 mi");
		expect(formatDistance(5.5, "km")).toBe("5.5 km");
	});

	it("totals the distances as shown", () => {
		// 4 + 4 + 7 km: 2.4 + 2.4 + 4.3 mi.
		expect(formatTotal([4, 4, 7], "mi")).toBe("9.1 mi");
		expect(formatTotal([3, 3, 5.5], "km")).toBe("11.5 km");
	});

	it.each(["mi", "km"] as const)(
		"keeps displayed %s steps within 10%",
		(unit) => {
			for (const { baseKm, weeks } of Object.values(TRAINING_PLANS)) {
				let longest = Number.parseFloat(formatDistance(baseKm, unit));
				for (const { longKm } of weeks) {
					if (longKm === null) continue;
					const shown = Number.parseFloat(formatDistance(longKm, unit));
					expect(shown).toBeLessThanOrEqual(longest * 1.1 + 1e-9);
					longest = Math.max(longest, shown);
				}
			}
		},
	);
});

describe("buildCalendar", () => {
	const options = {
		plan,
		race,
		pace: parsePace("10:00", "mi"),
		unit: "mi" as const,
		now: new Date("2026-12-24T18:00:00.123Z"),
	};
	const ics = buildCalendar(options);
	const unfolded = ics.replace(/\r\n /g, "");

	it("writes one all-day event per run, ending on race day", () => {
		expect(unfolded.match(/BEGIN:VEVENT/g)).toHaveLength(30);
		expect(unfolded).toContain(
			"DTSTAMP:20261224T180000Z\r\nDTSTART;VALUE=DATE:20270209\r\nDTEND;VALUE=DATE:20270210\r\nSUMMARY:1.8 mi easy",
		);
		expect(unfolded).toContain(
			"DTSTART;VALUE=DATE:20270418\r\nDTEND;VALUE=DATE:20270419\r\nSUMMARY:10K race",
		);
	});

	it("ends an all-day event on the next month's first day", () => {
		const leap = buildCalendar({
			...options,
			race: parseIso("2028-03-05") as number,
		});
		expect(leap).toContain(
			"DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301",
		);
	});

	it("folds lines at 75 octets with CRLF and escapes commas", () => {
		for (const line of ics.split("\r\n")) {
			expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
			expect(line).not.toContain("\n");
		}
		expect(unfolded).toContain("12:00–14:00 /mi");
		expect(unfolded).toContain("chest pain\\, dizziness");
	});

	it("keeps event ids stable when the pace changes", () => {
		const ids = (text: string) => text.match(/^UID:.*$/gm);
		const other = buildCalendar({ ...options, pace: null, unit: "km" });
		expect(ids(other)).toEqual(ids(ics));
		expect(new Set(ids(ics)).size).toBe(30);
		expect(other).not.toMatch(/NaN|null/);
	});
});

it("links to the calendar with the same choices", () => {
	expect(calendarPath(plan, race, parsePace("10:30", "mi"), "mi")).toBe(
		"/training-plans/10k/calendar.ics?race=2027-04-18&unit=mi&pace=10%3A30",
	);
});
