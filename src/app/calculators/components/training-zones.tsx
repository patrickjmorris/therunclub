import { useMemo } from "react";
import {
	TRAINING_ZONES,
	type TrainingZone,
	zonePaceRange,
} from "@/lib/training-zones";
import { timeStringToSeconds } from "@/lib/utils/time";

interface TrainingZonesProps {
	recentRaceTime: string;
	raceDistance: number;
	useMetric: boolean;
}

// Format seconds per unit distance (mile/km) into mm:ss pace
function formatPaceTime(seconds: number): string {
	if (Number.isNaN(seconds) || seconds <= 0) return "00:00";
	const m = Math.floor(seconds / 60);
	const s = Math.round(seconds % 60); // Round seconds for display
	// Handle rounding up to 60 seconds
	const adjustedSeconds = s === 60 ? 0 : s;
	const adjustedMinutes = s === 60 ? m + 1 : m;
	return `${String(adjustedMinutes).padStart(2, "0")}:${String(
		adjustedSeconds,
	).padStart(2, "0")}`;
}

export function TrainingZones({
	recentRaceTime,
	raceDistance,
	useMetric,
}: TrainingZonesProps) {
	const zones = useMemo(() => {
		const totalSeconds = timeStringToSeconds(recentRaceTime);
		const distanceInUnits = useMetric
			? raceDistance / 1000
			: raceDistance / 1609.34;

		if (
			Number.isNaN(totalSeconds) ||
			totalSeconds <= 0 ||
			Number.isNaN(distanceInUnits) ||
			distanceInUnits <= 0
		) {
			return []; // Return empty if input is invalid
		}

		const basePacePerUnit = totalSeconds / distanceInUnits;

		return (Object.keys(TRAINING_ZONES) as TrainingZone[]).map((zone) => {
			const { name, description } = TRAINING_ZONES[zone];
			const { fastest, slowest } = zonePaceRange(zone, basePacePerUnit);
			return {
				name,
				// Store min/max pace (fastest/slowest)
				minPaceFormatted: formatPaceTime(fastest), // Fastest pace
				maxPaceFormatted: formatPaceTime(slowest), // Slowest pace
				description,
			};
		});
	}, [recentRaceTime, raceDistance, useMetric]);

	if (zones.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				Enter a valid race time and distance to see training zones.
			</p>
		);
	}

	return (
		<div className="grid gap-3">
			{zones.map((zone) => (
				<div
					key={zone.name}
					className="flex items-center justify-between p-3 border rounded-lg"
				>
					<div>
						<div className="font-medium">{zone.name}</div>
						<div className="text-sm text-muted-foreground">
							{/* Display pace range as Fastest - Slowest */}
							{zone.minPaceFormatted} - {zone.maxPaceFormatted} per{" "}
							{useMetric ? "km" : "mile"}
						</div>
						<div className="text-xs text-muted-foreground mt-1">
							{zone.description}
						</div>
					</div>
				</div>
			))}
		</div>
	);
}
