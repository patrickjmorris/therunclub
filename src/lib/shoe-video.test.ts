import { describe, expect, it } from "vitest";
import { shoeVideoKind } from "@/lib/shoe-video";

describe("shoeVideoKind", () => {
	it.each([
		"The ASICS Nimbus 29 vs Nike Vomero Plus | Which one should you choose?",
		"Saucony Triumph 24 Full Review",
		"Hoka Stinson 8",
		"4 Great Running Shoes $150 and Under",
	])("finds road shoes in %s", (title) => {
		expect(shoeVideoKind(title)).toBe("road");
	});

	it("finds trail shoes", () => {
		expect(shoeVideoKind("NNormal Tomir 3 First Look | 2027 Trail Shoe")).toBe(
			"trail",
		);
	});

	it.each([
		"Garmin Forerunner 970 vs COROS Pace 4 Review",
		"My Hardest Marathon Workout Yet... With My Debut on the Line",
		"Chasing XC History in New Jersey 2026 | Track-ish presented by Brooks",
		"Dominic Harper ran 20.94 to win the adidas Track Nationals 200m",
	])("ignores %s", (title) => {
		expect(shoeVideoKind(title)).toBeNull();
	});
});
