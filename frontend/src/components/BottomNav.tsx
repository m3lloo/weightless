import { motion } from "motion/react";
import { NAV, isActive } from "./nav";

/** Phone navigation: four thumb-height tabs fixed to the bottom edge. */
export function BottomNav({ route }: { route: string }) {
  return (
    <nav className="bottomnav" aria-label="Practices">
      {NAV.map((item) => {
        const active = isActive(route, item.path);
        return (
          <a key={item.path} href={`#${item.path}`} aria-current={active ? "page" : undefined}>
            <span className="bottomnav__icon">
              {active && (
                <motion.span
                  layoutId="bottom-pill"
                  className="bottomnav__pill"
                  transition={{ type: "spring", stiffness: 520, damping: 40 }}
                />
              )}
              <span className="bottomnav__glyph" aria-hidden="true">{item.icon}</span>
            </span>
            <span className="bottomnav__label">{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
