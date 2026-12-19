import { describe, expect, it, vi } from "vitest";

const cacheCalls = vi.hoisted(
	() =>
		[] as Array<{
			fn: unknown;
			keyParts: string[];
			options: { tags?: string[]; revalidate?: number };
		}>,
);

vi.mock("next/cache", () => ({
	unstable_cache: (
		fn: unknown,
		keyParts: string[],
		options: { tags?: string[]; revalidate?: number },
	) => {
		cacheCalls.push({ fn, keyParts, options });
		return fn;
	},
}));

vi.mock("@/db/client", async () => {
	const { drizzle } = await import("drizzle-orm/postgres-js");
	const schema = await import("@/db/schema");
	return { db: drizzle.mock({ schema }) };
});

vi.mock("./taddy-service", () => ({ fetchTopRunningPodcasts: vi.fn() }));

const { selectMoreEpisodesRail, selectEpisode } = await import(
	"./podcast-service"
);

it("keeps the hourly episode cache for list actions on the same query", () => {
	const actionCache = cacheCalls.find((call) =>
		call.keyParts.includes("episode"),
	);
	expect(selectEpisode).toBeTypeOf("function");
	expect(actionCache?.fn).toBe(selectEpisode);
	expect(actionCache?.options).toEqual({
		tags: ["episodes"],
		revalidate: 3600,
	});
});

describe("more episodes rail query", () => {
	it("selects only the columns the rail renders", () => {
		const { sql } = selectMoreEpisodesRail("some-show", 4).toSQL();
		const columns = sql
			.slice(sql.indexOf("select") + 6, sql.indexOf(" from "))
			.split(",")
			.map((column) => column.trim());

		expect(columns).toEqual([
			'"episodes"."id"',
			'"episodes"."title"',
			'"episodes"."pub_date"',
			'"episodes"."episode_image"',
			'"podcasts"."podcast_image"',
			'"episodes"."duration"',
			'"episodes"."episode_slug"',
			'"podcasts"."podcast_slug"',
		]);
		expect(sql).not.toMatch(/"content"/);
	});

	it("keeps the podcast filter, newest-first order and limit", () => {
		const { sql, params } = selectMoreEpisodesRail("some-show", 4).toSQL();

		expect(sql).toMatch(
			/inner join "podcasts" on "episodes"."podcast_id" = "podcasts"."id"/,
		);
		expect(sql).toMatch(/where "podcasts"."podcast_slug" = \$1/);
		expect(sql).toMatch(/order by "episodes"."pub_date" desc limit \$2$/);
		expect(params).toEqual(["some-show", 4]);
	});

	it("leaves the list cache in place without caching the rail twice", () => {
		const railCache = cacheCalls.find((call) =>
			call.keyParts.includes("more-episodes-rail-by-slug"),
		);
		expect(railCache).toBeUndefined();
		const listCache = cacheCalls.find((call) =>
			call.keyParts.includes("last-ten-episodes-by-slug"),
		);
		expect(listCache?.options).toEqual({
			tags: ["episodes"],
			revalidate: 3600,
		});
	});
});
