import { MotionConfig, motion } from "motion/react";
import { useEffect } from "react";
import { BottomNav } from "./components/BottomNav";
import { Footer } from "./components/Footer";
import { Notice } from "./components/Notice";
import { PanicScreen } from "./components/PanicScreen";
import { TopBar } from "./components/TopBar";
import { AppProvider, useApp } from "./context/AppContext";
import { useMedia } from "./lib/useMedia";
import { navigate, useRoute } from "./router";
import { Echoes } from "./screens/Echoes";
import { Gratitude } from "./screens/Gratitude";
import { Grounding } from "./screens/Grounding";
import { Home } from "./screens/Home";
import { NotFound } from "./screens/NotFound";
import { Release } from "./screens/Release";
import { Support } from "./screens/Support";

function Screen({ route }: { route: string }) {
  if (route === "/") return <Home />;
  if (route === "/release") return <Release />;
  if (route === "/gratitude") return <Gratitude />;
  if (route === "/grounding") return <Grounding technique={null} />;
  if (route.startsWith("/grounding/")) return <Grounding technique={route.slice("/grounding/".length)} />;
  if (route === "/support") return <Support />;
  if (route === "/echoes") return <Echoes />;
  return <NotFound />;
}

/** The first path segment keys the page, so moving inside a section does not replay the entrance. */
const section = (route: string) => route.split("/")[1] ?? "";

function Shell() {
  const route = useRoute();
  const { hidden, hide, reveal } = useApp();
  const compact = useMedia("(max-width: 47.99rem)");
  const key = section(route);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [key]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hidden) { reveal(); return; }
      if (e.key === "Escape") {
        navigate("/"); // unmounts the writing screen, which discards the draft
        hide();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hidden, hide, reveal]);

  return (
    <>
      {hidden && <PanicScreen onReveal={reveal} />}
      <TopBar route={route} compact={compact} />
      <main className="page container" id="main">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          <Screen route={route} />
        </motion.div>
      </main>
      <Footer />
      {compact && <BottomNav route={route} />}
      <Notice />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <Shell />
      </AppProvider>
    </MotionConfig>
  );
}
