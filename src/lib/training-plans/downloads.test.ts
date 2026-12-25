import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { countPlanDownload } from "./downloads";

const { values, save } = vi.hoisted(() => {
	const save = vi.fn(async () => {});
	return {
		save,
		values: vi.fn((_row: unknown) => ({ onConflictDoUpdate: save })),
	};
});
vi.mock("@/db/client", () => ({ db: { insert: () => ({ values }) } }));

const SAFARI =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";

const count = (headers: Record<string, string> = {}, method = "GET") =>
	countPlanDownload(
		new NextRequest("https://x.test/training-plans/10k/calendar.ics", {
			method,
			headers: { "user-agent": SAFARI, ...headers },
		}),
		{ plan: "10k", race: 20_926, pace: 372.8, unit: "mi" },
	);

beforeEach(() => vi.clearAllMocks());

it("stores the plan and nothing about the person", async () => {
	await count({ "sec-fetch-site": "same-origin", "x-real-ip": "203.0.113.9" });
	expect(values).toHaveBeenCalledWith({
		plan: "10k",
		raceDate: "2027-04-18",
		paceSecondsPerKm: 373,
		unit: "mi",
		fromPage: true,
	});
});

it.each([
	[{ "sec-fetch-site": "none" }, false],
	[{ "sec-fetch-site": "cross-site" }, false],
	[{ referer: "https://x.test/training-plans/10k" }, true],
	[{ referer: "https://other.test/" }, false],
	[{ referer: "not a url" }, false],
	[{}, false],
])(
	"tells a tap on the page from a pasted link: %o",
	async (headers, fromPage) => {
		await count(headers as Record<string, string>);
		expect(values).toHaveBeenCalledWith(expect.objectContaining({ fromPage }));
	},
);

it("skips bots and header checks", async () => {
	await count({ "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" });
	await count({}, "HEAD");
	expect(values).not.toHaveBeenCalled();
});

it("does not throw when the database is down", async () => {
	const log = vi.spyOn(console, "error").mockImplementation(() => {});
	save.mockRejectedValueOnce(new Error("no connection"));
	await expect(count()).resolves.toBeUndefined();
	expect(log).toHaveBeenCalledOnce();
	log.mockRestore();
});
