import { after, type NextRequest } from "next/server";
import { buildCalendar } from "@/lib/training-plans/calendar";
import { earliestToday, parseIso } from "@/lib/training-plans/civil-date";
import { countPlanDownload } from "@/lib/training-plans/downloads";
import { parsePace, parseUnit } from "@/lib/training-plans/pace";
import { getPlan } from "@/lib/training-plans/plans";
import { fitsBefore } from "@/lib/training-plans/schedule";

// A real URL instead of a blob, because iOS Safari only offers "Add All" for
// text/calendar responses.
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ plan: string }> },
) {
	const plan = getPlan((await params).plan);
	if (!plan) return new Response("Unknown plan", { status: 404 });

	const query = request.nextUrl.searchParams;
	const race = parseIso(query.get("race") ?? "");
	if (race === null) {
		return new Response("race must be a date like 2027-04-18", {
			status: 400,
		});
	}
	if (!fitsBefore(plan, race, earliestToday())) {
		return new Response(
			`That race is too soon. This plan needs ${plan.weeks.length} full weeks.`,
			{ status: 400 },
		);
	}
	const unit = parseUnit(query.get("unit"));
	const paceParam = query.get("pace");
	const pace = paceParam ? parsePace(paceParam, unit) : null;
	if (paceParam && pace === null) {
		return new Response("pace must be minutes and seconds like 10:30", {
			status: 400,
		});
	}

	const calendar = buildCalendar({ plan, race, pace, unit });
	after(() =>
		countPlanDownload(request, { plan: plan.slug, race, pace, unit }),
	);

	return new Response(calendar, {
		headers: {
			"Content-Type": "text/calendar; charset=utf-8",
			"Content-Disposition": `inline; filename="${plan.slug}-training-plan.ics"`,
			"X-Robots-Tag": "noindex",
		},
	});
}
