"use client";

import { useState } from "react";
import type { NovoPlayer } from "@/lib/types";
import { NotaStepper } from "./NotaStepper";

export function PlayerForm({
  initial,
  submitLabel = "Adicionar jogador",
  onSubmit,
}: {
  initial?: NovoPlayer;
  submitLabel?: string;
  onSubmit: (data: NovoPlayer) => void | Promise<void>;
}) {
  const [nome, setNome] = useState(initial?.nome ?? "");
  const [ataque, setAtaque] = useState(initial?.ataque ?? 3);
  const [levantamento, setLevantamento] = useState(initial?.levantamento ?? 3);
  const [recepcao, setRecepcao] = useState(initial?.recepcao ?? 3);
  const [salvando, setSalvando] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setSalvando(true);
    try {
      await onSubmit({ nome: nome.trim(), ataque, levantamento, recepcao });
      if (!initial) {
        setNome("");
        setAtaque(3);
        setLevantamento(3);
        setRecepcao(3);
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Nome do jogador"
        className="rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-sky-500"
      />
      <NotaStepper label="Ataque" value={ataque} onChange={setAtaque} />
      <NotaStepper label="Levantamento" value={levantamento} onChange={setLevantamento} />
      <NotaStepper label="Recepção" value={recepcao} onChange={setRecepcao} />
      <button
        type="submit"
        disabled={salvando || !nome.trim()}
        className="rounded-md bg-sky-600 px-4 py-2 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
      >
        {salvando ? "Salvando..." : submitLabel}
      </button>
    </form>
  );
}
