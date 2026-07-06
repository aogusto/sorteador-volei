export interface JogadorNotas {
  id: string;
  nome: string;
  ataque: number;
  levantamento: number;
  recepcao: number;
}

/** Média das 3 habilidades (0–5). */
export function notaGeral(j: { ataque: number; levantamento: number; recepcao: number }): number {
  return (j.ataque + j.levantamento + j.recepcao) / 3;
}
