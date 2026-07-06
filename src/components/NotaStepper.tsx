"use client";

export function NotaStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="text-sm font-medium text-ink">{label}</span>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            aria-label={`${label} nota ${n}`}
            className={
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea focus-visible:ring-offset-2 " +
              (value === n
                ? "scale-110 bg-sea text-white shadow-sm"
                : "border border-sand-line bg-surface text-ink-soft hover:bg-sea-soft")
            }
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
