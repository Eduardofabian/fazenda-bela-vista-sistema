"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MoreHorizontal, X, LogOut } from "lucide-react";
import { clearToken } from "@/lib/api";
import { LINKS, estaAtivo } from "./Sidebar";

// As 3 seções mais usadas no dia a dia ganham aba fixa; o resto (incluindo
// Sair) mora atrás de "Mais" — 5 abas é o limite antes de ficar apertado
// num celular comum, e Reprodução/Obras/Máquinas/Funcionários são consultados
// bem menos que Início/Animais/Financeiro.
const ABAS_FIXAS = ["/", "/animais", "/financeiro"];

export default function TabBarMobile() {
  const pathname = usePathname();
  const router = useRouter();
  const [maisAberto, setMaisAberto] = useState(false);

  const fixas = LINKS.filter((l) => ABAS_FIXAS.includes(l.href));
  const resto = LINKS.filter((l) => !ABAS_FIXAS.includes(l.href));
  const algumDoRestoAtivo = resto.some((l) => estaAtivo(pathname, l));

  function sair() {
    clearToken();
    router.push("/login");
  }

  return (
    <>
      {maisAberto && (
        <div className="fixed inset-0 z-40 sm:hidden" role="dialog" aria-modal="true">
          <button
            aria-label="Fechar"
            className="absolute inset-0 bg-mato-900/40"
            onClick={() => setMaisAberto(false)}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-xl bg-papel p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-mato-800">Mais opções</span>
              <button
                aria-label="Fechar"
                onClick={() => setMaisAberto(false)}
                className="rounded-md p-1 text-texto-sutil hover:bg-mato-900/5"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>
            <div className="space-y-0.5">
              {resto.map((link) => {
                const ativo = estaAtivo(pathname, link);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMaisAberto(false)}
                    className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium ${
                      ativo ? "bg-grama-500/10 text-grama-700" : "text-mato-700 hover:bg-mato-900/5"
                    }`}
                  >
                    <link.Icone size={18} strokeWidth={2} />
                    {link.label}
                  </Link>
                );
              })}
              <button
                onClick={sair}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-alerta-700 hover:bg-alerta-600/5"
              >
                <LogOut size={18} strokeWidth={2} />
                Sair
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-mato-900/10 bg-papel pb-[env(safe-area-inset-bottom)] sm:hidden">
        {fixas.map((link) => {
          const ativo = estaAtivo(pathname, link);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
                ativo ? "text-grama-600" : "text-texto-sutil"
              }`}
            >
              <link.Icone size={20} strokeWidth={ativo ? 2.25 : 2} />
              {link.label}
            </Link>
          );
        })}
        <button
          onClick={() => setMaisAberto(true)}
          className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
            algumDoRestoAtivo ? "text-grama-600" : "text-texto-sutil"
          }`}
        >
          <MoreHorizontal size={20} strokeWidth={algumDoRestoAtivo ? 2.25 : 2} />
          Mais
        </button>
      </nav>
    </>
  );
}
