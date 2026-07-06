export interface Player {
  id: string;
  nome: string;
  ataque: number;
  levantamento: number;
  recepcao: number;
  createdAt: string;
}

export type NovoPlayer = Omit<Player, "id" | "createdAt">;

import type { ResultadoSorteio } from "./sortear";

export interface Draw {
  id: string;
  createdAt: string;
  tamanhoTime: number;
  resultado: ResultadoSorteio;
}
