"use client";

import { useEffect, useState } from "react";
import type { Player, NovoPlayer } from "@/lib/types";
import { getPlayers, createPlayer, updatePlayer, deletePlayer } from "@/lib/api";
import { notaGeral } from "@/lib/jogador";
import { PlayerForm } from "@/components/PlayerForm";

export default function JogadoresPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [editando, setEditando] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function recarregar() {
    setPlayers(await getPlayers());
    setCarregando(false);
  }

  useEffect(() => {
    recarregar();
  }, []);

  async function adicionar(data: NovoPlayer) {
    await createPlayer(data);
    await recarregar();
  }

  async function salvarEdicao(id: string, data: NovoPlayer) {
    await updatePlayer(id, data);
    setEditando(null);
    await recarregar();
  }

  async function remover(id: string) {
    await deletePlayer(id);
    await recarregar();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">Jogadores</h1>

      <PlayerForm onSubmit={adicionar} />

      {carregando ? (
        <p className="text-slate-500">Carregando...</p>
      ) : players.length === 0 ? (
        <p className="text-slate-500">Nenhum jogador cadastrado ainda.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {players.map((p) =>
            editando === p.id ? (
              <li key={p.id}>
                <PlayerForm
                  initial={p}
                  submitLabel="Salvar"
                  onSubmit={(data) => salvarEdicao(p.id, data)}
                />
                <button
                  onClick={() => setEditando(null)}
                  className="mt-2 text-sm text-slate-500 hover:underline"
                >
                  Cancelar
                </button>
              </li>
            ) : (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{p.nome}</p>
                  <p className="text-sm text-slate-500">
                    Ataque {p.ataque} · Levantamento {p.levantamento} · Recepção {p.recepcao} ·{" "}
                    <span className="font-medium text-slate-700">Nota {notaGeral(p).toFixed(1)}</span>
                  </p>
                </div>
                <div className="flex gap-3 text-sm">
                  <button onClick={() => setEditando(p.id)} className="text-sky-600 hover:underline">
                    Editar
                  </button>
                  <button onClick={() => remover(p.id)} className="text-red-600 hover:underline">
                    Excluir
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
