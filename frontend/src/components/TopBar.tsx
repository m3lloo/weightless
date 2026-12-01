import { EyeOff, Moon, Radio, Sun, Volume2, VolumeX } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import { navigate } from "../router";
import { NAV, isActive } from "./nav";

export function TopBar({ route, compact }: { route: string; compact: boolean }) {
  const { sound, toggleSound, theme, toggleTheme, hide } = useApp();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="topbar" data-scrolled={scrolled}>
      <div className="container topbar__inner">
        <a className="brand" href="#/" aria-label="Weightless, home">Weightless</a>

        {!compact && (
          <nav className="topnav" aria-label="Practices">
            {NAV.map((item) => {
              const active = isActive(route, item.path);
              return (
                <a key={item.path} href={`#${item.path}`} aria-current={active ? "page" : undefined}>
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="topnav__pill"
                      transition={{ type: "spring", stiffness: 520, damping: 40 }}
                    />
                  )}
                  <span className="topnav__label">{item.label}</span>
                </a>
              );
            })}
          </nav>
        )}

        <div className="tools">
          <a
            className="icon-btn"
            href="#/echoes"
            aria-label="Echoes"
            aria-current={route === "/echoes" ? "page" : undefined}
          >
            <Radio size={18} />
          </a>
          <button type="button" className="icon-btn" onClick={() => { navigate("/"); hide(); }} aria-label="Hide screen (Esc)">
            <EyeOff size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleSound}
            aria-pressed={!sound}
            aria-label={sound ? "Mute sounds" : "Unmute sounds"}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light colours" : "Switch to dark colours"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
