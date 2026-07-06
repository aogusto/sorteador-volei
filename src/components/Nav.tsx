"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Sorteio" },
  { href: "/jogadores", label: "Jogadores" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-10 border-b border-sand-line bg-sand/80 backdrop-blur">
      <div className="mx-auto flex max-w-[40rem] items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="rounded font-display text-base font-extrabold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 sm:text-lg"
        >
          <span aria-hidden="true">🏐</span> Sorteador de Duplas
        </Link>
        <nav aria-label="Navegação principal" className="flex gap-5 text-sm font-semibold">
          {LINKS.map(({ href, label }) => {
            const ativo = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={
                  "rounded pb-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 " +
                  (ativo
                    ? "border-b-2 border-sun text-ink"
                    : "border-b-2 border-transparent text-ink-soft hover:text-ink")
                }
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default Nav;
