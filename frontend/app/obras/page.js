"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Campo, { classeInput } from "@/components/ui/Campo";

function ObrasConteudo() {
  const [obras, setObras] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({ descricao: "", data_inicio: "" });

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const data = await api.get("/api/obras/obras/");
      setObras(data.results ?? data);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function handleCriar(e) {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    try {
      await api.post("/api/obras/obras/", form);
      setMostrarForm(false);
      setForm({ descricao: "", data_inicio: "" });
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-mato-800">Obras</h1>
        <Button
          variante={mostrarForm ? "fantasma" : "primario"}
          icone={mostrarForm ? X : Plus}
          onClick={() => setMostrarForm((v) => !v)}
        >
          {mostrarForm ? "Cancelar" : "Nova obra"}
        </Button>
      </div>

      <p className="mb-4 rounded-md bg-mato-900/5 px-3 py-2 text-sm text-mato-700">
        Gasto de obra não é lançado aqui — é em{" "}
        <a href="/financeiro" className="font-medium text-terra-700 underline">Financeiro</a>, com
        a obra selecionada no lançamento.
      </p>

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      {mostrarForm && (
        <Card className="mb-6">
          <form onSubmit={handleCriar} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Campo label="Descrição">
              <input
                required
                className={classeInput}
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                placeholder="Ex: Cerca de madeira — divisa norte"
              />
            </Campo>
            <Campo label="Data de início">
              <input
                type="date"
                required
                className={classeInput}
                value={form.data_inicio}
                onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
              />
            </Campo>
            <div className="col-span-2">
              <Button variante="primario" type="submit" disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {carregando ? (
        <p className="text-sm text-texto-sutil">Carregando...</p>
      ) : (
        <>
          {/* Celular: cartões. */}
          <div className="space-y-2 sm:hidden">
            {obras.map((o) => (
              <Card key={o.id}>
                <div className="font-medium text-mato-800">{o.descricao}</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-xs text-texto-sutil">Início: {o.data_inicio}</span>
                  <a
                    href={`/financeiro?obra=${o.id}`}
                    className="text-sm font-medium text-terra-700 underline decoration-terra-700/30 underline-offset-2 hover:decoration-terra-700"
                  >
                    Ver no financeiro
                  </a>
                </div>
              </Card>
            ))}
            {obras.length === 0 && (
              <p className="text-sm text-texto-sutil">Nenhuma obra cadastrada.</p>
            )}
          </div>

          {/* Telas maiores: tabela. */}
          <Card className="hidden overflow-x-auto p-0 sm:block">
            <table className="w-full min-w-[400px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-linha bg-mato-900/[0.03] text-left text-texto-sutil">
                  <th className="px-4 py-2.5 font-medium">Descrição</th>
                  <th className="px-4 py-2.5 font-medium">Início</th>
                  <th className="px-4 py-2.5 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {obras.map((o) => (
                  <tr key={o.id} className="border-b border-linha last:border-0">
                    <td className="px-4 py-2.5 font-medium text-mato-800">{o.descricao}</td>
                    <td className="px-4 py-2.5">{o.data_inicio}</td>
                    <td className="px-4 py-2.5">
                      <a
                        href={`/financeiro?obra=${o.id}`}
                        className="text-sm font-medium text-terra-700 underline decoration-terra-700/30 underline-offset-2 hover:decoration-terra-700"
                      >
                        Ver no financeiro
                      </a>
                    </td>
                  </tr>
                ))}
                {obras.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-texto-sutil">
                      Nenhuma obra cadastrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

export default function ObrasPage() {
  return (
    <RequireAuth>
      <ObrasConteudo />
    </RequireAuth>
  );
}
