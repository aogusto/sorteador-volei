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
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-bold text-slate-900">{titulo}</h3>
        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
          média {mediaNota.toFixed(1)}
        </span>
      </div>
      <ul className="flex flex-col gap-1">
        {jogadores.map((j) => (
          <li key={j.id} className="flex justify-between text-sm text-slate-700">
            <span>{j.nome}</span>
            <span className="text-slate-400">{notaGeral(j).toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
