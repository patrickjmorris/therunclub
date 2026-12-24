import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GearCard } from "@/components/gear/gear-card";
import type { Gear } from "@/db/schema";

const item: Gear = {
	id: "1",
	slug: "shoe",
	name: "Shoe",
	brand: "Brand",
	description: null,
	price: "139.95",
	rating: "4.5",
	reviewCount: 12,
	image: "https://example.com/shoe.jpg",
	link: "https://example.com/shoe",
	category: "shoes",
	sexAge: null,
	merchant: "runningwarehouse",
	optimizedImageUrl: null,
	updatedAt: null,
};

const render = (updatedAt: Date | null) =>
	renderToStaticMarkup(<GearCard item={{ ...item, updatedAt }} />);

describe("GearCard price", () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: new Date("2026-01-08T00:00:00Z") });
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("shows a price updated within 7 days", () => {
		expect(render(new Date("2026-01-01T00:00:00Z"))).toContain("139.95");
	});

	it("hides an older or undated price but keeps the rating", () => {
		for (const updatedAt of [new Date("2025-12-31T23:59:59Z"), null]) {
			const html = render(updatedAt);
			expect(html).not.toContain("$");
			expect(html).not.toContain("139.95");
			expect(html).toContain("4.5");
		}
	});
});
