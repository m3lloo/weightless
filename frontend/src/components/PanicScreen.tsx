/** A plain, neutral screen shown on Esc or the hide button. It imitates nothing and links nowhere. */
export function PanicScreen({ onReveal }: { onReveal: () => void }) {
  return (
    <div className="panic" role="dialog" aria-label="Screen hidden. Tap anywhere to return." onClick={onReveal}>
      <h1>Notes</h1>
      <ul>
        <li>Review the agenda</li>
        <li>Send the follow-up email</li>
        <li>Book the room for Thursday</li>
      </ul>
    </div>
  );
}
