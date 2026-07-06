import { describe, it, expect } from "vitest";
import { sortearTimes, type JogadorNotas } from "./sortear";
import { notaGeral } from "./jogador";
import { mulberry32 } from "./rng";

function jogador(id: string, ataque: number, levantamento: number, recepcao: number): JogadorNotas {
  return { id, nome: id, ataque, levantamento, recepcao };
}

// 8 jogadores com notas gerais 5,5,4,4,3,3,2,2 (skills uniformes por jogador).
function grupo8(): JogadorNotas[] {
  return [
    jogador("a", 5, 5, 5),
    jogador("b", 5, 5, 5),
    jogador("c", 4, 4, 4),
    jogador("d", 4, 4, 4),
    jogador("e", 3, 3, 3),
    jogador("f", 3, 3, 3),
    jogador("g", 2, 2, 2),
    jogador("h", 2, 2, 2),
  ];
}

function idsDe(r: { times: { jogadores: JogadorNotas[] }[]; reservas: JogadorNotas[] }): string[] {
  return [...r.times.flatMap((t) => t.jogadores), ...r.reservas].map((j) => j.id).sort();
}

describe("sortearTimes", () => {
  it("forma o número certo de duplas quando divide exato", () => {
    const r = sortearTimes(grupo8(), 2, mulberry32(1));
    expect(r.times).toHaveLength(4);
    expect(r.reservas).toHaveLength(0);
    r.times.forEach((t) => expect(t.jogadores).toHaveLength(2));
  });

  it("gera reserva quando não divide exato (duplas)", () => {
    const sete = grupo8().slice(0, 7);
    const r = sortearTimes(sete, 2, mulberry32(1));
    expect(r.times).toHaveLength(3);
    expect(r.reservas).toHaveLength(1);
  });

  it("forma trios e calcula reservas corretamente", () => {
    const r = sortearTimes(grupo8(), 3, mulberry32(1)); // 8/3 -> 2 times, 2 reservas
    expect(r.times).toHaveLength(2);
    expect(r.reservas).toHaveLength(2);
    r.times.forEach((t) => expect(t.jogadores).toHaveLength(3));
  });

  it("não perde nem duplica jogador", () => {
    const entrada = grupo8();
    const r = sortearTimes(entrada, 2, mulberry32(42));
    expect(idsDe(r)).toEqual(entrada.map((j) => j.id).sort());
  });

  it("erra quando não há jogadores suficientes para um time", () => {
    expect(() => sortearTimes(grupo8().slice(0, 1), 2, mulberry32(1))).toThrow();
  });

  it("equilibra: espalhamento pequeno para um grupo com divisão perfeita", () => {
    // Pareamento ótimo: (5,2),(5,2),(4,3),(4,3) -> somas 7,7,7,7 -> espalhamento 0.
    const r = sortearTimes(grupo8(), 2, mulberry32(7));
    expect(r.espalhamento).toBeLessThanOrEqual(0.5);
  });

  it("é reproduzível com a mesma semente", () => {
    const a = sortearTimes(grupo8(), 2, mulberry32(123));
    const b = sortearTimes(grupo8(), 2, mulberry32(123));
    expect(idsDe(a)).toEqual(idsDe(b));
    expect(a.espalhamento).toEqual(b.espalhamento);
  });

  it("sorteia reservas de forma justa (rotaciona quem senta, inclusive o mais forte)", () => {
    const roster: JogadorNotas[] = [
      jogador("forte", 5, 5, 5),
      jogador("a", 3, 3, 3),
      jogador("b", 3, 3, 3),
      jogador("c", 3, 3, 3),
      jogador("d", 3, 3, 3),
    ]; // 5 jogadores, duplas -> 1 reserva por sorteio
    const contagem: Record<string, number> = {};
    const N = 100;
    for (let s = 0; s < N; s++) {
      const r = sortearTimes(roster, 2, mulberry32(s + 1));
      for (const res of r.reservas) contagem[res.id] = (contagem[res.id] ?? 0) + 1;
    }
    // Todos devem sentar ao menos uma vez — o mais forte não pode ser sempre a reserva.
    for (const j of roster) {
      expect(contagem[j.id] ?? 0).toBeGreaterThan(0);
    }
  });
});

describe("notaGeral", () => {
  it("faz a média das 3 habilidades com valores heterogêneos", () => {
    // (5 + 3 + 1) / 3 = 3 — falharia se derrubasse um termo ou dividisse por 2.
    expect(notaGeral({ ataque: 5, levantamento: 3, recepcao: 1 })).toBe(3);
  });

  it("produz média fracionária quando não divide exato", () => {
    // (5 + 4 + 4) / 3 = 4.333...
    expect(notaGeral({ ataque: 5, levantamento: 4, recepcao: 4 })).toBeCloseTo(4.333, 3);
  });
});
