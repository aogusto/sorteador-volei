import { notaGeral, type JogadorNotas } from "./jogador";
import { embaralhar, type Rng } from "./rng";

export type { JogadorNotas };

export interface Time {
  jogadores: JogadorNotas[];
  somaNota: number;
  mediaNota: number;
}

export interface ResultadoSorteio {
  times: Time[];
  reservas: JogadorNotas[];
  espalhamento: number; // maior soma - menor soma (0 = perfeito)
}

const ITER = 2000;
const EPS = 0.34; // ~1/3 de ponto (granularidade da nota geral)

/**
 * Sorteia times de `tamanhoTime` jogadores equilibrados pela soma das notas.
 * Todos os times têm o mesmo tamanho; o resto vira reserva (sorteada).
 * Varia a cada chamada (é um sorteio) mas mantém o equilíbrio.
 */
export function sortearTimes(
  jogadores: JogadorNotas[],
  tamanhoTime: number,
  rng: Rng = Math.random,
): ResultadoSorteio {
  if (tamanhoTime < 2) {
    throw new Error("O tamanho do time deve ser pelo menos 2.");
  }
  const numTimes = Math.floor(jogadores.length / tamanhoTime);
  if (numTimes === 0) {
    throw new Error("Jogadores insuficientes para formar ao menos um time.");
  }
  const qtdJogando = numTimes * tamanhoTime;

  let melhorEspalhamento = Infinity;
  const candidatos: ResultadoSorteio[] = [];

  for (let it = 0; it < ITER; it++) {
    const ordem = embaralhar(jogadores, rng);
    const ativos = ordem.slice(0, qtdJogando);
    const reservas = ordem.slice(qtdJogando);

    const times: Time[] = [];
    for (let t = 0; t < numTimes; t++) {
      const membros = ativos.slice(t * tamanhoTime, (t + 1) * tamanhoTime);
      const somaNota = membros.reduce((s, j) => s + notaGeral(j), 0);
      times.push({ jogadores: membros, somaNota, mediaNota: somaNota / tamanhoTime });
    }

    const somas = times.map((t) => t.somaNota);
    const espalhamento = Math.max(...somas) - Math.min(...somas);
    if (espalhamento < melhorEspalhamento) melhorEspalhamento = espalhamento;
    candidatos.push({ times, reservas, espalhamento });
  }

  const bons = candidatos.filter((c) => c.espalhamento <= melhorEspalhamento + EPS);
  const escolhido = bons[Math.floor(rng() * bons.length)];
  return escolhido;
}
