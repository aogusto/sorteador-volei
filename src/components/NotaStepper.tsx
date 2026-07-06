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
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            className={
              "h-9 w-9 rounded-md text-sm font-semibold transition " +
              (value === n
                ? "bg-sky-600 text-white shadow"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200")
            }
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
