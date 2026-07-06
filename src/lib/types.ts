export interface Player {
  id: string;
  nome: string;
  ataque: number;
  levantamento: number;
  recepcao: number;
  createdAt: string;
}

export type NovoPlayer = Omit<Player, "id" | "createdAt">;
