"use client";

import { track } from "@vercel/analytics";
import { CalendarPlus, Printer } from "lucide-react";
import Link from "next/link";
import { parseAsString, useQueryStates } from "nuqs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calendarPath } from "@/lib/training-plans/calendar";
import {
	type CivilDate,
	localToday,
	longDate,
	parseIso,
	toIso,
} from "@/lib/training-plans/civil-date";
import {
	easyPace,
	fiveKTime,
	formatDistance,
	formatPace,
	parsePace,
	parseUnit,
	predictedTime,
	steadyPace,
	type Unit,
} from "@/lib/training-plans/pace";
import type { TrainingPlan } from "@/lib/training-plans/plans";
import {
	buildSchedule,
	firstWeekendRace,
	fitsBefore,
	planStart,
} from "@/lib/training-plans/schedule";
import { cn } from "@/lib/utils";
import { PlanSchedule } from "./plan-schedule";

interface Choices {
	/** What the runner typed; parsed on every render. */
	race: string;
	pace: string;
	unit: Unit;
}

interface PlanPanelProps extends Partial<Choices> {
	plan: TrainingPlan;
	/** Missing in the prerendered page, which has no runner and no clock. */
	today?: CivilDate;
	onChange?: (choices: Partial<Choices>) => void;
}

export function PlanBuilder({ plan }: { plan: TrainingPlan }) {
	const [today] = useState(() => localToday());
	const [query, setQuery] = useQueryStates({
		race: parseAsString.withDefault(""),
		pace: parseAsString.withDefault(""),
		unit: parseAsString.withDefault("mi"),
	});
	return (
		<PlanPanel
			plan={plan}
			race={query.race}
			pace={query.pace}
			unit={parseUnit(query.unit)}
			today={today}
			onChange={setQuery}
		/>
	);
}

