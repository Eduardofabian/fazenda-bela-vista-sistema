"use client";

import { useEffect, useState } from "react";
import { Plus, X, CalendarCheck } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Campo, { classeInput } from "@/components/ui/Campo";

function RhConteudo() {
  const [funcionarios, setFuncionarios] = useState([]);
  const [dias, setDias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [filtroFuncionario, setFiltroFuncionario] = useState("");

  // Formulário: funcionário novo
  const [mostrarFormFuncionario, setMostrarFormFuncionario] = useState(false);
  const [salvandoFuncionario, setSalvandoFuncionario] = useState(false);
  const [formFuncionario, setFormFuncionario] = useState({
    nome: "",
    funcao: "",
    data_admissao: "",
  });

  // Formulário: dia trabalhado
  const [mostrarFormDia, setMostrarFormDia] = useState(false);
  const [salvandoDia, setSalvandoDia] = useState(false);
  const [erroDia, setErroDia] = useState("");
  const [formDia, setFormDia] = useState({
    funcionario: "",
    data: "",
    trabalhou: true,
  });

  async function carregarFuncionarios() {
    const data = await api.get("/api/rh/funcionarios/");
    setFuncionarios(data.results ?? data);
  }

  async function carregarDias() {
    const qs = filtroFuncionario ? `?funcionario=${filtroFuncionario}` : "";
    const data = await api.get(`/api/rh/dias-trabalhados/${qs}`);
    setDias(data.results ?? data);
  }

  async function carregarTudo() {
    setCarregando(true);
    setErro("");
    try {
      await Promise.all([carregarFuncionarios(), carregarDias()]);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarTudo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    carregarDias().catch((err) => setErro(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroFuncionario]);

  async function handleCriarFuncionario(e) {
    e.preventDefault();
    setSalvandoFuncionario(true);
    setErro("");
    try {
      await api.post("/api/rh/funcionarios/", formFuncionario);
      setMostrarFormFuncionario(false);
      setFormFuncionario({ nome: "", funcao: "", data_admissao: "" });
      await carregarFuncionarios();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvandoFuncionario(false);
    }
  }

  async function handleCriarDia(e) {
    e.preventDefault();
    setSalvandoDia(true);
    setErroDia("");
    try {
      await api.post("/api/rh/dias-trabalhados/", formDia);
      setMostrarFormDia(false);
      setFormDia({ funcionario: formDia.funcionario, data: "", trabalhou: true });
      await carregarDias();
    } catch (err) {
      // erro específico: dia duplicado (UniqueConstraint) — a API devolve
      // isso como erro não-de-campo; mostramos a mensagem real da API, não
      // um texto genérico.
      setErroDia(err.message);
    } finally {
      setSalvandoDia(false);
    }
  }

  function nomeFuncionario(id) {
    const f = funcionarios.find((x) => String(x.id) === String(id));
    return f ? f.nome : `#${id}`;
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-mato-800">Funcionários</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            variante="secundario"
            icone={mostrarFormDia ? X : CalendarCheck}
            onClick={() => setMostrarFormDia((v) => !v)}
          >
            {mostrarFormDia ? "Cancelar" : "Dia trabalhado"}
          </Button>
          <Button
            variante={mostrarFormFuncionario ? "fantasma" : "primario"}
            icone={mostrarFormFuncionario ? X : Plus}
            onClick={() => setMostrarFormFuncionario((v) => !v)}
          >
            {mostrarFormFuncionario ? "Cancelar" : "Novo funcionário"}
          </Button>
        </div>
      </div>

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      {mostrarFormFuncionario && (
        <Card className="mb-6">
          <form onSubmit={handleCriarFuncionario} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Campo label="Nome">
              <input
                required
                className={classeInput}
                value={formFuncionario.nome}
                onChange={(e) => setFormFuncionario({ ...formFuncionario, nome: e.target.value })}
              />
            </Campo>
            <Campo label="Função">
              <input
                required
                className={classeInput}
                value={formFuncionario.funcao}
                onChange={(e) => setFormFuncionario({ ...formFuncionario, funcao: e.target.value })}
              />
            </Campo>
            <Campo label="Data de admissão">
              <input
                type="date"
                required
                className={classeInput}
                value={formFuncionario.data_admissao}
                onChange={(e) =>
                  setFormFuncionario({ ...formFuncionario, data_admissao: e.target.value })
                }
              />
            </Campo>
            <div className="sm:col-span-3">
              <Button variante="primario" type="submit" disabled={salvandoFuncionario}>
                {salvandoFuncionario ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {mostrarFormDia && (
        <Card className="mb-6">
          <form onSubmit={handleCriarDia} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {erroDia && (
              <p className="sm:col-span-3 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">
                {erroDia}
              </p>
            )}
            <Campo label="Funcionário">
              <select
                required
                className={classeInput}
                value={formDia.funcionario}
                onChange={(e) => setFormDia({ ...formDia, funcionario: e.target.value })}
              >
                <option value="">—</option>
                {funcionarios.map((f) => (
                  <option key={f.id} value={f.id}>{f.nome}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Data">
              <input
                type="date"
                required
                className={classeInput}
                value={formDia.data}
                onChange={(e) => setFormDia({ ...formDia, data: e.target.value })}
              />
            </Campo>
            <Campo label="Trabalhou?">
              <select
                className={classeInput}
                value={formDia.trabalhou ? "sim" : "nao"}
                onChange={(e) => setFormDia({ ...formDia, trabalhou: e.target.value === "sim" })}
              >
                <option value="sim">Sim</option>
                <option value="nao">Não (faltou)</option>
              </select>
            </Campo>
            <div className="sm:col-span-3">
              <Button variante="primario" type="submit" disabled={salvandoDia}>
                {salvandoDia ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {carregando ? (
        <p className="text-sm text-texto-sutil">Carregando...</p>
      ) : (
        <>
          <h2 className="mb-2 text-sm font-semibold text-mato-800">Funcionários cadastrados</h2>

          {/* Celular: cartões. */}
          <div className="mb-8 space-y-2 sm:hidden">
            {funcionarios.map((f) => (
              <Card key={f.id}>
                <div className="font-medium text-mato-800">{f.nome}</div>
                <div className="mt-0.5 text-xs text-texto-sutil">
                  {f.funcao}
                  {f.data_admissao ? ` — desde ${f.data_admissao}` : ""}
                </div>
              </Card>
            ))}
            {funcionarios.length === 0 && (
              <p className="text-sm text-texto-sutil">Nenhum funcionário cadastrado.</p>
            )}
          </div>

          {/* Telas maiores: tabela. */}
          <Card className="mb-8 hidden overflow-x-auto p-0 sm:block">
            <table className="w-full min-w-[400px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-linha bg-mato-900/[0.03] text-left text-texto-sutil">
                  <th className="px-4 py-2.5 font-medium">Nome</th>
                  <th className="px-4 py-2.5 font-medium">Função</th>
                  <th className="px-4 py-2.5 font-medium">Admissão</th>
                </tr>
              </thead>
              <tbody>
                {funcionarios.map((f) => (
                  <tr key={f.id} className="border-b border-linha last:border-0">
                    <td className="px-4 py-2.5 font-medium text-mato-800">{f.nome}</td>
                    <td className="px-4 py-2.5">{f.funcao}</td>
                    <td className="px-4 py-2.5">{f.data_admissao || "—"}</td>
                  </tr>
                ))}
                {funcionarios.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-texto-sutil">
                      Nenhum funcionário cadastrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-mato-800">Dias trabalhados</h2>
            <select
              className={classeInput + " w-auto"}
              value={filtroFuncionario}
              onChange={(e) => setFiltroFuncionario(e.target.value)}
            >
              <option value="">Todos os funcionários</option>
              {funcionarios.map((f) => (
                <option key={f.id} value={f.id}>{f.nome}</option>
              ))}
            </select>
          </div>
          {/* Celular: cartões. */}
          <div className="space-y-2 sm:hidden">
            {dias.map((d) => (
              <Card key={d.id} className="flex items-baseline justify-between">
                <div>
                  <div className="font-medium text-mato-800">{nomeFuncionario(d.funcionario)}</div>
                  <div className="text-xs text-texto-sutil">{d.data}</div>
                </div>
                <Badge tom={d.trabalhou ? "sucesso" : "atencao"}>
                  {d.trabalhou ? "Trabalhou" : "Faltou"}
                </Badge>
              </Card>
            ))}
            {dias.length === 0 && (
              <p className="text-sm text-texto-sutil">Nenhum dia registrado.</p>
            )}
          </div>

          {/* Telas maiores: tabela. */}
          <Card className="hidden overflow-x-auto p-0 sm:block">
            <table className="w-full min-w-[400px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-linha bg-mato-900/[0.03] text-left text-texto-sutil">
                  <th className="px-4 py-2.5 font-medium">Funcionário</th>
                  <th className="px-4 py-2.5 font-medium">Data</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {dias.map((d) => (
                  <tr key={d.id} className="border-b border-linha last:border-0">
                    <td className="px-4 py-2.5">{nomeFuncionario(d.funcionario)}</td>
                    <td className="px-4 py-2.5">{d.data}</td>
                    <td className="px-4 py-2.5">
                      <Badge tom={d.trabalhou ? "sucesso" : "atencao"}>
                        {d.trabalhou ? "Trabalhou" : "Faltou"}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {dias.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-texto-sutil">
                      Nenhum dia registrado.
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

export default function RhPage() {
  return (
    <RequireAuth>
      <RhConteudo />
    </RequireAuth>
  );
}
