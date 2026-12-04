"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Baby } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import StatTile from "@/components/ui/StatTile";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import WidgetTempo from "@/components/WidgetTempo";

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const PERIODOS_GASTO = [
  { chave: "mes", rotulo: "Mês" },
  { chave: "ano", rotulo: "Ano" },
  { chave: "geral", rotulo: "Geral" },
];

function RotuloAnimal(a) {
  return `${a.numero_brinco || "S/N"} (${a.categoria})`;
}

function DashboardConteudo() {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [totalAtivos, setTotalAtivos] = useState(0);
  const [ciclosAtrasados, setCiclosAtrasados] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [periodoGasto, setPeriodoGasto] = useState("mes");
  const [vacasPorId, setVacasPorId] = useState({});
  const [partosRecentes, setPartosRecentes] = useState([]);

  useEffect(() => {
    async function carregar() {
      try {
        const [dadosAnimais, dadosCiclos, dadosLancamentos, dadosPartos] = await Promise.all([
          api.get("/api/rebanho/animais/"),
          api.get("/api/rebanho/ciclos-reprodutivos/"),
          api.get("/api/financeiro/lancamentos/"),
          api.get("/api/rebanho/eventos-vida/?tipo=NASCIMENTO"),
        ]);
        const animais = dadosAnimais.results ?? dadosAnimais;
        const ciclos = dadosCiclos.results ?? dadosCiclos;
        const lancamentos = dadosLancamentos.results ?? dadosLancamentos;
        const partos = dadosPartos.results ?? dadosPartos;

        setTotalAtivos(animais.filter((a) => a.status === "ATIVO").length);
        setVacasPorId(Object.fromEntries(animais.map((a) => [a.id, a])));
        setCiclosAtrasados(ciclos.filter((c) => c.atrasada));
        setPartosRecentes(
          [...partos]
            .sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))
            .slice(0, 5)
        );

        setLancamentos(lancamentos);
      } catch (err) {
        setErro(err.message);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  const gastoPeriodo = useMemo(() => {
    const mesAtual = hojeISO().slice(0, 7); // "AAAA-MM"
    const anoAtual = hojeISO().slice(0, 4); // "AAAA"
    return lancamentos
      .filter((l) => {
        if (l.tipo !== "DESPESA") return false;
        const data = l.data || "";
        if (periodoGasto === "mes") return data.startsWith(mesAtual);
        if (periodoGasto === "ano") return data.startsWith(anoAtual);
        return true; // geral
      })
      .reduce((soma, l) => soma + Number(l.valor || 0), 0);
  }, [lancamentos, periodoGasto]);

  const rotuloGasto = {
    mes: "Gasto lançado este mês",
    ano: "Gasto lançado este ano",
    geral: "Gasto total lançado",
  }[periodoGasto];

  // "Resultado financeiro do ano" — inspirado no painel do ortuagro
  // (Receita bruta / Despesas / Resultado líquido / Margem), mas só com o
  // que já existe hoje: soma de Lancamento por tipo no ano corrente. Não dá
  // pra fazer o "Resultado do ciclo" completo deles (custo do gado vendido,
  // patrimônio em rebanho) sem a TAREFA03 — ver docs/tarefas.
  const resultadoAno = useMemo(() => {
    const anoAtual = hojeISO().slice(0, 4);
    const doAno = lancamentos.filter((l) => (l.data || "").startsWith(anoAtual));
    const receita = doAno
      .filter((l) => l.tipo === "RECEITA")
      .reduce((soma, l) => soma + Number(l.valor || 0), 0);
    const despesa = doAno
      .filter((l) => l.tipo === "DESPESA")
      .reduce((soma, l) => soma + Number(l.valor || 0), 0);
    const liquido = receita - despesa;
    const margem = receita > 0 ? (liquido / receita) * 100 : 0;
    return { receita, despesa, liquido, margem };
  }, [lancamentos]);

  if (carregando) {
    return <p className="text-sm text-texto-sutil">Carregando...</p>;
  }

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-mato-800">Início</h1>
      <p className="mb-5 text-sm text-texto-sutil">Resumo de hoje, {hojeISO().split("-").reverse().join("/")}.</p>

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile valor={totalAtivos} rotulo="Animais ativos no rebanho" tom="mato" href="/animais" />
        <StatTile
          valor={ciclosAtrasados.length}
          rotulo="Vacas atrasadas pra parir"
          tom={ciclosAtrasados.length > 0 ? "alerta" : "mato"}
          href="/reproducao"
        />
        <div className="col-span-2 rounded-lg border border-linha bg-papel p-4 transition-colors hover:border-mato-600 sm:col-span-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <a href="/financeiro" className="text-3xl font-semibold tabular-nums text-terra-700">
              {gastoPeriodo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </a>
            <span className="text-sm text-texto-sutil">{rotuloGasto}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-md border border-linha p-1">
            {PERIODOS_GASTO.map((p) => (
              <button
                key={p.chave}
                type="button"
                onClick={() => setPeriodoGasto(p.chave)}
                className={`whitespace-nowrap rounded px-1 py-1.5 text-center text-xs font-medium transition-colors ${
                  periodoGasto === p.chave
                    ? "bg-mato-800 text-white"
                    : "text-texto-sutil hover:bg-mato-900/5"
                }`}
              >
                {p.rotulo}
              </button>
            ))}
          </div>
        </div>
      </div>

      <h2 className="mt-8 mb-3 text-sm font-semibold text-mato-800">Resultado do ano e tempo</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <a href="/financeiro" className="mb-3 block text-sm font-medium text-mato-800 hover:underline">
            Resultado financeiro de {hojeISO().slice(0, 4)}
          </a>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-lg font-semibold tabular-nums text-mato-700">
                {formatarMoeda(resultadoAno.receita)}
              </div>
              <div className="text-xs text-texto-sutil">Receita bruta</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-alerta-600">
                {formatarMoeda(resultadoAno.despesa)}
              </div>
              <div className="text-xs text-texto-sutil">Despesas</div>
            </div>
            <div>
              <div
                className={`text-lg font-semibold tabular-nums ${
                  resultadoAno.liquido >= 0 ? "text-mato-700" : "text-alerta-600"
                }`}
              >
                {formatarMoeda(resultadoAno.liquido)}
              </div>
              <div className="text-xs text-texto-sutil">Resultado líquido</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-terra-700">
                {resultadoAno.margem.toFixed(1)}%
              </div>
              <div className="text-xs text-texto-sutil">Margem</div>
            </div>
          </div>
        </Card>
        <WidgetTempo />
      </div>

      <h2 className="mt-8 mb-3 text-sm font-semibold text-mato-800">Atenção</h2>
      {ciclosAtrasados.length === 0 ? (
        <Card>
          <p className="text-sm text-texto-sutil">Nenhuma vaca atrasada no momento. Tudo em dia.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {ciclosAtrasados.map((c) => {
            const vaca = vacasPorId[c.vaca] || { numero_brinco: "?", categoria: "" };
            return (
              <Card key={c.id} destacado className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <AlertTriangle size={18} className="shrink-0 text-alerta-600" strokeWidth={2} />
                  <div className="text-sm">
                    <span className="font-medium text-mato-800">{RotuloAnimal(vaca)}</span>
                    <span className="ml-2 text-texto-sutil">atrasada há {c.dias_atraso} dias</span>
                  </div>
                </div>
                <Badge tom="atencao">{c.dias_atraso}d</Badge>
              </Card>
            );
          })}
        </div>
      )}

      {partosRecentes.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-sm font-semibold text-mato-800">Partos recentes</h2>
          <div className="space-y-2">
            {partosRecentes.map((p) => {
              const vaca = vacasPorId[p.animal] || { numero_brinco: "?", categoria: "" };
              return (
                <Card key={p.id} className="flex items-center gap-3">
                  <Baby size={18} className="shrink-0 text-grama-600" strokeWidth={2} />
                  <div className="text-sm">
                    <span className="font-medium text-mato-800">{RotuloAnimal(vaca)}</span>
                    <span className="ml-2 text-texto-sutil">
                      pariu em {p.data.split("-").reverse().join("/")}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <RequireAuth>
      <DashboardConteudo />
    </RequireAuth>
  );
}