export function PlanPanel({
	plan,
	race: raceInput = "",
	pace: paceInput = "",
	unit = "mi",
	today,
	onChange,
}: PlanPanelProps) {
	const [minutes = "", seconds = ""] = paceInput.split(":");
	const pace = parsePace(paceInput, unit);
	const picked = parseIso(raceInput);
	const passed = picked !== null && today !== undefined && picked < today;
	const tooSoon =
		picked !== null &&
		today !== undefined &&
		!passed &&
		!fitsBefore(plan, picked, today);
	const race = passed || tooSoon ? null : picked;
	const weeks = buildSchedule(plan, race);

	const setPace = (min: string, sec: string) =>
		onChange?.({ pace: min || sec ? `${min}:${sec}` : "" });

	const setUnit = (next: Unit) => {
		if (next === unit) return;
		onChange?.({
			unit: next,
			...(pace !== null && { pace: formatPace(pace, next) }),
		});
	};

	return (
		<div className="group space-y-8 print:space-y-4">
			<form
				className="grid gap-6 rounded-lg border p-4 sm:p-6 md:grid-cols-2 print:hidden"
				onSubmit={(event) => event.preventDefault()}
			>
				<div className="space-y-2">
					<Label htmlFor="race-date" className="block leading-6">
						Race date
					</Label>
					<Input
						id="race-date"
						type="date"
						aria-describedby="race-help"
						className="h-11 text-base"
						value={raceInput}
						min={today === undefined ? undefined : toIso(today)}
						onChange={(event) => onChange?.({ race: event.target.value })}
					/>
					{raceInput === "" && (
						<p id="race-help" className="text-sm text-muted-foreground">
							Pick a date to get your calendar file and a plan to print.
						</p>
					)}
				</div>
				{/* biome-ignore lint/a11y/useSemanticElements: a legend does not line up with the label beside it */}
				<div
					role="group"
					data-pace
					aria-labelledby="pace-label"
					className="space-y-2"
				>
					<p id="pace-label" className="text-sm font-medium leading-6">
						Current 5K pace{" "}
						<span className="font-normal text-muted-foreground">
							(optional)
						</span>
					</p>
					<div className="flex items-center gap-2">
						<Input
							aria-label="Minutes"
							aria-describedby="pace-help"
							aria-invalid={paceInput !== "" && pace === null}
							inputMode="numeric"
							maxLength={2}
							placeholder="10"
							className="h-11 w-16 text-center text-base"
							value={minutes}
							onChange={(event) =>
								setPace(event.target.value.replace(/\D/g, ""), seconds)
							}
						/>
						<span aria-hidden="true">:</span>
						<Input
							aria-label="Seconds"
							aria-describedby="pace-help"
							aria-invalid={paceInput !== "" && pace === null}
							inputMode="numeric"
							maxLength={2}
							placeholder="30"
							className="h-11 w-16 text-center text-base"
							value={seconds}
							onChange={(event) =>
								setPace(minutes, event.target.value.replace(/\D/g, ""))
							}
						/>
						<div className="ml-1 flex h-11 rounded-md border">
							{(["mi", "km"] as const).map((option) => (
								<button
									key={option}
									type="button"
									aria-pressed={unit === option}
									aria-label={option === "mi" ? "Miles" : "Kilometers"}
									onClick={() => setUnit(option)}
									className={cn(
										"min-w-11 rounded-md px-2 text-sm",
										unit === option
											? "bg-primary text-primary-foreground"
											: "text-muted-foreground hover:text-foreground",
									)}
								>
									/{option}
								</button>
							))}
						</div>
					</div>
					<p id="pace-help" className="text-sm text-muted-foreground">
						{pace !== null ? (
							<>That is a {fiveKTime(pace)} 5K.</>
						) : paceInput ? (
							<>Enter minutes and seconds per {unit}, like 10:30.</>
						) : (
							<>
								Only know your 5K time?{" "}
								<Link
									href="/calculators"
									className="underline underline-offset-4"
								>
									Calculate your pace
								</Link>
								.
							</>
						)}
					</p>
				</div>
			</form>

			<div aria-live="polite">
				{passed && (
					<p>That date has passed. Pick a race that is still ahead.</p>
				)}
				{tooSoon && picked !== null && (
					<TooSoon
						plan={plan}
						race={picked}
						today={today}
						onPick={(date) => onChange?.({ race: toIso(date) })}
					/>
				)}
				{race !== null && today !== undefined && (
					<Ready plan={plan} race={race} unit={unit} today={today} />
				)}
			</div>
			{race !== null && (
				<>
					<Actions plan={plan} race={race} pace={pace} unit={unit} />
					<p className="text-sm text-muted-foreground print:hidden">
						You get a calendar file (.ics) with every run as an all-day event.
						It opens in Apple Calendar and Outlook. For Google Calendar, use a
						computer and go to Settings, then Import &amp; export.
					</p>
				</>
			)}

			<section aria-labelledby="paces" className="space-y-3">
				<h2 id="paces" className="text-2xl font-semibold print:text-base">
					{pace !== null ? "Your paces" : "How each run should feel"}
				</h2>
				<dl className="grid gap-4 text-sm sm:grid-cols-3 print:grid-cols-3 print:gap-3 print:text-xs">
					<div>
						<dt className="text-muted-foreground">Easy and long runs</dt>
						{pace !== null && (
							<dd className="text-lg font-medium tabular-nums print:text-sm">
								{easyPace(pace, unit)}
							</dd>
						)}
						<dd>You can talk in full sentences. Walk breaks are fine.</dd>
					</div>
					<div>
						<dt className="text-muted-foreground">Steady</dt>
						{pace !== null && (
							<dd className="text-lg font-medium tabular-nums print:text-sm">
								{steadyPace(pace, unit)}
							</dd>
						)}
						<dd>
							You can talk, but only in short sentences. Run the steady part in
							the middle, with easy running before and after.
						</dd>
					</div>
					<div>
						<dt className="text-muted-foreground">Race day</dt>
						{pace !== null && (
							<dd className="text-lg font-medium tabular-nums print:text-sm">
								About {predictedTime(pace, plan.raceKm)}
							</dd>
						)}
						<dd>
							{pace !== null && "An estimate from your 5K pace. "}Start slower
							than you think you need to.
						</dd>
					</div>
				</dl>
			</section>

			<section aria-labelledby="schedule" className="space-y-3">
				<h2 id="schedule" className="text-2xl font-semibold print:text-base">
					{plan.weeks.length}-week schedule
				</h2>
				{tooSoon && (
					<p>This is a preview. Pick a later race date to get dated runs.</p>
				)}
				<PlanSchedule plan={plan} weeks={weeks} pace={pace} unit={unit} />
			</section>
		</div>
	);
}

