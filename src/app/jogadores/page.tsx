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
      <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Jogadores</h1>

      {erro && (
        <p className="rounded-xl bg-sun-soft px-3 py-2 text-sm font-medium text-sun-deep">{erro}</p>
      )}

      <PlayerForm onSubmit={adicionar} />

      {carregando ? (
        <p className="text-ink-soft">Carregando...</p>
      ) : players.length === 0 ? (
        <p className="text-ink-soft">Nenhum jogador cadastrado ainda.</p>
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
                  className="mt-2 text-sm text-ink-soft hover:underline"
                >
                  Cancelar
                </button>
              </li>
            ) : (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-line bg-surface p-4 shadow-[0_10px_28px_-20px_rgba(23,48,46,0.35)]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sea-soft font-display text-base font-extrabold tabular-nums text-sea-deep"
                    aria-hidden="true"
                  >
                    {notaGeral(p).toFixed(1)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display font-bold text-ink">{p.nome}</p>
                    <p className="text-sm text-ink-soft">
                      Ataque {p.ataque} · Levantamento {p.levantamento} · Recepção {p.recepcao}
                    </p>
                    <p className="sr-only">Nota geral {notaGeral(p).toFixed(1)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-4 text-sm font-medium">
                  <button onClick={() => setEditando(p.id)} className="text-sea hover:underline">
                    Editar
                  </button>
                  <button
                    onClick={() => remover(p.id)}
                    className="text-ink-soft transition-colors hover:text-red-600"
                  >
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
