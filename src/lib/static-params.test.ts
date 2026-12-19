import { describe, expect, it } from "vitest";
import {
	isSafeStaticSegment,
	MAX_STATIC_SEGMENT_BYTES,
} from "@/lib/static-params";

describe("isSafeStaticSegment", () => {
	it("keeps normal episode slugs", () => {
		expect(isSafeStaticSegment("episode-42-marathon-training")).toBe(true);
		expect(isSafeStaticSegment("a".repeat(MAX_STATIC_SEGMENT_BYTES))).toBe(
			true,
		);
	});

	it("skips the 246-char slug that broke the Vercel build", () => {
		const slug = "a".repeat(246);
		expect(`${slug}.prerender-config.json`.length).toBeGreaterThan(255);
		expect(isSafeStaticSegment(slug)).toBe(false);
	});

	it("leaves room for Next output suffixes", () => {
		const longest = "a".repeat(MAX_STATIC_SEGMENT_BYTES);
		expect(isSafeStaticSegment(`${longest}a`)).toBe(false);
		expect(`${longest}.prerender-config.json`.length).toBeLessThanOrEqual(255);
	});

	it("counts percent-encoded bytes for non-ASCII slugs", () => {
		// 60 chars, but each "é" encodes to 6 bytes ("%C3%A9")
		const slug = "é".repeat(60);
		expect(slug.length).toBeLessThan(MAX_STATIC_SEGMENT_BYTES);
		expect(isSafeStaticSegment(slug)).toBe(false);
	});
});
