// Zone ranges as multiples of a recent race pace.
// Multipliers > 1 mean SLOWER pace, < 1 mean FASTER pace.
export const TRAINING_ZONES = {
	easy: {
		name: "Easy/Recovery",
		slowest: 1.4, // 40% slower
		fastest: 1.2, // 20% slower
		description: "Easy runs, recovery, warm-up/cool-down",
	},
	endurance: {
		name: "Endurance/Aerobic",
		slowest: 1.2, // 20% slower
		fastest: 1.05, // 5% slower
		description: "Long runs, steady pace, builds aerobic base",
	},
	marathon: {
		name: "Marathon Pace",
		slowest: 1.05, // 5% slower
		fastest: 1.0, // Equal to race pace
		description: "Approximates Marathon Pace (relative to input)",
	},
	threshold: {
		name: "Threshold",
		slowest: 1.0, // Equal to race pace
		fastest: 0.95, // 5% faster
		description: "Tempo runs, cruise intervals (~HM to 10k pace)",
	},
	interval: {
		name: "VO2 Max/Interval",
		slowest: 0.95, // 5% faster
		fastest: 0.9, // 10% faster
		description: "Intervals (~5k to 3k pace)",
	},
} as const;

export type TrainingZone = keyof typeof TRAINING_ZONES;

export function zonePaceRange(zone: TrainingZone, racePaceSeconds: number) {
	const { slowest, fastest } = TRAINING_ZONES[zone];
	return {
		fastest: racePaceSeconds * fastest,
		slowest: racePaceSeconds * slowest,
	};
}
