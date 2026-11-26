// Timeline & Frame Sync Contract (_template/src/timeline.ts)
export interface BeatTiming {
  id: number;
  beat: string;
  start: number; // seconds
  end: number;   // seconds
  a: number;     // start frame @ 30fps
  b: number;     // end frame @ 30fps
  emotion: string;
  light: "day" | "night" | "golden";
  speaker: string;
  text: string;
}

// Default 8-beat fallback timing if data/lines.json is not yet generated
export const DEFAULT_BEATS: BeatTiming[] = [
  { id: 1, beat: "hook",       start: 0.00,  end: 4.50,  a: 0,    b: 135,  emotion: "urgent_hook",     light: "day",    speaker: "narrator", text: "He built four giant stone pillars..." },
  { id: 2, beat: "setting",    start: 4.50,  end: 9.00,  a: 135,  b: 270,  emotion: "rising_tension",  light: "day",    speaker: "narrator", text: "It was 1689 in Windsor..." },
  { id: 3, beat: "escalation", start: 9.00,  end: 14.50, a: 270,  b: 435,  emotion: "character_shout", light: "day",    speaker: "narrator", text: "The mayor turned bright purple..." },
  { id: 4, beat: "crisis",     start: 14.50, end: 20.00, a: 435,  b: 600,  emotion: "ultimatum_sly",   light: "day",    speaker: "narrator", text: "Wren knew his math was flawless..." },
  { id: 5, beat: "pivot",      start: 20.00, end: 26.50, a: 600,  b: 795,  emotion: "intimate_reveal", light: "night",  speaker: "narrator", text: "You see, stone arches and beams..." },
  { id: 6, beat: "analogy",    start: 26.50, end: 32.00, a: 795,  b: 960,  emotion: "neutral",         light: "night",  speaker: "narrator", text: "Just like stones wedge together..." },
  { id: 7, beat: "triumph",    start: 32.00, end: 36.50, a: 960,  b: 1095, emotion: "mock_triumph",    light: "golden", speaker: "narrator", text: "So Wren built the four pillars..." },
  { id: 8, beat: "loop",       start: 36.50, end: 39.50, a: 1095, b: 1185, emotion: "loop_connector", light: "golden", speaker: "narrator", text: "For two hundred years nobody noticed..." },
];

export const TOTAL_FRAMES = 1185;
export const DURATION_SEC = 39.5;
