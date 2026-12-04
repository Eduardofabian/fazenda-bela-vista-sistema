"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/api";
import Sidebar from "./Sidebar";
import TabBarMobile from "./TabBarMobile";

// Guarda simples de autenticação pras páginas do painel (tudo menos /login).
// Não é segurança de verdade (token no localStorage, checagem só no client) —
// a segurança real é a API exigir o token em toda chamada. Isso aqui só evita
// mostrar a tela vazia antes de redirecionar.
export default function RequireAuth({ children }) {
  const router = useRouter();
  const [verificado, setVerificado] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
    } else {
      setVerificado(true);
    }
  }, [router]);

  if (!verificado) return null;

  return (
    // Mobile: faixa com o nome no topo + barra de navegação fixa embaixo
    // (TabBarMobile). Desktop: sidebar fixa à esquerda com tudo junto.
    // pb-20 no <main> dá espaço pra barra fixa não cobrir o fim do conteúdo.
    // min-w-0 no <main> evita que ele cresça pra caber tabelas largas — por
    // padrão um item flex tem min-width:auto (baseado no conteúdo), não 0.
    <div className="flex min-h-screen flex-col sm:flex-row">
      <Sidebar />
      <main className="mx-auto w-full min-w-0 max-w-5xl p-4 pb-20 sm:p-6">{children}</main>
      <TabBarMobile />
    </div>
  );
}
