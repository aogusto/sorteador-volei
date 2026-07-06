import type { Player, NovoPlayer, Draw } from "./types";

async function ok<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`Erro ${res.status}`);
  return res.json() as Promise<T>;
}

export function getPlayers(): Promise<Player[]> {
  return fetch("/api/players", { cache: "no-store" }).then((r) => ok<Player[]>(r));
}

export function createPlayer(data: NovoPlayer): Promise<Player> {
  return fetch("/api/players", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => ok<Player>(r));
}

export function updatePlayer(id: string, data: NovoPlayer): Promise<Player> {
  return fetch(`/api/players/${id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => ok<Player>(r));
}

export async function deletePlayer(id: string): Promise<void> {
  const res = await fetch(`/api/players/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Erro ${res.status}`);
}

export function getSorteios(): Promise<Draw[]> {
  return fetch("/api/draws", { cache: "no-store" }).then((r) => ok<Draw[]>(r));
}

export function criarSorteio(data: { tamanhoTime: number; jogadorIds: string[] }): Promise<Draw> {
  return fetch("/api/draws", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => ok<Draw>(r));
}
