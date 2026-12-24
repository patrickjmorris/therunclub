import type { PlanSlug } from "@/lib/training-plans/plans";

interface PlanCopy {
	name: string;
	heading: string;
	metaTitle: string;
	metaDescription: string;
	intro: string;
	base: string;
	shape: string;
	taper: string;
	summary: string;
}

export const PLAN_COPY: Record<PlanSlug, PlanCopy> = {
	"10k": {
		name: "10K",
		heading: "10K training plan for beginners",
		metaTitle: "10K Training Plan for Beginners (10 Weeks)",
		metaDescription:
			"A free 10-week 10K training plan for beginners. Enter your race date and 5K pace to get a dated schedule you can print or add to your calendar.",
		intro:
			"Three runs a week for 10 weeks. Enter your race date and we put a date on every run, counting back from race day to week 1.",
		base: "Start here if you can finish 5K (3.1 miles), with walk breaks if you need them.",
		shape:
			"Three runs a week with a weekly long run is a common pattern for first 10K plans, such as Hal Higdon's 8-week Novice program. We use 10 weeks so the long run can grow in smaller steps.",
		taper:
			"This plan cuts back in the last week only, because the weekly distance is already low.",
		summary:
			"10 weeks, three runs a week. For runners who can finish 5K, with or without walk breaks.",
	},
	"half-marathon": {
		name: "Half marathon",
		heading: "Half marathon training plan for beginners",
		metaTitle: "Half Marathon Training Plan for Beginners (12 Weeks)",
		metaDescription:
			"A free 12-week half marathon training plan for beginners. Enter your race date and 5K pace to get a dated schedule you can print or add to your calendar.",
		intro:
			"Three runs a week for 12 weeks. Enter your race date and we put a date on every run, counting back from race day to week 1.",
		base: "Start here if you can already finish 10K (6.2 miles). If not, do the 10K plan first.",
		shape:
			"Twelve weeks with a weekly long run is a common pattern for first half marathon plans, such as Hal Higdon's Novice 1 program. We start from a longer first run, so you need to be able to finish 10K before week 1.",
		taper: "This plan cuts back over its last two weeks.",
		summary:
			"12 weeks, three runs a week. For runners who can already finish 10K.",
	},
};
