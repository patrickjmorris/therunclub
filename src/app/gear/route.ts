import { spotSportsUrl } from "@/lib/spot-sports";

export const dynamic = "force-static";

/** The gear catalog is retired. Old links go to Spot Sports' live listings. */
export function GET() {
	return new Response(null, {
		status: 308,
		headers: { Location: spotSportsUrl("gear_redirect", "other") },
	});
}
