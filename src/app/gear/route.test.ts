import { expect, it } from "vitest";
import { GET } from "./route";

it("sends the retired gear page to Spot Sports' running gear, tagged", () => {
	const response = GET();
	const location = new URL(response.headers.get("Location") ?? "");

	expect(response.status).toBe(308);
	expect(location.origin + location.pathname).toBe(
		"https://www.spotsports.com/sports/running/gear",
	);
	expect(Object.fromEntries(location.searchParams)).toEqual({
		utm_source: "therunclub",
		utm_medium: "referral",
		utm_campaign: "gear_redirect",
		utm_content: "other",
	});
});
