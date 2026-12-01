const STEPS = 6;

/** Six-step ramp, lit from oxblood to white heat as the load grows. */
export function HeatGauge({ lit, label }: { lit: number; label: string }) {
  return (
    <div className="gauge" role="img" aria-label={label}>
      {Array.from({ length: STEPS }, (_, i) => (
        <i key={i} data-step={i} data-lit={i < lit ? "true" : "false"} />
      ))}
    </div>
  );
}
