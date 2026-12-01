export type MoodBefore = "Heavy" | "Sharp" | "Noisy" | "Empty";
export type MoodAfter = "Lighter" | "Quieter" | "Stronger" | "Tired";
export type Safety = "safe" | "concerning" | "crisis";
export type Soundscape = "none" | "rain" | "fire" | "drone";
export type ReleaseKind = "fire" | "shred";
export type Theme = "dark" | "light";

export interface Echo {
  fragment: string;
  mood: MoodBefore | null;
  words: number;
  time: string;
}

export interface HistoryItem {
  time: number;
  words: number;
  type?: "release" | "gratitude";
}

export interface Technique {
  id: string;
  name: string;
  title: string;
  minutes: number;
  steps: string[];
}
