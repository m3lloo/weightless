import { Anchor, CircleDashed, ShieldCheck, Waves, Wind, VolumeX, Zap, Moon } from "lucide-react";
import { OptionList } from "../../components/OptionList";
import { MOODS_AFTER, MOODS_BEFORE } from "../../content";
import type { MoodAfter, MoodBefore } from "../../types";

const BEFORE_ICONS = { Heavy: <Anchor size={20} />, Sharp: <Zap size={20} />, Noisy: <Waves size={20} />, Empty: <CircleDashed size={20} /> };
const AFTER_ICONS = { Lighter: <Wind size={20} />, Quieter: <VolumeX size={20} />, Stronger: <ShieldCheck size={20} />, Tired: <Moon size={20} /> };

export function MoodBeforeStep({ onPick }: { onPick: (m: MoodBefore) => void }) {
  return (
    <>
      <h1 className="stage-title">How is your heart?</h1>
      <OptionList
        options={MOODS_BEFORE.map((m) => ({ ...m, icon: BEFORE_ICONS[m.value] }))}
        onPick={onPick}
      />
    </>
  );
}

export function MoodAfterStep({ onPick }: { onPick: (m: MoodAfter) => void }) {
  return (
    <>
      <h1 className="stage-title">How do you feel now?</h1>
      <p className="lead">It is gone.</p>
      <OptionList
        options={MOODS_AFTER.map((m) => ({ ...m, icon: AFTER_ICONS[m.value] }))}
        onPick={onPick}
      />
    </>
  );
}
