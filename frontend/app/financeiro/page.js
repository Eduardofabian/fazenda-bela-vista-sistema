"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import CampoValor from "@/components/CampoValor";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Campo, { classeInput } from "@/components/ui/Campo";

const TIPO_OPCOES = ["RECEITA", "DESPESA"];

// Nem toda categoria faz sentido nos dois tipos — não tem como ter
// "receita" de gasolina ou de obra. Por isso a lista de categorias no
// formulário depende do tipo escolhido (RECEITA ou DESPESA).
const CATEGORIAS_RECEITA = [
  "VENDA_GADO",
  "VENDA_MAQUINA_VEICULO",
  "ARRENDAMENTO_RECEBIDO",
  "OUTROS",
];
const CATEGORIAS_DESPESA = [
  "DIESEL",
  "DIESEL_TRATORES",
  "DIESEL_CAMIONETES",
  "GASOLINA",
  "MANUTENCAO_MAQUINA",
  "PECAS_OFICINA",
  "INSUMOS_GADO",
  "INSUMO_SAL",
  "INSUMO_VACINAS",
  "ALIMENTACAO",
  "CERCAS_OBRAS",
  "OBRAS_CONSTRUCAO",
  "SERRARIA_MADEIRA",
  "SALARIO",
  "ADIANTAMENTO",
  "FGTS_INSS",
  "INTERNET_ENERGIA",
  "CONTABILIDADE_IMPOSTOS",
  "NOTAS_FISCAIS",
  "COMPRA_GADO",
  "OUTROS",
];
// Lista completa — usada só no filtro da listagem (lá faz sentido ver
// lançamentos antigos de qualquer categoria, independente do tipo).
const CATEGORIA_OPCOES = [...new Set([...CATEGORIAS_RECEITA, ...CATEGORIAS_DESPESA])];

function categoriasDoTipo(tipo) {
  return tipo === "RECEITA" ? CATEGORIAS_RECEITA : CATEGORIAS_DESPESA;
}

// Categorias de venda — nelas "Fornecedor" não faz sentido (quem recebe o
// dinheiro é a fazenda, não quem paga), e "Obra" nunca se aplica.
const CATEGORIAS_VENDA = ["VENDA_GADO", "VENDA_MAQUINA_VEICULO"];

function rotuloContraparte(categoria) {
  if (categoria === "VENDA_GADO") return "Frigorífico";
  if (categoria === "VENDA_MAQUINA_VEICULO") return "Comprador (pessoa ou empresa)";
  return "Fornecedor";
}
const FORMA_PAGAMENTO_OPCOES = [
  "DINHEIRO",
  "PIX",
  "TRANSFERENCIA",
  "BOLETO",
  "CARTAO",
  "CHEQUE",
  "OUTROS",
];

