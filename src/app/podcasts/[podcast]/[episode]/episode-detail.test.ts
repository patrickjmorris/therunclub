import { beforeEach, describe, expect, it, vi } from "vitest";
import { extractUrlsFromHtml } from "@/lib/extract-urls";
import { formatDuration } from "@/lib/formatDuration";
import { sanitizeHtml } from "@/lib/sanitize";
import { metaDescription } from "@/lib/seo";

const services = vi.hoisted(() => ({
	getEpisode: vi.fn(),
	getMoreEpisodesRailByPodcastSlug: vi.fn(),
	getLastTenEpisodesByPodcastSlug: vi.fn(),
}));

vi.mock("@/lib/services/podcast-service", () => services);

const { buildEpisodeDetail, loadEpisodeDetail } = await import(
	"./episode-detail"
);

// Realistic large show notes: many paragraphs, sponsor links, entities,
// markup the sanitizer strips.
const showNotes = [
	'<p>Today we sit down with an Olympic marathoner &amp; coach to talk about <strong>base building</strong>.</p><script>alert("x")</script>',
	...Array.from(
		{ length: 60 },
		(_, i) =>
			`<p>Segment ${i}: training blocks, threshold sessions and fueling notes. Learn more at <a href="https://sponsor${i % 12}.example.com/run?ref=podcast" onclick="steal()">sponsor ${i}</a> or https://plain${i % 7}.example.org/path.</p>`,
	),
	'<ul><li>Chapters</li><li>00:00 Intro</li></ul><img src="https://cdn.example.com/a.jpg" onerror="x()">',
].join("\n");

const episode = {
	id: "ep-2",
	title: "Base Building With A Pro",
	pubDate: new Date("2026-11-02T10:00:00Z"),
	content: showNotes,
	podcastId: "pod-1",
	podcastTitle: "The Long Run Show",
	podcastAuthor: "Host Name",
	podcastImage: "https://cdn.example.com/show.jpg",
	itunesImage: "https://cdn.example.com/itunes.jpg",
	enclosureUrl: "https://audio.example.com/ep-2.mp3",
	duration: "3725",
	explicit: "no" as const,
	image: null,
	episodeImage: null,
	episodeSlug: "base-building",
	podcastSlug: "long-run-show",
	link: "https://longrunshow.example.com",
};

const railRow = (n: number) => ({
	id: `ep-${n}`,
	title: `Episode ${n}`,
	pubDate: new Date(`2026-11-0${n}T10:00:00Z`),
	episodeImage: n === 3 ? "https://cdn.example.com/ep-3.jpg" : null,
	podcastImage: "https://cdn.example.com/show.jpg",
	duration: "1800",
	episodeSlug: n === 2 ? "base-building" : `episode-${n}`,
	podcastSlug: "long-run-show",
});

const rail = [4, 3, 2, 1].map(railRow);

describe("buildEpisodeDetail", () => {
	it("keeps sanitized notes, links, date, image and duration", () => {
		const detail = buildEpisodeDetail(episode, rail, "base-building");
		const sanitized = sanitizeHtml(showNotes);

		expect(detail.sanitizedContent).toBe(sanitized);
		expect(detail.sanitizedContent).not.toMatch(/<script|onclick|onerror/);
		expect(detail.urls).toEqual(extractUrlsFromHtml(sanitized));
		expect(detail.urls.length).toBeGreaterThan(12);
		expect(detail.date).toBe("2026-11-02T10:00:00.000Z");
		expect(detail.imageUrl).toBe("https://cdn.example.com/show.jpg");
		expect(detail.duration).toBe(formatDuration("3725"));
	});

	it("precomputes the same description metadata and schema used", () => {
		const fallback = `Listen to ${episode.title} on The Run Club`;
		const cases = [showNotes, "", null, "<p> </p>", "<p>Short &amp; sweet</p>"];
		for (const content of cases) {
			const detail = buildEpisodeDetail({ ...episode, content }, [], "x");
			expect(detail.description).toBe(metaDescription(content, fallback));
		}
		expect(
			buildEpisodeDetail({ ...episode, content: null }, [], "x").description,
		).toBe(fallback);
	});

	it("drops raw notes from the cached episode, keeping every other field", () => {
		const detail = buildEpisodeDetail(episode, rail, "base-building");

		expect(detail.episode).toEqual({ ...episode, content: null });
		expect(JSON.stringify(detail)).not.toContain('onclick=\\"steal()\\"');
	});

	it("excludes the current episode and keeps three, newest first", () => {
		const detail = buildEpisodeDetail(episode, rail, "base-building");
		expect(detail.moreEpisodes.map((e) => e.id)).toEqual([
			"ep-4",
			"ep-3",
			"ep-1",
		]);
		expect(detail.moreEpisodes[0]).toEqual(railRow(4));
	});

	it("keeps three when the current episode is not in the rail", () => {
		const detail = buildEpisodeDetail(episode, rail, "elsewhere");
		expect(detail.moreEpisodes.map((e) => e.id)).toEqual([
			"ep-4",
			"ep-3",
			"ep-2",
		]);
	});

	it("falls back to the podcast image and a now date", () => {
		const detail = buildEpisodeDetail(
			{ ...episode, podcastImage: null, pubDate: null },
			[],
			"x",
		);
		expect(detail.imageUrl).toBe("");
		expect(Number.isNaN(Date.parse(detail.date))).toBe(false);
		expect(
			buildEpisodeDetail({ ...episode, image: "https://e/i.jpg" }, [], "x")
				.imageUrl,
		).toBe("https://e/i.jpg");
	});
});

describe("loadEpisodeDetail", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("fetches the slim rail (4 rows) instead of full episode rows", async () => {
		services.getEpisode.mockResolvedValue(episode);
		services.getMoreEpisodesRailByPodcastSlug.mockResolvedValue(rail);

		const detail = await loadEpisodeDetail("long-run-show", "base-building");

		expect(services.getEpisode).toHaveBeenCalledWith(
			"long-run-show",
			"base-building",
		);
		expect(services.getMoreEpisodesRailByPodcastSlug).toHaveBeenCalledTimes(1);
		expect(services.getMoreEpisodesRailByPodcastSlug).toHaveBeenCalledWith(
			"long-run-show",
			4,
		);
		expect(services.getLastTenEpisodesByPodcastSlug).not.toHaveBeenCalled();
		expect(detail?.moreEpisodes).toHaveLength(3);
	});

	it("returns null without querying the rail when the episode is missing", async () => {
		services.getEpisode.mockResolvedValue(null);

		expect(await loadEpisodeDetail("long-run-show", "nope")).toBeNull();
		expect(services.getMoreEpisodesRailByPodcastSlug).not.toHaveBeenCalled();
	});
});
