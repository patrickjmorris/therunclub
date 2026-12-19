import { resolveRobots } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { describe, expect, it } from "vitest";
import { absoluteUrl } from "@/config/site";
import robots from "./robots";

const wildcardDisallows = [
	"/api/",
	"/error",
	"/coming-soon",
	"/*?search=",
	"/*?sort=",
	"/*?filter=",
	"/*?utm_",
	"/*?ref=",
	"/*?source=",
	"/*?fbclid=",
];

function groups(txt: string) {
	// A group is one or more User-Agent lines followed by its rules.
	const blocks: string[][] = [];
	let prev = "";
	for (const line of txt.split("\n")) {
		if (!line.trim()) continue;
		const isAgent = line.startsWith("User-Agent:");
		if (isAgent && !prev.startsWith("User-Agent:")) blocks.push([]);
		blocks.at(-1)?.push(line);
		prev = line;
	}
	return blocks
		.filter((lines) => lines[0]?.startsWith("User-Agent:"))
		.map((lines) => {
			const values = (key: string) =>
				lines
					.filter((line) => line.startsWith(`${key}: `))
					.map((line) => line.slice(key.length + 2));
			return {
				agents: values("User-Agent"),
				allow: values("Allow"),
				disallow: values("Disallow"),
			};
		});
}

describe("robots.txt", () => {
	const txt = resolveRobots(robots());
	const parsed = groups(txt);

	it("blocks SemrushBot and SERankingBacklinksBot from the whole site", () => {
		for (const bot of ["SemrushBot", "SERankingBacklinksBot"]) {
			const group = parsed.find((g) => g.agents.includes(bot));
			expect(group, bot).toBeDefined();
			expect(group?.disallow).toEqual(["/"]);
			expect(group?.allow).toEqual([]);
		}
	});

	it("keeps the wildcard group unchanged for all other crawlers", () => {
		const wildcard = parsed.filter((g) => g.agents.includes("*"));
		expect(wildcard).toHaveLength(1);
		expect(wildcard[0]).toEqual({
			agents: ["*"],
			allow: ["/"],
			disallow: wildcardDisallows,
		});
	});

	it("blocks no other named crawler", () => {
		const named = parsed
			.flatMap((g) => g.agents)
			.filter((a) => a !== "*")
			.sort();
		expect(named).toEqual(["SERankingBacklinksBot", "SemrushBot"]);
	});

	it("keeps the sitemap", () => {
		expect(txt).toContain(`Sitemap: ${absoluteUrl("/sitemap.xml")}\n`);
	});
});