function TooSoon({
	plan,
	race,
	today,
	onPick,
}: {
	plan: TrainingPlan;
	race: CivilDate;
	today: CivilDate;
	onPick: (date: CivilDate) => void;
}) {
	const days = race - today;
	const away =
		days === 0
			? "today"
			: days < 14
				? `${days} day${days === 1 ? "" : "s"} away`
				: `${Math.floor(days / 7)} weeks away`;
	const next = firstWeekendRace(plan, today);
	return (
		<div className="space-y-3 rounded-lg border border-foreground p-4 sm:p-6">
			<h2 className="text-xl font-semibold">
				That race is too soon for this plan
			</h2>
			<p>
				Your race is {away}. This plan needs {plan.weeks.length} full weeks.
				Squeezing it into less time means adding distance faster than the plan
				allows. The first weekend race date with enough time is {longDate(next)}
				.
			</p>
			<Button size="lg" onClick={() => onPick(next)}>
				Use {longDate(next)}
			</Button>
		</div>
	);
}

function Ready({
	plan,
	race,
	unit,
	today,
}: {
	plan: TrainingPlan;
	race: CivilDate;
	unit: Unit;
	today: CivilDate;
}) {
	const start = planStart(plan, race);
	return (
		<div className="space-y-4">
			<div>
				<p className="text-xl font-semibold print:text-base">
					Race day is {longDate(race)}
				</p>
				<p className="text-muted-foreground">
					{start === today ? "Week 1 starts today" : "Your first run is on"}
					{start === today ? "" : ` ${longDate(start)}`}.
					{start - today > 7 && (
						<span className="print:hidden">
							{" "}
							Until then, keep running two or three times a week so{" "}
							{formatDistance(plan.baseKm, unit)} stays comfortable.
						</span>
					)}
				</p>
			</div>
		</div>
	);
}

// On phones the bar sticks to the bottom of the screen until the runner
// scrolls to where it sits in the page. It has to be a direct child of the
// panel, because a sticky element cannot leave its parent. It lets go while a
// pace field has focus, because it would cover that field.
function Actions({
	plan,
	race,
	pace,
	unit,
}: {
	plan: TrainingPlan;
	race: CivilDate;
	pace: number | null;
	unit: Unit;
}) {
	return (
		<div className="sticky bottom-0 z-10 group-has-[[data-pace]:focus-within]:static -mx-4 space-y-2 border-t bg-background px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:p-0 print:hidden">
			<div className="flex gap-3">
				<Button asChild size="lg" className="flex-1 px-4 sm:flex-none sm:px-8">
					<a
						href={calendarPath(plan, race, pace, unit)}
						rel="nofollow"
						onClick={() =>
							track("plan_calendar_downloaded", { plan: plan.slug, unit })
						}
					>
						<CalendarPlus aria-hidden="true" className="h-4 w-4" />
						Add to calendar
					</a>
				</Button>
				<Button
					size="lg"
					variant="outline"
					className="px-4 sm:px-8"
					onClick={() => window.print()}
				>
					<Printer aria-hidden="true" className="h-4 w-4" />
					Print
				</Button>
			</div>
			<p className="text-sm">
				Any health concerns?{" "}
				<a href="#health" className="underline underline-offset-4">
					Read this first
				</a>
				.
			</p>
		</div>
	);
}
