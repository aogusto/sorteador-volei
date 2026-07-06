import { z } from "zod";

const nota = z.number().int().min(1).max(5);

export const playerInput = z.object({
  nome: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome muito longo"),
  ataque: nota,
  levantamento: nota,
  recepcao: nota,
});

export type PlayerInput = z.infer<typeof playerInput>;

export const drawInput = z.object({
  tamanhoTime: z.number().int().min(2),
  jogadorIds: z.array(z.string()).min(1),
});

export type DrawInput = z.infer<typeof drawInput>;
