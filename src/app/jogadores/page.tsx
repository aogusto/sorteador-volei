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
  const [erro, setErro] = useState<string | null>(null);

  async function recarregar() {
    try {
      setPlayers(await getPlayers());
      setErro(null);
    } catch {
      setErro("Falha ao carregar jogadores");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let ativo = true;
    getPlayers()
      .then((ps) => {
        if (ativo) setPlayers(ps);
      })
      .catch(() => {
        if (ativo) setErro("Falha ao carregar jogadores");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function adicionar(data: NovoPlayer) {
    try {
      await createPlayer(data);
      setErro(null);
      await recarregar();
    } catch {
      setErro("Não foi possível salvar o jogador. Tente de novo.");
    }
  }

  async function salvarEdicao(id: string, data: NovoPlayer) {
    try {
      await updatePlayer(id, data);
      setEditando(null);
      setErro(null);
      await recarregar();
    } catch {
      setErro("Não foi possível salvar as alterações. Tente de novo.");
    }
  }

  async function remover(id: string) {
    try {
      await deletePlayer(id);
      setErro(null);
      await recarregar();
    } catch {
      setErro("Não foi possível excluir o jogador. Tente de novo.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">Jogadores</h1>

      {erro && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {erro}
        </p>
      )}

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
