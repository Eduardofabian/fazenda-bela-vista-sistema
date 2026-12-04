"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Beef,
  Repeat,
  Wallet,
  Construction,
  Tractor,
  Users,
  LogOut,
} from "lucide-react";
import { clearToken } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Início", Icone: Home, exato: true },
  { href: "/animais", label: "Animais", Icone: Beef, grupo: "Rebanho" },
  { href: "/reproducao", label: "Reprodução", Icone: Repeat, grupo: "Rebanho" },
  { href: "/financeiro", label: "Financeiro", Icone: Wallet },
  { href: "/obras", label: "Obras", Icone: Construction },
  { href: "/maquinas", label: "Máquinas", Icone: Tractor },
  { href: "/rh", label: "Funcionários", Icone: Users },
];

function estaAtivo(pathname, link) {
  if (link.exato) return pathname === link.href;
  return pathname.startsWith(link.href);
}

export { LINKS, estaAtivo };

// No mobile a navegação vira a barra fixa embaixo (ver TabBarMobile) — esse
// componente aqui só cuida do desktop. No mobile ele mostra só a faixa com
// o nome da fazenda, pra marcar onde a pessoa está sem ocupar espaço.
export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  function sair() {
    clearToken();
    router.push("/login");
  }

  let grupoAnterior = null;

  return (
    <aside className="flex w-full flex-col bg-mato-800 text-white sm:h-screen sm:w-60 sm:shrink-0">
      <div className="px-4 py-4 sm:py-5">
        <span className="text-base font-semibold tracking-tight">Fazenda Bela Vista</span>
      </div>

      <nav className="hidden sm:flex sm:flex-col sm:gap-0.5 sm:px-3">
        {LINKS.map((link) => {
          const ativo = estaAtivo(pathname, link);
          const mostrarTitulo = link.grupo && link.grupo !== grupoAnterior;
          grupoAnterior = link.grupo ?? grupoAnterior;
          return (
            <div key={link.href} className="contents">
              {mostrarTitulo && (
                <div className="px-3 pt-3 pb-1 text-xs font-medium text-white/50">{link.grupo}</div>
              )}
              <Link
                href={link.href}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  ativo
                    ? "bg-grama-500 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <link.Icone size={17} strokeWidth={2} />
                {link.label}
              </Link>
            </div>
          );
        })}
      </nav>

      <div className="mt-auto hidden px-3 pb-4 sm:block">
        <button
          onClick={sair}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut size={17} strokeWidth={2} />
          Sair
        </button>
      </div>
    </aside>
  );
}
