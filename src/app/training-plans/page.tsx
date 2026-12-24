import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { formatDistance } from "@/lib/training-plans/pace";
import {
	longestRunKm,
	PLAN_SLUGS,
	planPath,
	TRAINING_PLANS,
} from "@/lib/training-plans/plans";
import { PLAN_COPY } from "./plan-copy";

export const metadata = pageMetadata({
	title: "Running Training Plans With Your Race Date",
	description:
		"Free beginner training plans for the 10K and half marathon. Enter your race date and pace to get a dated schedule you can print or add to your calendar.",
	path: "/training-plans",
});

export default function TrainingPlansPage() {
	return (
		<div className="container max-w-5xl space-y-10 py-8">
			<div className="space-y-4">
				<h1 className="text-4xl font-bold tracking-tight">
					Running training plans
				</h1>
				<p className="max-w-2xl text-lg text-muted-foreground">
					Pick a distance and enter your race date. You get a week-by-week plan
					with a date on every run, ready to print or add to your calendar. It
					is free and there is no sign-up.
				</p>
			</div>
			<ul className="grid gap-4 md:grid-cols-2">
				{PLAN_SLUGS.map((slug) => {
					const plan = TRAINING_PLANS[slug];
					return (
						<li key={slug}>
							<Link
								href={planPath(slug)}
								className="group flex h-full flex-col gap-3 rounded-lg border p-6 transition-colors hover:border-foreground"
							>
								<h2 className="text-2xl font-semibold">
									{PLAN_COPY[slug].name}
								</h2>
								<p>{PLAN_COPY[slug].summary}</p>
								<p className="text-sm text-muted-foreground">
									Longest training run:{" "}
									{formatDistance(longestRunKm(plan), "mi")} (
									{formatDistance(longestRunKm(plan), "km")})
								</p>
								<span className="mt-auto font-medium underline-offset-4 group-hover:underline">
									Enter your race date <span aria-hidden="true">→</span>
								</span>
							</Link>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
