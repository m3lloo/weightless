import { useEffect, useState } from "react";

/** Minimal hash router: the URL is the single source of truth for which screen is open. */

function current(): string {
  const raw = window.location.hash.replace(/^#/, "");
  return raw === "" ? "/" : raw;
}

export function navigate(path: string): void {
  window.location.hash = path;
  window.scrollTo({ top: 0 });
}

export function useRoute(): string {
  const [path, setPath] = useState(current);
  useEffect(() => {
    const onChange = () => setPath(current());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return path;
}
