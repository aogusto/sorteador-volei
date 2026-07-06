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
const MIN_CANDIDATOS = 10;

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

  // Sorteia de forma justa quem fica de reserva (uniforme): todos têm a mesma
  // chance de sentar, independentemente do nível. Fixado para este sorteio.
  const embaralhados = embaralhar(jogadores, rng);
  const jogando = embaralhados.slice(0, qtdJogando);
  const reservas = embaralhados.slice(qtdJogando);

  // Entre quem joga, busca a divisão em times mais equilibrada.
  const arranjos: Time[][] = [];
  const espalhamentos: number[] = [];
  let melhor = Infinity;
  for (let it = 0; it < ITER; it++) {
    const ordem = embaralhar(jogando, rng);
    const times: Time[] = [];
    for (let t = 0; t < numTimes; t++) {
      const membros = ordem.slice(t * tamanhoTime, (t + 1) * tamanhoTime);
      const somaNota = membros.reduce((s, j) => s + notaGeral(j), 0);
      times.push({ jogadores: membros, somaNota, mediaNota: somaNota / tamanhoTime });
    }
    const somas = times.map((t) => t.somaNota);
    const espalhamento = Math.max(...somas) - Math.min(...somas);
    if (espalhamento < melhor) melhor = espalhamento;
    arranjos.push(times);
    espalhamentos.push(espalhamento);
  }

  // Candidatos quase-ótimos; se forem poucos, amplia para os ~10 melhores (variedade).
  let indices = arranjos.map((_, i) => i).filter((i) => espalhamentos[i] <= melhor + EPS);
  if (indices.length < MIN_CANDIDATOS) {
    indices = arranjos
      .map((_, i) => i)
      .sort((a, b) => espalhamentos[a] - espalhamentos[b])
      .slice(0, MIN_CANDIDATOS);
  }

  const escolhido = indices[Math.floor(rng() * indices.length)];
  return { times: arranjos[escolhido], reservas, espalhamento: espalhamentos[escolhido] };
}
