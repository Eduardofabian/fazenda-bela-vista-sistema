"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, X, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";

const TIPO_COBERTURA_OPCOES = [
  { value: "IATF", label: "IATF (inseminação artificial)" },
  { value: "MONTA_NATURAL", label: "Monta natural" },
];
const RESULTADO_OPCOES = [
  { value: "PENDENTE", label: "Pendente" },
  { value: "PRENHA", label: "Prenha" },
  { value: "VAZIA", label: "Vazia" },
];

const classeInput =
  "w-full rounded-md border border-linha px-2.5 py-1.5 text-sm focus:border-mato-600 focus:outline-none";

function formatarData(iso) {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function RotuloAnimal(a) {
  return `${a.numero_brinco || "S/N"} (${a.categoria})`;
}

function CardCiclo({ ciclo, vaca, atualizarDiagnostico, marcarParto }) {
  const resolvido = !!ciclo.data_parto_real;
  return (
    <Card destacado={ciclo.atrasada}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-mato-800">{RotuloAnimal(vaca)}</span>
        {ciclo.atrasada && (
          <Badge tom="atencao">
            <AlertTriangle size={12} className="mr-1 inline" strokeWidth={2.5} />
            Atrasada {ciclo.dias_atraso}d
          </Badge>
        )}
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-sm text-mato-700">
        <div className="flex gap-1">
          <dt className="text-texto-sutil">Cobertura:</dt>
          <dd>{formatarData(ciclo.data_cobertura)}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-texto-sutil">Tipo:</dt>
          <dd>{ciclo.tipo_cobertura === "IATF" ? "IATF" : "Monta natural"}</dd>
        </div>
        <div className="col-span-2 flex gap-1">
          <dt className="text-texto-sutil">Previsão de parto:</dt>
          <dd>{formatarData(ciclo.data_prevista_parto)}</dd>
        </div>
        {resolvido && (
          <div className="col-span-2 flex gap-1">
            <dt className="text-texto-sutil">Parto real:</dt>
            <dd className="font-medium text-grama-600">{formatarData(ciclo.data_parto_real)}</dd>
          </div>
        )}
      </dl>

      {!resolvido && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-xs text-texto-sutil">Diagnóstico:</label>
          <select
            className="rounded-md border border-linha px-2 py-1 text-xs focus:border-mato-600 focus:outline-none"
            value={ciclo.resultado_diagnostico}
            onChange={(e) => atualizarDiagnostico(ciclo, e.target.value)}
          >
            {RESULTADO_OPCOES.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <Button variante="primario" tamanho="sm" onClick={() => marcarParto(ciclo)}>
            Marcar parto hoje
          </Button>
        </div>
      )}
    </Card>
  );
}

function ReproducaoConteudo() {
  const searchParams = useSearchParams();
  const [ciclos, setCiclos] = useState([]);
  const [vacas, setVacas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // Filtro de histórico: "" mostra o resumo geral (atrasadas primeiro), um id
  // de vaca mostra só o histórico de coberturas dela, mais antiga primeiro.
  // Pré-preenchido via ?vaca=<id> quando se chega aqui a partir de /animais.
  const [filtroVaca, setFiltroVaca] = useState(searchParams.get("vaca") || "");
  const [form, setForm] = useState({
    vaca: "",
    tipo_cobertura: "IATF",
    data_cobertura: hojeISO(),
  });

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const [dadosCiclos, dadosAnimais] = await Promise.all([
        api.get("/api/rebanho/ciclos-reprodutivos/"),
        api.get("/api/rebanho/animais/"),
      ]);
      const listaCiclos = dadosCiclos.results ?? dadosCiclos;
      const listaAnimais = dadosAnimais.results ?? dadosAnimais;
      // Vacas em aberto (prenha/pendente) primeiro, atrasadas no topo de tudo.
      listaCiclos.sort((a, b) => {
        if (a.atrasada !== b.atrasada) return a.atrasada ? -1 : 1;
        return new Date(b.data_cobertura) - new Date(a.data_cobertura);
      });
      setCiclos(listaCiclos);
      setVacas(
        listaAnimais.filter(
          (a) => (a.categoria === "VACA" || a.categoria === "NOVILHA") && a.status === "ATIVO"
        )
      );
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
    if (!form.vaca) {
      setErro("Escolhe a vaca antes de salvar.");
      return;
    }
    setSalvando(true);
    setErro("");
    try {
      await api.post("/api/rebanho/ciclos-reprodutivos/", form);
      setMostrarForm(false);
      setForm({ vaca: "", tipo_cobertura: "IATF", data_cobertura: hojeISO() });
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarDiagnostico(ciclo, resultado) {
    setErro("");
    try {
      await api.patch(`/api/rebanho/ciclos-reprodutivos/${ciclo.id}/`, {
        resultado_diagnostico: resultado,
        data_diagnostico: hojeISO(),
      });
      await carregar();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function marcarParto(ciclo) {
    setErro("");
    try {
      await api.patch(`/api/rebanho/ciclos-reprodutivos/${ciclo.id}/`, {
        data_parto_real: hojeISO(),
      });
      await carregar();
    } catch (err) {
      setErro(err.message);
    }
  }

  const ciclosExibidos = filtroVaca
    ? ciclos
        .filter((c) => String(c.vaca) === String(filtroVaca))
        .sort((a, b) => new Date(a.data_cobertura) - new Date(b.data_cobertura))
    : ciclos;

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-mato-800">Reprodução — Cobertura e Partos</h1>
        <Button
          variante={mostrarForm ? "fantasma" : "primario"}
          icone={mostrarForm ? X : Plus}
          onClick={() => setMostrarForm((v) => !v)}
        >
          {mostrarForm ? "Cancelar" : "Nova cobertura"}
        </Button>
      </div>

      <p className="mb-4 text-sm text-texto-sutil">
        Lança a cobertura/IATF aqui pra o sistema saber quando a vaca devia parir. Sem isso,
        não dá pra detectar vaca atrasada — só depois do nascimento real registrado.
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="text-xs font-medium text-mato-700">Filtrar por vaca:</label>
        <select
          className="rounded-md border border-linha px-2 py-1.5 text-sm focus:border-mato-600 focus:outline-none"
          value={filtroVaca}
          onChange={(e) => setFiltroVaca(e.target.value)}
        >
          <option value="">Todas (visão geral)</option>
          {vacas.map((v) => (
            <option key={v.id} value={v.id}>{RotuloAnimal(v)}</option>
          ))}
        </select>
        {filtroVaca && (
          <Button variante="fantasma" tamanho="sm" onClick={() => setFiltroVaca("")}>
            Limpar filtro
          </Button>
        )}
      </div>

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      {mostrarForm && (
        <Card className="mb-6">
          <form onSubmit={handleCriar} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-mato-700">Vaca</label>
              <select
                className={classeInput}
                value={form.vaca}
                onChange={(e) => setForm({ ...form, vaca: e.target.value })}
              >
                <option value="">Escolhe...</option>
                {vacas.map((v) => (
                  <option key={v.id} value={v.id}>{RotuloAnimal(v)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-mato-700">Tipo</label>
              <select
                className={classeInput}
                value={form.tipo_cobertura}
                onChange={(e) => setForm({ ...form, tipo_cobertura: e.target.value })}
              >
                {TIPO_COBERTURA_OPCOES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-mato-700">Data da cobertura</label>
              <input
                type="date"
                className={classeInput}
                value={form.data_cobertura}
                onChange={(e) => setForm({ ...form, data_cobertura: e.target.value })}
              />
            </div>
            <div className="sm:col-span-3">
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
        <div className="space-y-2">
          {filtroVaca && (
            <p className="mb-2 text-sm font-medium text-mato-700">
              Histórico de {RotuloAnimal(vacas.find((v) => String(v.id) === String(filtroVaca)) || {})}
              {" "}— mais antiga primeiro
            </p>
          )}
          {ciclosExibidos.map((c) => (
            <CardCiclo
              key={c.id}
              ciclo={c}
              vaca={vacas.find((v) => v.id === c.vaca) || { numero_brinco: "?", categoria: "" }}
              atualizarDiagnostico={atualizarDiagnostico}
              marcarParto={marcarParto}
            />
          ))}
          {ciclosExibidos.length === 0 && (
            <p className="text-sm text-texto-sutil">
              {filtroVaca
                ? "Essa vaca ainda não tem nenhuma cobertura lançada."
                : "Nenhuma cobertura lançada ainda."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReproducaoPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<p className="text-sm text-texto-sutil">Carregando...</p>}>
        <ReproducaoConteudo />
      </Suspense>
    </RequireAuth>
  );
}
