"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Player, Draw } from "@/lib/types";
import { getPlayers, getSorteios, criarSorteio } from "@/lib/api";
import { TimeCard } from "@/components/TimeCard";

const TAMANHOS_TIME = [
  { v: 2, label: "Duplas" },
  { v: 3, label: "Trios" },
];

const POLL_MS = 5000;

function equilibrioLabel(espalhamento: number): string {
  if (espalhamento <= 0.5) return "Equilíbrio perfeito";
  if (espalhamento <= 1.2) return "Bem equilibrado";
  return "Equilíbrio ok";
}

function ehHoje(iso: string): boolean {
  const d = new Date(iso);
  const hoje = new Date();
  return (
    d.getFullYear() === hoje.getFullYear() &&
    d.getMonth() === hoje.getMonth() &&
    d.getDate() === hoje.getDate()
  );
}

function horaLocal(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function Placar({ resultado }: { resultado: Draw["resultado"] }) {
  return (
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
  );
}

export default function HomePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [presentes, setPresentes] = useState<Set<string>>(new Set());
  const [tamanhoTime, setTamanhoTime] = useState(2);
  const [draws, setDraws] = useState<Draw[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [sorteando, setSorteando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sorteioNovo, setSorteioNovo] = useState(false);
  const latestIdRef = useRef<string | null>(null);
  const reqGen = useRef(0);

  const atualizar = useCallback(async (marcarNovo: boolean) => {
    const gen = ++reqGen.current;
    let ds: Draw[];
    try {
      ds = await getSorteios();
    } catch {
      return;
    }
    if (gen !== reqGen.current) return; // superada por uma requisição mais nova
    const novoId = ds[0]?.id ?? null;
    const mudou = novoId !== latestIdRef.current;
    latestIdRef.current = novoId;
    setDraws(ds);
    if (marcarNovo && mudou) setSorteioNovo(true);
  }, []);

  useEffect(() => {
    async function carregar() {
      try {
        const [ps, ds] = await Promise.all([getPlayers(), getSorteios()]);
        setPlayers(ps);
        setPresentes(new Set(ps.map((p) => p.id)));
        setDraws(ds);
        latestIdRef.current = ds[0]?.id ?? null;
        setErro(null);
      } catch {
        setErro("Falha ao carregar os dados");
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      atualizar(true);
    }, POLL_MS);
    function aoVoltar() {
      if (!document.hidden) atualizar(true);
    }
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [atualizar]);

  useEffect(() => {
    if (!sorteioNovo) return;
    const t = setTimeout(() => setSorteioNovo(false), 4000);
    return () => clearTimeout(t);
  }, [sorteioNovo]);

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

  async function sortear() {
    setErro(null);
    setSorteando(true);
    try {
      await criarSorteio({ tamanhoTime, jogadorIds: [...presentes] });
      await atualizar(false);
      setSorteioNovo(false);
    } catch {
      setErro("Não foi possível sortear. Confira se há gente suficiente e tente de novo.");
    } finally {
      setSorteando(false);
    }
  }

  const qtdPresentes = presentes.size;
  const podeJogar = players.length > 0;
  const atual = draws[0] && ehHoje(draws[0].createdAt) ? draws[0] : null;
  const historicoHoje = draws.filter((d, i) => i > 0 && ehHoje(d.createdAt));

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-sand-line bg-linear-to-br from-sun-soft via-surface-warm to-surface p-6 shadow-[0_18px_44px_-26px_rgba(232,85,31,0.5)]">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Bora sortear os times
        </h1>
        <p className="mt-1 text-ink-soft">
          Marque quem chegou, escolha duplas ou trios e deixe o sorteio equilibrar tudo. O resultado
          fica salvo pra todo mundo ver.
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
              disabled={qtdPresentes < tamanhoTime || sorteando}
              className="rounded-xl bg-sun px-6 py-4 font-display text-lg font-extrabold text-white shadow-[0_14px_28px_-10px_rgba(232,85,31,0.65)] transition-colors hover:bg-sun-deep disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2"
            >
              {sorteando ? "Sorteando..." : atual ? "Sortear de novo" : "Sortear"}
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

          {sorteioNovo && (
            <p className="rounded-xl bg-sea-soft px-3 py-2 text-sm font-semibold text-sea-deep">
              Sorteio novo! ✨
            </p>
          )}

          {atual ? (
            <Placar resultado={atual.resultado} />
          ) : (
            <p className="text-ink-soft">
              Nenhum sorteio ainda hoje. Marque os presentes e toque em <span className="font-semibold text-ink">Sortear</span>.
            </p>
          )}

          {historicoHoje.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink-soft">
                Histórico de hoje
              </h2>
              {historicoHoje.map((d) => (
                <details
                  key={d.id}
                  className="rounded-2xl border border-sand-line bg-surface-warm px-4 py-3"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm text-ink">
                    <span className="font-display font-semibold tabular-nums">{horaLocal(d.createdAt)}</span>
                    <span className="text-ink-soft">
                      {d.tamanhoTime === 2 ? "Duplas" : "Trios"} · {d.resultado.times.length} times
                    </span>
                  </summary>
                  <div className="mt-3">
                    <Placar resultado={d.resultado} />
                  </div>
                </details>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