function LancamentosConteudo() {
  const searchParams = useSearchParams();
  const obraDaUrl = searchParams.get("obra") || "";

  const [lancamentos, setLancamentos] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [obras, setObras] = useState([]);
  const [animaisAtivos, setAnimaisAtivos] = useState([]);
  const [animaisSelecionados, setAnimaisSelecionados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  // Vindo do link "ver gastos dessa obra" em /obras — filtra direto, sem
  // aparecer como dropdown (é um link de atalho, não um filtro de tela).
  const [filtroObra] = useState(obraDaUrl);

  const [form, setForm] = useState({
    data: "",
    categoria: "OUTROS",
    tipo: "DESPESA",
    descricao: "",
    fornecedor: "",
    valor: "",
    forma_pagamento: "",
    maquina: "",
    obra: "",
  });

  // Fechamento (relatório consolidado)
  const [fechInicio, setFechInicio] = useState("");
  const [fechFim, setFechFim] = useState("");
  const [fechamento, setFechamento] = useState(null);
  const [fechErro, setFechErro] = useState("");

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const params = new URLSearchParams();
      if (filtroTipo) params.set("tipo", filtroTipo);
      if (filtroCategoria) params.set("categoria", filtroCategoria);
      if (filtroObra) params.set("obra", filtroObra);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const data = await api.get(`/api/financeiro/lancamentos/${qs}`);
      setLancamentos(data.results ?? data);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarOpcoes() {
    try {
      const [m, o, a] = await Promise.all([
        api.get("/api/maquinas/maquinas/"),
        api.get("/api/obras/obras/"),
        api.get("/api/rebanho/animais/"),
      ]);
      setMaquinas(m.results ?? m);
      setObras(o.results ?? o);
      const animais = a.results ?? a;
      setAnimaisAtivos(animais.filter((an) => an.status === "ATIVO"));
    } catch (err) {
      // não trava a tela principal por isso — só os selects ficam vazios
      console.error(err);
    }
  }

  useEffect(() => {
    carregarOpcoes();
  }, []);

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroTipo, filtroCategoria, filtroObra]);

  function alternarAnimalSelecionado(id) {
    setAnimaisSelecionados((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]
    );
  }

  async function handleCriar(e) {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    try {
      const payload = {
        ...form,
        maquina: form.maquina || null,
        obra: form.obra || null,
        forma_pagamento: form.forma_pagamento || "",
        animais_vendidos: form.categoria === "VENDA_GADO" ? animaisSelecionados : [],
      };
      await api.post("/api/financeiro/lancamentos/", payload);
      setMostrarForm(false);
      setForm({ ...form, descricao: "", fornecedor: "", valor: "" });
      setAnimaisSelecionados([]);
      await Promise.all([carregar(), carregarOpcoes()]);
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  async function handleFechamento(e) {
    e.preventDefault();
    setFechErro("");
    setFechamento(null);
    try {
      const data = await api.get(
        `/api/financeiro/lancamentos/fechamento/?inicio=${fechInicio}&fim=${fechFim}`
      );
      setFechamento(data);
    } catch (err) {
      setFechErro(err.message);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-mato-800">Financeiro — Lançamentos</h1>
        <Button
          variante={mostrarForm ? "fantasma" : "primario"}
          icone={mostrarForm ? X : Plus}
          onClick={() => setMostrarForm((v) => !v)}
        >
          {mostrarForm ? "Cancelar" : "Novo lançamento"}
        </Button>
      </div>

      {filtroObra && (
        <p className="mb-4 rounded-md bg-terra-600/10 px-3 py-2 text-sm text-terra-700">
          Mostrando só os gastos da obra selecionada.{" "}
          <a href="/financeiro" className="underline">Ver todos os lançamentos</a>
        </p>
      )}

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      {mostrarForm && (
        <Card className="mb-6">
          <form onSubmit={handleCriar} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            <Campo label="Data">
              <input
                type="date"
                required
                className={classeInput}
                value={form.data}
                onChange={(e) => setForm({ ...form, data: e.target.value })}
              />
            </Campo>
            <Campo label="Tipo">
              <select
                className={classeInput}
                value={form.tipo}
                onChange={(e) => {
                  const novoTipo = e.target.value;
                  const opcoesValidas = categoriasDoTipo(novoTipo);
                  const novaCategoria = opcoesValidas.includes(form.categoria)
                    ? form.categoria
                    : // Se a categoria atual não existe no tipo novo (ex: veio de
                      // "Diesel" e trocou pra Receita), volta pra uma válida.
                      opcoesValidas[0];
                  setForm({
                    ...form,
                    tipo: novoTipo,
                    categoria: novaCategoria,
                    obra: CATEGORIAS_VENDA.includes(novaCategoria) ? "" : form.obra,
                    maquina: novaCategoria === "VENDA_GADO" ? "" : form.maquina,
                  });
                  if (novaCategoria !== "VENDA_GADO") setAnimaisSelecionados([]);
                }}
              >
                {TIPO_OPCOES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Categoria">
              <select
                className={classeInput}
                value={form.categoria}
                onChange={(e) => {
                  const novaCategoria = e.target.value;
                  // Obra não se aplica em nenhuma venda; máquina só não se
                  // aplica na venda de gado. Limpa pra não mandar um vínculo
                  // escondido (campo que sumiu da tela) sem querer.
                  setForm({
                    ...form,
                    categoria: novaCategoria,
                    obra: CATEGORIAS_VENDA.includes(novaCategoria) ? "" : form.obra,
                    maquina: novaCategoria === "VENDA_GADO" ? "" : form.maquina,
                  });
                  if (novaCategoria !== "VENDA_GADO") setAnimaisSelecionados([]);
                }}
              >
                {categoriasDoTipo(form.tipo).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Campo>
            <div className="col-span-2">
              <Campo label="Descrição">
                <input
                  required
                  className={classeInput}
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                />
              </Campo>
            </div>
            <Campo label="Valor">
              <CampoValor
                required
                value={form.valor}
                onChange={(valor) => setForm({ ...form, valor })}
              />
            </Campo>
            <Campo label={rotuloContraparte(form.categoria)}>
              <input
                className={classeInput}
                value={form.fornecedor}
                onChange={(e) => setForm({ ...form, fornecedor: e.target.value })}
              />
            </Campo>
            <Campo label="Forma de pagamento">
              <select
                className={classeInput}
                value={form.forma_pagamento}
                onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })}
              >
                <option value="">—</option>
                {FORMA_PAGAMENTO_OPCOES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </Campo>
            {form.categoria !== "VENDA_GADO" && (
              <Campo
                label={
                  form.categoria === "VENDA_MAQUINA_VEICULO"
                    ? "Máquina/veículo vendido"
                    : "Máquina (opcional)"
                }
              >
                <select
                  className={classeInput}
                  value={form.maquina}
                  onChange={(e) => setForm({ ...form, maquina: e.target.value })}
                >
                  <option value="">—</option>
                  {maquinas
                    .filter((m) => m.status !== "VENDIDA" || String(m.id) === String(form.maquina))
                    .map((m) => (
                      <option key={m.id} value={m.id}>{m.nome}</option>
                    ))}
                </select>
              </Campo>
            )}
            {!CATEGORIAS_VENDA.includes(form.categoria) && (
              <Campo label="Obra (opcional — só categoria Cercas/Obras)">
                <select
                  className={classeInput}
                  value={form.obra}
                  onChange={(e) => setForm({ ...form, obra: e.target.value })}
                >
                  <option value="">—</option>
                  {obras.map((o) => (
                    <option key={o.id} value={o.id}>{o.descricao}</option>
                  ))}
                </select>
              </Campo>
            )}

            {form.categoria === "VENDA_GADO" && (
              <div className="sm:col-span-2 md:col-span-3">
                <label className="mb-1 block text-xs font-medium text-mato-700">
                  Animais vendidos ({animaisSelecionados.length} selecionado
                  {animaisSelecionados.length === 1 ? "" : "s"})
                </label>
                <p className="mb-2 text-xs text-texto-sutil">
                  Marca todos os animais desse lote — ao salvar, eles saem do rebanho ativo
                  automaticamente.
                </p>
                <div className="max-h-48 overflow-y-auto rounded-md border border-linha p-2">
                  {animaisAtivos.length === 0 ? (
                    <p className="px-1 py-1 text-sm text-texto-sutil">
                      Nenhum animal ativo encontrado.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:grid-cols-4">
                      {animaisAtivos.map((a) => (
                        <label
                          key={a.id}
                          className="flex items-center gap-1.5 rounded px-1.5 py-1 text-sm hover:bg-mato-900/5"
                        >
                          <input
                            type="checkbox"
                            checked={animaisSelecionados.includes(a.id)}
                            onChange={() => alternarAnimalSelecionado(a.id)}
                          />
                          <span>
                            {a.numero_brinco || "S/N"} ({a.categoria})
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="sm:col-span-2 md:col-span-3">
              <Button variante="primario" type="submit" disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          className={classeInput + " w-auto"}
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        >
          <option value="">Todos os tipos</option>
          {TIPO_OPCOES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className={classeInput + " w-auto"}
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {CATEGORIA_OPCOES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {carregando ? (
        <p className="text-sm text-texto-sutil">Carregando...</p>
      ) : (
        <>
          {/* Celular: cada lançamento como cartão. */}
          <div className="space-y-2 sm:hidden">
            {lancamentos.map((l) => (
              <Card key={l.id}>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-mato-800">{l.descricao}</span>
                  <span
                    className={`text-sm font-medium ${l.tipo === "RECEITA" ? "text-grama-600" : "text-alerta-600"}`}
                  >
                    R$ {l.valor}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-texto-sutil">
                  <span>{l.data}</span>
                  <span>{l.categoria}</span>
                  {l.forma_pagamento && <span>{l.forma_pagamento}</span>}
                </div>
              </Card>
            ))}
            {lancamentos.length === 0 && (
              <p className="text-sm text-texto-sutil">Nenhum lançamento encontrado.</p>
            )}
          </div>

          {/* Telas maiores: tabela de verdade. */}
          <Card className="hidden overflow-x-auto p-0 sm:block">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-linha bg-mato-900/[0.03] text-left text-texto-sutil">
                  <th className="px-4 py-2.5 font-medium">Data</th>
                  <th className="px-4 py-2.5 font-medium">Tipo</th>
                  <th className="px-4 py-2.5 font-medium">Categoria</th>
                  <th className="px-4 py-2.5 font-medium">Descrição</th>
                  <th className="px-4 py-2.5 font-medium">Valor</th>
                  <th className="px-4 py-2.5 font-medium">Forma</th>
                </tr>
              </thead>
              <tbody>
                {lancamentos.map((l) => (
                  <tr key={l.id} className="border-b border-linha last:border-0">
                    <td className="px-4 py-2.5">{l.data}</td>
                    <td className="px-4 py-2.5">{l.tipo}</td>
                    <td className="px-4 py-2.5">{l.categoria}</td>
                    <td className="px-4 py-2.5">{l.descricao}</td>
                    <td
                      className={`px-4 py-2.5 font-medium ${l.tipo === "RECEITA" ? "text-grama-600" : "text-alerta-600"}`}
                    >
                      R$ {l.valor}
                    </td>
                    <td className="px-4 py-2.5 text-texto-sutil">{l.forma_pagamento}</td>
                  </tr>
                ))}
                {lancamentos.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-texto-sutil">
                      Nenhum lançamento encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <Card className="mt-10">
        <h2 className="mb-3 text-sm font-semibold text-mato-800">
          Fechamento (soma por tipo/categoria num período)
        </h2>
        <form onSubmit={handleFechamento} className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-mato-700">Início</label>
            <input
              type="date"
              required
              className={classeInput}
              value={fechInicio}
              onChange={(e) => setFechInicio(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-mato-700">Fim</label>
            <input
              type="date"
              required
              className={classeInput}
              value={fechFim}
              onChange={(e) => setFechFim(e.target.value)}
            />
          </div>
          <Button variante="secundario" type="submit">
            Calcular
          </Button>
        </form>

        {fechErro && <p className="text-sm text-alerta-600">{fechErro}</p>}

        {fechamento && (
          <>
            {/* Celular: cada total como linha de cartão. */}
            <div className="space-y-1 sm:hidden">
              {fechamento.map((row, i) => (
                <div
                  key={i}
                  className="flex items-baseline justify-between border-b border-linha py-1 text-sm last:border-0"
                >
                  <span className="text-mato-700">
                    {row.tipo} — {row.categoria}
                  </span>
                  <span className="font-medium text-mato-800">R$ {row.total}</span>
                </div>
              ))}
              {fechamento.length === 0 && (
                <p className="py-2 text-sm text-texto-sutil">Nenhum lançamento nesse período.</p>
              )}
            </div>

            {/* Telas maiores: tabela de verdade. */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[400px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-linha text-left text-texto-sutil">
                    <th className="py-1 pr-4">Tipo</th>
                    <th className="py-1 pr-4">Categoria</th>
                    <th className="py-1 pr-4">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {fechamento.map((row, i) => (
                    <tr key={i} className="border-b border-linha last:border-0">
                      <td className="py-1 pr-4">{row.tipo}</td>
                      <td className="py-1 pr-4">{row.categoria}</td>
                      <td className="py-1 pr-4 font-medium text-mato-800">R$ {row.total}</td>
                    </tr>
                  ))}
                  {fechamento.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-2 text-texto-sutil">
                        Nenhum lançamento nesse período.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

export default function FinanceiroPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<p className="text-sm text-texto-sutil">Carregando...</p>}>
        <LancamentosConteudo />
      </Suspense>
    </RequireAuth>
  );
}
