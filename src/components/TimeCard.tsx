import type { JogadorNotas } from "@/lib/jogador";
import { notaGeral } from "@/lib/jogador";

export function TimeCard({
  titulo,
  jogadores,
  mediaNota,
}: {
  titulo: string;
  jogadores: JogadorNotas[];
  mediaNota: number;
}) {
  return (
    <div className="rounded-2xl border border-sand-line bg-surface p-5 shadow-[0_14px_36px_-22px_rgba(23,48,46,0.4)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="pt-1 font-display text-xs font-bold uppercase tracking-widest text-ink-soft">
          {titulo}
        </p>
        <div className="flex flex-col items-end leading-none">
          <span className="font-display text-3xl font-extrabold tabular-nums text-sea">
            {mediaNota.toFixed(1)}
          </span>
          <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink-soft">
            média
          </span>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-sand-line">
        {jogadores.map((j) => (
          <li key={j.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="text-ink">{j.nome}</span>
            <span className="font-display tabular-nums text-ink-soft">{notaGeral(j).toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
