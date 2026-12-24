import { formatDate } from "@/lib/training-plans/civil-date";
import {
	easyPace,
	formatTotal,
	sessionTitle,
	steadyPace,
	type Unit,
} from "@/lib/training-plans/pace";
import type { TrainingPlan } from "@/lib/training-plans/plans";
import type { ScheduledWeek, Session } from "@/lib/training-plans/schedule";

const FOCUS_LABEL = {
	cutback: "Easier week",
	taper: "Taper (run less)",
	race: "Race week",
};

interface PlanScheduleProps {
	plan: TrainingPlan;
	weeks: ScheduledWeek[];
	pace: number | null;
	unit: Unit;
}

export function PlanSchedule({ plan, weeks, pace, unit }: PlanScheduleProps) {
	const peakKm = Math.max(...weeks.map((week) => week.totalKm));
	return (
		<ol className="border-b">
			{weeks.map((week) => (
				<li
					key={week.number}
					className="grid gap-x-8 gap-y-3 border-t py-4 md:grid-cols-[12rem_1fr] print:break-inside-avoid print:grid-cols-[8rem_1fr] print:gap-x-4 print:py-1"
				>
					<div>
						<h3 className="font-semibold print:text-xs">
							Week {week.number}
							{week.focus && (
								<span className="font-normal text-muted-foreground">
									{" "}
									· {FOCUS_LABEL[week.focus]}
								</span>
							)}
						</h3>
						<p className="text-sm text-muted-foreground tabular-nums print:text-xs">
							{formatTotal(
								week.sessions
									.filter((session) => session.kind !== "race")
									.map((session) => session.km),
								unit,
							)}
							{week.focus === "race" ? " before the race" : " total"}
						</p>
						<div
							aria-hidden="true"
							className="mt-2 h-1 rounded-full bg-muted print:hidden"
						>
							<div
								className="h-full rounded-full bg-foreground/40"
								style={{ width: `${(week.totalKm / peakKm) * 100}%` }}
							/>
						</div>
					</div>
					<ul className="grid gap-3 sm:grid-cols-3 sm:gap-6 print:grid-cols-3 print:gap-2">
						{week.sessions.map((session, index) => (
							<Run
								// biome-ignore lint/suspicious/noArrayIndexKey: runs never reorder within a week
								key={index}
								session={session}
								label={
									session.kind === "race"
										? "Race day"
										: session.kind === "long"
											? "Long run"
											: `Run ${index + 1}`
								}
								raceName={plan.raceName}
								pace={pace}
								unit={unit}
							/>
						))}
					</ul>
				</li>
			))}
		</ol>
	);
}

interface RunProps {
	session: Session;
	label: string;
	raceName: string;
	pace: number | null;
	unit: Unit;
}

function Run({ session, label, raceName, pace, unit }: RunProps) {
	return (
		<li className="grid grid-cols-[6.5rem_1fr] gap-x-3 text-sm sm:block print:block print:text-xs">
			<p className="text-muted-foreground tabular-nums">
				{session.date === null
					? label
					: formatDate(session.date, {
							weekday: "short",
							month: "short",
							day: "numeric",
						})}
			</p>
			<div>
				<p className="font-medium">{sessionTitle(session, raceName, unit)}</p>
				{pace !== null && session.kind !== "race" && (
					// Phones and paper rely on the paces above the schedule, which
					// keeps the list short and the printout on one page.
					<div className="text-muted-foreground tabular-nums print:hidden">
						<p className="hidden sm:block">
							{easyPace(pace, unit)}
							{session.kind === "steady" && " easy"}
						</p>
						{session.kind === "steady" && (
							<p>{steadyPace(pace, unit)} steady</p>
						)}
					</div>
				)}
			</div>
		</li>
	);
}
