"use client";

import { useEffect, useState } from "react";
import type { Player } from "@/lib/types";
import { getPlayers } from "@/lib/api";
import { sortearTimes, type ResultadoSorteio } from "@/lib/sortear";
import { TimeCard } from "@/components/TimeCard";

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

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">Sortear times</h1>

      {erro && <p className="text-red-600">{erro}</p>}

      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-700">Tamanho do time:</span>
        {[
          { v: 2, label: "Duplas" },
          { v: 3, label: "Trios" },
        ].map(({ v, label }) => (
          <button
            key={v}
            onClick={() => setTamanhoTime(v)}
            className={
              "rounded-md px-3 py-1.5 text-sm font-semibold transition " +
              (tamanhoTime === v ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {carregando ? (
        <p className="text-slate-500">Carregando...</p>
      ) : players.length === 0 ? (
        !erro && (
          <p className="text-slate-500">
            Cadastre jogadores na aba <span className="font-semibold">Jogadores</span> primeiro.
          </p>
        )
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Presentes: {qtdPresentes}/{players.length}
              </span>
              <div className="flex gap-3 text-sm">
                <button onClick={() => marcarTodos(true)} className="text-sky-600 hover:underline">
                  Todos
                </button>
                <button onClick={() => marcarTodos(false)} className="text-slate-500 hover:underline">
                  Nenhum
                </button>
              </div>
            </div>
            <ul className="flex flex-col gap-1">
              {players.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-2 py-1 text-slate-800">
                    <input
                      type="checkbox"
                      checked={presentes.has(p.id)}
                      onChange={() => togglePresente(p.id)}
                      className="h-4 w-4 accent-sky-600"
                    />
                    {p.nome}
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={sortear}
            disabled={qtdPresentes < tamanhoTime}
            className="rounded-md bg-sky-600 px-4 py-3 text-lg font-bold text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            {resultado ? "Sortear de novo" : "Sortear"}
          </button>

          {resultado && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {resultado.times.map((t, i) => (
                  <TimeCard key={i} titulo={`Time ${i + 1}`} jogadores={t.jogadores} mediaNota={t.mediaNota} />
                ))}
              </div>
              {resultado.reservas.length > 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
                  <h3 className="mb-1 font-bold text-slate-700">Reservas (rodízio)</h3>
                  <p className="text-sm text-slate-600">
                    {resultado.reservas.map((r) => r.nome).join(", ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
