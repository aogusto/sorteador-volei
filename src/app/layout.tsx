import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sorteador de Duplas",
  description: "Sorteia times equilibrados de vôlei de areia",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <nav className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-2xl gap-6 px-4 py-3">
            <Link href="/" className="font-semibold hover:text-sky-600">
              Sorteio
            </Link>
            <Link href="/jogadores" className="font-semibold hover:text-sky-600">
              Jogadores
            </Link>
          </div>
        </nav>
        <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
