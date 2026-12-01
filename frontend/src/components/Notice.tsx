import { AnimatePresence, motion } from "motion/react";
import { useApp } from "../context/AppContext";

export function Notice() {
  const { notice } = useApp();
  return (
    <div className="notice-host" role="status" aria-live="polite">
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice}
            className="notice"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
