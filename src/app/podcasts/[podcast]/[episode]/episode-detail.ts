import { extractUrlsFromHtml } from "@/lib/extract-urls";
import { formatDuration } from "@/lib/formatDuration";
import { sanitizeHtml } from "@/lib/sanitize";
import { metaDescription } from "@/lib/seo";
import {
	getEpisode,
	getMoreEpisodesRailByPodcastSlug,
} from "@/lib/services/podcast-service";

type Episode = NonNullable<Awaited<ReturnType<typeof getEpisode>>>;
type RailEpisode = Awaited<
	ReturnType<typeof getMoreEpisodesRailByPodcastSlug>
>[number];

// Safely handle dates with configurable fallback
export const safeHandleDate = (
	dateInput: string | Date | null | undefined,
	options: { returnEmpty?: boolean } = {},
): string => {
	if (!dateInput) return options.returnEmpty ? "" : new Date().toISOString();
	try {
		const date = new Date(dateInput);
		if (Number.isNaN(date.getTime())) {
			return options.returnEmpty ? "" : new Date().toISOString();
		}
		return date.toISOString();
	} catch {
		return options.returnEmpty ? "" : new Date().toISOString();
	}
};

// The raw notes are only needed here, so the result carries the sanitized
// HTML and the description, not the raw copy. The player never reads content.
export function buildEpisodeDetail(
	episode: Episode,
	railEpisodes: RailEpisode[],
	episodeSlug: string,
) {
	const sanitizedContent = sanitizeHtml(episode.content ?? "");
	return {
		episode: { ...episode, content: null },
		moreEpisodes: railEpisodes
			.filter((e) => e.episodeSlug !== episodeSlug)
			.slice(0, 3),
		date: safeHandleDate(episode.pubDate),
		imageUrl: episode.image || episode.podcastImage || "",
		duration: episode.duration ? formatDuration(episode.duration) : null,
		sanitizedContent,
		urls: extractUrlsFromHtml(sanitizedContent),
		description: metaDescription(
			episode.content,
			`Listen to ${episode.title} on The Run Club`,
		),
	};
}

export async function loadEpisodeDetail(
	podcastSlug: string,
	episodeSlug: string,
) {
	const episode = await getEpisode(podcastSlug, episodeSlug);
	if (!episode) return null;

	// Fetch 4 so 3 remain after excluding the current episode.
	const railEpisodes = await getMoreEpisodesRailByPodcastSlug(podcastSlug, 4);
	return buildEpisodeDetail(episode, railEpisodes, episodeSlug);
}
