"use client";

import { useEffect, useState } from "react";
import type { Player } from "@/lib/types";
import { getPlayers } from "@/lib/api";
import { sortearTimes, type ResultadoSorteio } from "@/lib/sortear";
import { TimeCard } from "@/components/TimeCard";

const TAMANHOS_TIME = [
  { v: 2, label: "Duplas" },
  { v: 3, label: "Trios" },
];

function equilibrioLabel(espalhamento: number): string {
  if (espalhamento <= 0.5) return "Equilíbrio perfeito";
  if (espalhamento <= 1.2) return "Bem equilibrado";
  return "Equilíbrio ok";
}

export default function HomePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [presentes, setPresentes] = useState<Set<string>>(new Set());
  const [tamanhoTime, setTamanhoTime] = useState(2);
  const [resultado, setResultado] = useState<ResultadoSorteio | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        const ps = await getPlayers();
        setPlayers(ps);
        setPresentes(new Set(ps.map((p) => p.id)));
        setErro(null);
      } catch {
        setErro("Falha ao carregar jogadores");
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  function togglePresente(id: string) {
    setPresentes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function marcarTodos(marcar: boolean) {
    setPresentes(marcar ? new Set(players.map((p) => p.id)) : new Set());
  }

  function sortear() {
    setErro(null);
    const selecionados = players.filter((p) => presentes.has(p.id));
    try {
      setResultado(sortearTimes(selecionados, tamanhoTime));
    } catch (e) {
      setResultado(null);
      setErro(e instanceof Error ? e.message : "Erro ao sortear");
    }
  }

  const qtdPresentes = presentes.size;
  const podeJogar = players.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-sand-line bg-linear-to-br from-sun-soft via-surface-warm to-surface p-6 shadow-[0_18px_44px_-26px_rgba(232,85,31,0.5)]">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Bora sortear os times
        </h1>
        <p className="mt-1 text-ink-soft">
          Marque quem chegou, escolha duplas ou trios e deixe o sorteio equilibrar tudo.
        </p>

        {podeJogar && (
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-sand-line bg-surface p-1">
                {TAMANHOS_TIME.map(({ v, label }) => (
                  <button
                    key={v}
                    onClick={() => setTamanhoTime(v)}
                    aria-pressed={tamanhoTime === v}
                    className={
                      "rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea " +
                      (tamanhoTime === v ? "bg-sea text-white" : "text-ink-soft hover:text-ink")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="font-display text-sm font-semibold tabular-nums text-ink-soft">
                Presentes: {qtdPresentes}/{players.length}
              </span>
            </div>

            <button
              onClick={sortear}
              disabled={qtdPresentes < tamanhoTime}
              className="rounded-xl bg-sun px-6 py-4 font-display text-lg font-extrabold text-white shadow-[0_14px_28px_-10px_rgba(232,85,31,0.65)] transition-colors hover:bg-sun-deep disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2"
            >
              {resultado ? "Sortear de novo" : "Sortear"}
            </button>
          </div>
        )}
      </section>

      {erro && (
        <p className="rounded-xl bg-sun-soft px-3 py-2 text-sm font-medium text-sun-deep">{erro}</p>
      )}

      {carregando ? (
        <p className="text-ink-soft">Carregando...</p>
      ) : players.length === 0 ? (
        !erro && (
          <p className="text-ink-soft">
            Cadastre jogadores na aba <span className="font-semibold text-ink">Jogadores</span> primeiro.
          </p>
        )
      ) : (
        <>
          <div className="rounded-2xl border border-sand-line bg-surface p-4 shadow-[0_10px_28px_-20px_rgba(23,48,46,0.35)]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink-soft">Quem está na areia hoje?</span>
              <div className="flex gap-3 text-sm font-medium">
                <button onClick={() => marcarTodos(true)} className="text-sea hover:underline">
                  Todos
                </button>
                <button onClick={() => marcarTodos(false)} className="text-ink-soft hover:underline">
                  Nenhum
                </button>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2">
              {players.map((p) => {
                const presente = presentes.has(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => togglePresente(p.id)}
                      aria-pressed={presente}
                      className={
                        "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea " +
                        (presente
                          ? "border-sea bg-sea-soft text-ink"
                          : "border-sand-line bg-surface text-ink-soft hover:border-sea")
                      }
                    >
                      {presente && <span aria-hidden="true">✓</span>}
                      {p.nome}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {resultado && (
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-sand-line bg-surface p-4 shadow-[0_10px_28px_-20px_rgba(23,48,46,0.35)]">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="font-display text-sm font-bold uppercase tracking-wide text-ink">
                    Equilíbrio
                  </span>
                  <span className="text-xs text-ink-soft">
                    diferença {resultado.espalhamento.toFixed(1)} pts
                  </span>
                </div>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-sand-line"
                  role="img"
                  aria-label={`${equilibrioLabel(resultado.espalhamento)}, diferença ${resultado.espalhamento.toFixed(1)} pontos`}
                >
                  <div
                    className="h-full rounded-full bg-linear-to-r from-sea to-sun transition-[width] duration-700 ease-out"
                    style={{ width: `${Math.max(8, 100 - resultado.espalhamento * 22)}%` }}
                  />
                </div>
                <p className="mt-2 text-sm font-medium text-ink-soft">
                  {equilibrioLabel(resultado.espalhamento)}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {resultado.times.map((t, i) => (
                  <div key={i} className="animate-rise-in" style={{ animationDelay: `${i * 90}ms` }}>
                    <TimeCard titulo={`Time ${i + 1}`} jogadores={t.jogadores} mediaNota={t.mediaNota} />
                  </div>
                ))}
              </div>

              {resultado.reservas.length > 0 && (
                <div className="rounded-2xl border border-dashed border-sand-line bg-surface-warm p-4">
                  <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-ink-soft">
                    Reservas · rodízio
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {resultado.reservas.map((r) => (
                      <li
                        key={r.id}
                        className="rounded-full border border-sand-line bg-surface px-3 py-1 text-sm text-ink-soft"
                      >
                        {r.nome}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
