import { ArrowDownToLine, Flame, HeartHandshake, Sun } from "lucide-react";
import type { ReactNode } from "react";

export const NAV: { path: string; label: string; icon: ReactNode }[] = [
  { path: "/release", label: "Release", icon: <Flame size={20} /> },
  { path: "/gratitude", label: "Gratitude", icon: <Sun size={20} /> },
  { path: "/grounding", label: "Grounding", icon: <ArrowDownToLine size={20} /> },
  { path: "/support", label: "Support", icon: <HeartHandshake size={20} /> },
];

export function isActive(route: string, path: string): boolean {
  return route === path || route.startsWith(`${path}/`);
}
