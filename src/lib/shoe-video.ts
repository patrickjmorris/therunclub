const SHOE =
	/\bshoes?\b|#\w*shoes?\b|\b(daily|super|cushioned|stability|tempo) trainers?\b/i;
const SHOE_BRAND =
	/\b(asics|saucony|hoka|brooks|nike|adidas|puma|new balance|mizuno|altra|topo|kiprun|karhu|salomon|cloud\w+|nnormal|inov-?8|diadora|norda|la sportiva|novablast|superblast|vomero|pegasus|vaporfly|alphafly|endorphin|evo sl|clifton|speedgoat|nimbus|kayano)\b/i;
const REVIEW =
	/\b(review|vs|versus|first (look|run|thoughts|impressions?)|preview|unboxing|compar\w+|upgrade|worth)\b|\d/i;
const NOT_SHOE =
	/\b(garmin|coros|suunto|polar|watch|headphones?|treadmill|vests?|packs?|belt|jacket|shorts|socks?|apparel|podcast|interview|presented by|xc|relays?|marathon|\d+ ?km?|championships?|nationals?|records?|wins?|ran|recap|pre-race)\b/i;
const TRAIL = /\btrail/i;

/** Which shoes a video is about, judged from its title, or null if none. */
export function shoeVideoKind(title: string): "road" | "trail" | null {
	const isShoe =
		SHOE.test(title) ||
		(SHOE_BRAND.test(title) && REVIEW.test(title) && !NOT_SHOE.test(title));
	if (!isShoe) return null;
	return TRAIL.test(title) ? "trail" : "road";
}
