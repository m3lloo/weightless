import type { MoodAfter, MoodBefore, Soundscape, Technique } from "./types";

export const PROMPTS = [
  "What is one thing you are holding onto that isn’t yours to carry?",
  "If your tension had a shape and color, what would it look like?",
  "Write a letter to a version of you that didn’t know better yet.",
  "Describe the noisy thoughts in your head right now.",
  "What would you say to your future self when things are lighter?",
  "Name three things you feel guilty about that are not your fault.",
  "What is a secret you are tired of keeping from yourself?",
  "What is the heaviest thing in your heart today?",
  "Describe the version of you that exists when no one is watching.",
  "Write down the words you’ve been waiting for someone else to say to you.",
  "If your fear was a person, what would you say to make them leave?",
  "What is one thing you are proud of yourself for, but haven’t told anyone?",
  "What is a 'no' you should have said but didn’t? Say it now.",
  "What part of your past are you still trying to apologize for?",
  "If you could forgive one person today, who would it be?",
  "Describe the feeling of weightless. What does it look like?",
  "Who is someone you miss, and what would you say to them right now?",
  "What is a habit that keeps you feeling heavy?",
  "Write about a time you felt truly understood.",
  "What would you say to your body today, if it could hear you?",
  "What does rest feel like, and when did you last have it?",
  "Finish this: I deserve to let go of…",
];

export const MODES = [
  { path: "/release", label: "Release", desc: "Write it. Burn it. Let it go.", time: "5 min" },
  { path: "/gratitude", label: "Gratitude", desc: "Name 3 small things that held you.", time: "2 min" },
  { path: "/grounding", label: "Grounding", desc: "Bring yourself back to now.", time: "3 to 10 min" },
  { path: "/support", label: "Support", desc: "You’re not alone. Resources & care.", time: "Anytime" },
] as const;

export const MOODS_BEFORE: { value: MoodBefore; sub: string }[] = [
  { value: "Heavy", sub: "Burdened, weighted down" },
  { value: "Sharp", sub: "Anxious, on edge" },
  { value: "Noisy", sub: "Overwhelmed, scattered" },
  { value: "Empty", sub: "Hollow, numb" },
];

export const MOODS_AFTER: { value: MoodAfter; sub: string }[] = [
  { value: "Lighter", sub: "Something lifted" },
  { value: "Quieter", sub: "The noise faded" },
  { value: "Stronger", sub: "More grounded" },
  { value: "Tired", sub: "Drained but done" },
];

export const MOOD_SOUNDSCAPE: Record<MoodBefore, Soundscape> = {
  Heavy: "drone",
  Sharp: "none",
  Noisy: "rain",
  Empty: "none",
};

export const SOUNDSCAPES: { value: Soundscape; label: string }[] = [
  { value: "none", label: "Off" },
  { value: "rain", label: "Rain" },
  { value: "fire", label: "Fire" },
  { value: "drone", label: "Drone" },
];

export const TECHNIQUES: Technique[] = [
  {
    id: "5-4-3-2-1",
    name: "5-4-3-2-1",
    title: "Five Senses Grounding",
    minutes: 5,
    steps: [
      "Notice 5 things you see.",
      "Notice 4 things you hear.",
      "Notice 3 things you feel.",
      "Notice 2 things you smell.",
      "Notice 1 thing you taste.",
      "Take your time. When you are done, press Done.",
    ],
  },
  {
    id: "box-breathing",
    name: "Box Breathing",
    title: "Box Breathing",
    minutes: 4,
    steps: [
      "Breathe in for 4.",
      "Hold for 4.",
      "Breathe out for 4.",
      "Pause for 4.",
      "Repeat 4 to 5 times, slowly.",
    ],
  },
  {
    id: "body-scan",
    name: "Body Scan",
    title: "Body Scan",
    minutes: 10,
    steps: [
      "Close your eyes.",
      "Notice each body part from head to toe.",
      "Release tension as you go.",
    ],
  },
  {
    id: "grounding-object",
    name: "Hold & Observe",
    title: "Hold & Observe",
    minutes: 3,
    steps: [
      "Hold something cold, warm, rough, or soft.",
      "Feel its texture and temperature fully.",
    ],
  },
];

export const MILESTONES = [
  { sessions: 1, msg: "Your first release. Something began today." },
  { sessions: 3, msg: "Three sessions. You keep coming back." },
  { sessions: 7, msg: "Seven sessions. A week of showing up." },
  { sessions: 14, msg: "Fourteen sessions. This is a practice now." },
  { sessions: 21, msg: "Twenty-one sessions. You’ve built something real." },
  { sessions: 30, msg: "Thirty sessions. You are the proof it works." },
];

export const COPING = [
  "Breathe slowly: in for 4, hold for 4, out for 4.",
  "Move your body: walk, stretch, or do gentle exercise.",
  "Reach out: call someone you trust, even to say nothing.",
  "Ground yourself: notice 5 things you see, 4 you hear, 3 you feel.",
  "Use sound: listen to music that calms you.",
  "Basic care: drink water, splash cold water on your face.",
];

export const REMEMBER = [
  "You reached out. That’s strength.",
  "Your life has value, even when it doesn’t feel that way.",
  "You don’t have to do this alone.",
  "This moment will not always feel this way.",
];
