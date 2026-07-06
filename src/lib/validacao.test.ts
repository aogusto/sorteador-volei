import { describe, it, expect } from "vitest";
import { playerInput, drawInput } from "./validacao";

describe("playerInput", () => {
  it("aceita entrada válida", () => {
    const r = playerInput.safeParse({ nome: "Ana", ataque: 5, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(true);
  });

  it("rejeita nota fora de 1..5", () => {
    const r = playerInput.safeParse({ nome: "Ana", ataque: 6, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });

  it("rejeita nota não-inteira", () => {
    const r = playerInput.safeParse({ nome: "Ana", ataque: 3.5, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });

  it("rejeita nome vazio", () => {
    const r = playerInput.safeParse({ nome: "  ", ataque: 3, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });

  it("rejeita nome longo demais", () => {
    const r = playerInput.safeParse({ nome: "a".repeat(81), ataque: 3, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });
});

describe("drawInput", () => {
  it("aceita entrada válida", () => {
    const r = drawInput.safeParse({ tamanhoTime: 2, jogadorIds: ["a", "b", "c"] });
    expect(r.success).toBe(true);
  });

  it("rejeita tamanhoTime menor que 2", () => {
    const r = drawInput.safeParse({ tamanhoTime: 1, jogadorIds: ["a", "b"] });
    expect(r.success).toBe(false);
  });

  it("rejeita tamanhoTime não-inteiro", () => {
    const r = drawInput.safeParse({ tamanhoTime: 2.5, jogadorIds: ["a", "b"] });
    expect(r.success).toBe(false);
  });

  it("rejeita jogadorIds vazio", () => {
    const r = drawInput.safeParse({ tamanhoTime: 2, jogadorIds: [] });
    expect(r.success).toBe(false);
  });
});
