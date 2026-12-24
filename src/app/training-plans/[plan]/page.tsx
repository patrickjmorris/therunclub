import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/common/json-ld";
import { breadcrumbList, pageMetadata } from "@/lib/seo";
import { formatDistance } from "@/lib/training-plans/pace";
import {
	getPlan,
	longestRunKm,
	PLAN_SLUGS,
	planPath,
} from "@/lib/training-plans/plans";
import { cn } from "@/lib/utils";
import { PlanBuilder, PlanPanel } from "../components/plan-builder";
import { PLAN_COPY } from "../plan-copy";

export const dynamicParams = false;

export function generateStaticParams() {
	return PLAN_SLUGS.map((plan) => ({ plan }));
}

interface PlanPageProps {
	params: Promise<{ plan: string }>;
}

export async function generateMetadata({
	params,
}: PlanPageProps): Promise<Metadata> {
	const plan = getPlan((await params).plan);
	if (!plan) return {};
	const { metaTitle, metaDescription } = PLAN_COPY[plan.slug];
	return pageMetadata({
		title: metaTitle,
		description: metaDescription,
		path: planPath(plan.slug),
	});
}

export default async function PlanPage({ params }: PlanPageProps) {
	const plan = getPlan((await params).plan);
	if (!plan) notFound();
	const copy = PLAN_COPY[plan.slug];
	const longest = longestRunKm(plan);

	return (
		<div className="container max-w-5xl space-y-6 py-8 md:space-y-10 print:space-y-4 print:py-0">
			<div className="space-y-4">
				<nav aria-label="Race distance" className="flex gap-2 print:hidden">
					{PLAN_SLUGS.map((slug) => (
						<Link
							key={slug}
							href={planPath(slug)}
							aria-current={slug === plan.slug ? "page" : undefined}
							className={cn(
								"flex h-11 items-center rounded-full border px-4 text-sm",
								slug === plan.slug
									? "border-primary bg-primary text-primary-foreground"
									: "hover:bg-accent",
							)}
						>
							{PLAN_COPY[slug].name}
						</Link>
					))}
				</nav>
				<h1 className="text-4xl font-bold tracking-tight print:text-xl">
					{copy.heading}
				</h1>
				<p className="max-w-2xl text-muted-foreground sm:text-lg print:hidden">
					{copy.intro}
				</p>
				<p className="max-w-2xl print:hidden">{copy.base}</p>
			</div>

			<Suspense fallback={<PlanPanel plan={plan} />}>
				<PlanBuilder plan={plan} />
			</Suspense>

			<section
				aria-labelledby="health"
				className="max-w-2xl space-y-2 print:max-w-none print:text-xs"
			>
				<h2
					id="health"
					className="scroll-mt-20 text-2xl font-semibold print:text-sm"
				>
					Before you start
				</h2>
				<p>
					Talk to a doctor first if you have a heart problem, diabetes, high
					blood pressure, or another long-term condition. Do the same if you are
					pregnant or have not been active for a while. Stop running and get
					medical help for chest pain, dizziness, or unusual shortness of
					breath. If something hurts in a way that changes how you run, rest it.
				</p>
				<p className="print:hidden">
					This is general information, not medical advice. Read more from the{" "}
					<a
						href="https://www.cdc.gov/physical-activity-basics/adding-adults"
						className="underline underline-offset-4"
					>
						CDC on checking with a doctor
					</a>
					, the{" "}
					<a
						href="https://www.heart.org/en/health-topics/cardiac-rehab/getting-physically-active/be-safe-while-being-active"
						className="underline underline-offset-4"
					>
						American Heart Association on warning signs
					</a>{" "}
					and{" "}
					<a
						href="https://www.acog.org/womens-health/faqs/exercise-during-pregnancy"
						className="underline underline-offset-4"
					>
						ACOG on exercise during pregnancy
					</a>
					.
				</p>
			</section>

			<section
				aria-labelledby="how"
				className="max-w-2xl space-y-3 print:hidden"
			>
				<h2 id="how" className="text-2xl font-semibold">
					How the plan is built
				</h2>
				<p>
					The Run Club put this schedule together from published training
					guidance and research. No coach wrote it for you, so change it when
					your body says so.
				</p>
				<ul className="list-disc space-y-3 pl-5">
					<li>
						<strong>The shape.</strong> {copy.shape}
					</li>
					<li>
						<strong>Long runs grow slowly.</strong> No training run is more than
						10% longer than your longest run of the past 30 days. In a{" "}
						<a
							href="https://bjsm.bmj.com/content/59/17/1203"
							className="underline underline-offset-4"
						>
							2025 study of 5,205 runners
						</a>
						, bigger jumps than that were linked to a higher rate of overuse
						injuries. Race day is the one exception: your longest run jumps from{" "}
						{formatDistance(longest, "mi")} to{" "}
						{formatDistance(plan.raceKm, "mi")}, so take it easy early on.
					</li>
					<li>
						<strong>You run less before the race.</strong> A{" "}
						<a
							href="https://pubmed.ncbi.nlm.nih.gov/17762369"
							className="underline underline-offset-4"
						>
							review of 27 studies
						</a>
						, mostly on competitive athletes, found that cutting training volume
						by 41–60% in the two weeks before a race worked best. {copy.taper}
					</li>
					<li>
						<strong>Your paces come from your 5K.</strong> They use the same
						training zones as our{" "}
						<Link href="/calculators" className="underline underline-offset-4">
							pace calculator
						</Link>
						. The finish time uses Riegel&apos;s formula, which{" "}
						<a
							href="https://pubmed.ncbi.nlm.nih.gov/27570626"
							className="underline underline-offset-4"
						>
							held up well for recreational runners
						</a>{" "}
						up to the half marathon.
					</li>
				</ul>
			</section>

			<section
				aria-labelledby="questions"
				className="max-w-2xl space-y-3 print:hidden"
			>
				<h2 id="questions" className="text-2xl font-semibold">
					Common questions
				</h2>
				<h3 className="font-semibold">What if I miss a run?</h3>
				<p>
					If it was a short run, skip it and keep going. If it was the long run,
					do that distance the next week before you go any longer. If you miss
					more than a week, repeat the last week you finished. Pick a later race
					if you do not have enough weeks left.
				</p>
				<h3 className="font-semibold">Can I move the days around?</h3>
				<p>
					Yes. Keep at least one day without running between runs, and keep the
					long run on the day that suits you best.
				</p>
				<h3 className="font-semibold">What should I do on the other days?</h3>
				<p>
					Rest, walk, or do something easy that is not running, like cycling or
					swimming. Two short strength sessions a week are a good use of the
					time.
				</p>
			</section>
			<JsonLd
				data={breadcrumbList([
					{ name: "Home", path: "/" },
					{ name: "Training Plans", path: "/training-plans" },
					{ name: copy.name, path: planPath(plan.slug) },
				])}
			/>
		</div>
	);
}
