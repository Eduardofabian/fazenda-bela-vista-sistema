"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      await login(username, password);
      router.push("/");
    } catch (err) {
      setErro(err.message || "Falha no login.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-mato-900">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg border border-linha bg-papel p-8"
      >
        <h1 className="mb-1 text-xl font-semibold text-mato-800">Fazenda Bela Vista</h1>
        <p className="mb-6 text-sm text-texto-sutil">Painel administrativo</p>

        <label className="mb-1 block text-sm font-medium text-mato-700">Usuário</label>
        <input
          className="mb-4 w-full rounded-md border border-linha px-3 py-2 text-sm focus:border-mato-600 focus:outline-none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
        />

        <label className="mb-1 block text-sm font-medium text-mato-700">Senha</label>
        <input
          type="password"
          className="mb-4 w-full rounded-md border border-linha px-3 py-2 text-sm focus:border-mato-600 focus:outline-none"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {erro && <p className="mb-4 text-sm text-alerta-600">{erro}</p>}

        <button
          type="submit"
          disabled={carregando}
          className="w-full rounded-md bg-grama-500 px-3 py-2 text-sm font-medium text-white hover:bg-grama-600 disabled:opacity-50"
        >
          {carregando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}
