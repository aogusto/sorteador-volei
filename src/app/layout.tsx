import type { Metadata } from "next";
import { Archivo, Plus_Jakarta_Sans } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sorteador de Duplas",
  description: "Sorteia times equilibrados de vôlei de areia",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jakarta.variable}`}>
      <body className="min-h-screen font-body text-ink antialiased">
        <Nav />
        <main className="mx-auto max-w-[40rem] px-4 py-8 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
