"use client";

import { useId, useState } from "react";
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
  const nomeId = useId();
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
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-2xl border border-sand-line bg-surface p-5 shadow-[0_12px_32px_-20px_rgba(232,85,31,0.35)]"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nomeId} className="text-xs font-medium text-ink-soft">
          Nome
        </label>
        <input
          id={nomeId}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Nome do jogador"
          className="rounded-xl border border-sand-line bg-surface-warm px-3 py-2.5 text-ink outline-none transition-colors focus-visible:border-sea focus-visible:ring-2 focus-visible:ring-sea/30"
        />
      </div>

      <div className="flex flex-col divide-y divide-sand-line">
        <NotaStepper label="Ataque" value={ataque} onChange={setAtaque} />
        <NotaStepper label="Levantamento" value={levantamento} onChange={setLevantamento} />
        <NotaStepper label="Recepção" value={recepcao} onChange={setRecepcao} />
      </div>

      <button
        type="submit"
        disabled={salvando || !nome.trim()}
        className="rounded-xl bg-sun px-4 py-2.5 font-display font-bold text-white transition-colors hover:bg-sun-deep disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2"
      >
        {salvando ? "Salvando..." : submitLabel}
      </button>
    </form>
  );
}
