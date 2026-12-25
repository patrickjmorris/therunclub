import { sql } from "drizzle-orm";
import { type NextRequest, userAgent } from "next/server";
import { db } from "@/db/client";
import { planDownloads } from "@/db/schema";
import { type CivilDate, toIso } from "./civil-date";
import type { Unit } from "./pace";

interface PlanDownload {
	plan: string;
	race: CivilDate;
	pace: number | null;
	unit: Unit;
}

/** True when the runner tapped the button on our page, not a pasted link. */
function isFromPage(request: NextRequest) {
	const site = request.headers.get("sec-fetch-site");
	if (site) return site === "same-origin";
	const referer = request.headers.get("referer") ?? "";
	return (
		URL.canParse(referer) && new URL(referer).host === request.nextUrl.host
	);
}

/**
 * Counts a calendar file. Nothing about the person is stored. Some phones
 * request the file twice, so a repeat of the same plan on the same day adds to
 * `requests` instead of adding a row.
 */
export async function countPlanDownload(
	request: NextRequest,
	{ plan, race, pace, unit }: PlanDownload,
) {
	if (request.method !== "GET" || userAgent(request).isBot) return;
	try {
		await db
			.insert(planDownloads)
			.values({
				plan,
				raceDate: toIso(race),
				paceSecondsPerKm: pace === null ? null : Math.round(pace),
				unit,
				fromPage: isFromPage(request),
			})
			.onConflictDoUpdate({
				target: [
					planDownloads.day,
					planDownloads.plan,
					planDownloads.raceDate,
					planDownloads.paceSecondsPerKm,
					planDownloads.unit,
					planDownloads.fromPage,
				],
				set: { requests: sql`${planDownloads.requests} + 1` },
			});
	} catch (error) {
		console.error("[training-plans] Could not count a download:", error);
	}
}
