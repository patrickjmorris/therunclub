import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const get = (query: string) =>
	GET(
		new NextRequest(`https://x.test/training-plans/10k/calendar.ics?${query}`),
		{
			params: Promise.resolve({ plan: "10k" }),
		},
	);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("refuses a race that is too soon, like the page does", async () => {
	vi.setSystemTime("2026-12-24T18:00:00Z");
	const response = await get("race=2026-12-27");
	expect(response.status).toBe(400);
	expect(await response.text()).toContain("too soon");
});

it("allows week 1 to start today anywhere on Earth", async () => {
	// 2027-02-09 is the first run. It is still that day in Hawaii here.
	vi.setSystemTime("2027-02-10T08:00:00Z");
	const response = await get("race=2027-04-18");
	expect(response.status).toBe(200);
	expect(response.headers.get("Content-Type")).toContain("text/calendar");

	vi.setSystemTime("2027-02-10T12:00:00Z");
	expect((await get("race=2027-04-18")).status).toBe(400);
});
