"use client";

import { useEffect, useState } from "react";
import { Plus, X, Clock, Wrench } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Campo, { classeInput } from "@/components/ui/Campo";

const TIPO_OPCOES = [
  "TRATOR",
  "TRATOR_ESTEIRA",
  "CARRO_PASSEIO",
  "CAMINHONETE",
  "CAMINHAO",
  "MOTO",
  "OUTRO",
];

function MaquinasConteudo() {
  const [maquinas, setMaquinas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Formulário: nova máquina
  const [mostrarFormMaquina, setMostrarFormMaquina] = useState(false);
  const [salvandoMaquina, setSalvandoMaquina] = useState(false);
  const [formMaquina, setFormMaquina] = useState({
    nome: "",
    modelo: "",
    placa: "",
    tipo: "TRATOR",
    observacoes: "",
  });

  // Formulário: controle de horas
  const [mostrarFormHoras, setMostrarFormHoras] = useState(false);
  const [salvandoHoras, setSalvandoHoras] = useState(false);
  const [erroHoras, setErroHoras] = useState("");
  const [formHoras, setFormHoras] = useState({
    maquina: "",
    data: "",
    horas: "",
    km_inicial: "",
    km_final: "",
    observacao: "",
  });

  // Formulário: peça nova
  const [mostrarFormPeca, setMostrarFormPeca] = useState(false);
  const [salvandoPeca, setSalvandoPeca] = useState(false);
  const [erroPeca, setErroPeca] = useState("");
  const [formPeca, setFormPeca] = useState({
    maquina: "",
    nome: "",
    codigo: "",
    observacoes: "",
  });

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const data = await api.get("/api/maquinas/maquinas/");
      setMaquinas(data.results ?? data);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function handleCriarMaquina(e) {
    e.preventDefault();
    setSalvandoMaquina(true);
    setErro("");
    try {
      await api.post("/api/maquinas/maquinas/", formMaquina);
      setMostrarFormMaquina(false);
      setFormMaquina({ nome: "", modelo: "", placa: "", tipo: "TRATOR", observacoes: "" });
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvandoMaquina(false);
    }
  }

  async function handleCriarHoras(e) {
    e.preventDefault();
    setSalvandoHoras(true);
    setErroHoras("");
    try {
      const payload = {
        ...formHoras,
        km_inicial: formHoras.km_inicial || null,
        km_final: formHoras.km_final || null,
      };
      await api.post("/api/maquinas/controle-horas/", payload);
      setMostrarFormHoras(false);
      setFormHoras({ maquina: "", data: "", horas: "", km_inicial: "", km_final: "", observacao: "" });
      await carregar();
    } catch (err) {
      setErroHoras(err.message);
    } finally {
      setSalvandoHoras(false);
    }
  }

  async function handleCriarPeca(e) {
    e.preventDefault();
    setSalvandoPeca(true);
    setErroPeca("");
    try {
      await api.post("/api/maquinas/pecas/", formPeca);
      setMostrarFormPeca(false);
      setFormPeca({ maquina: "", nome: "", codigo: "", observacoes: "" });
      await carregar();
    } catch (err) {
      setErroPeca(err.message);
    } finally {
      setSalvandoPeca(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-mato-800">Máquinas</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            variante="secundario"
            icone={mostrarFormHoras ? X : Clock}
            onClick={() => setMostrarFormHoras((v) => !v)}
          >
            {mostrarFormHoras ? "Cancelar" : "Controle de horas"}
          </Button>
          <Button
            variante="secundario"
            icone={mostrarFormPeca ? X : Wrench}
            onClick={() => setMostrarFormPeca((v) => !v)}
          >
            {mostrarFormPeca ? "Cancelar" : "Peça"}
          </Button>
          <Button
            variante={mostrarFormMaquina ? "fantasma" : "primario"}
            icone={mostrarFormMaquina ? X : Plus}
            onClick={() => setMostrarFormMaquina((v) => !v)}
          >
            {mostrarFormMaquina ? "Cancelar" : "Nova máquina"}
          </Button>
        </div>
      </div>

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      {mostrarFormMaquina && (
        <Card className="mb-6">
          <form onSubmit={handleCriarMaquina} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            <Campo label="Nome">
              <input
                required
                className={classeInput}
                value={formMaquina.nome}
                onChange={(e) => setFormMaquina({ ...formMaquina, nome: e.target.value })}
              />
            </Campo>
            <Campo label="Tipo">
              <select
                className={classeInput}
                value={formMaquina.tipo}
                onChange={(e) => setFormMaquina({ ...formMaquina, tipo: e.target.value })}
              >
                {TIPO_OPCOES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Modelo (tratores)">
              <input
                className={classeInput}
                value={formMaquina.modelo}
                onChange={(e) => setFormMaquina({ ...formMaquina, modelo: e.target.value })}
              />
            </Campo>
            <Campo label="Placa (camionetes/carros)">
              <input
                className={classeInput}
                value={formMaquina.placa}
                onChange={(e) => setFormMaquina({ ...formMaquina, placa: e.target.value })}
              />
            </Campo>
            <div className="md:col-span-3">
              <Campo label="Observações">
                <input
                  className={classeInput}
                  value={formMaquina.observacoes}
                  onChange={(e) => setFormMaquina({ ...formMaquina, observacoes: e.target.value })}
                />
              </Campo>
            </div>
            <div className="md:col-span-3">
              <Button variante="primario" type="submit" disabled={salvandoMaquina}>
                {salvandoMaquina ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {mostrarFormHoras && (
        <Card className="mb-6">
          <form onSubmit={handleCriarHoras} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {erroHoras && (
              <p className="sm:col-span-2 md:col-span-3 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">
                {erroHoras}
              </p>
            )}
            <Campo label="Máquina">
              <select
                required
                className={classeInput}
                value={formHoras.maquina}
                onChange={(e) => setFormHoras({ ...formHoras, maquina: e.target.value })}
              >
                <option value="">—</option>
                {maquinas.map((m) => (
                  <option key={m.id} value={m.id}>{m.nome}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Data">
              <input
                type="date"
                required
                className={classeInput}
                value={formHoras.data}
                onChange={(e) => setFormHoras({ ...formHoras, data: e.target.value })}
              />
            </Campo>
            <Campo label="Horas trabalhadas">
              <input
                type="number"
                step="0.1"
                required
                className={classeInput}
                value={formHoras.horas}
                onChange={(e) => setFormHoras({ ...formHoras, horas: e.target.value })}
              />
            </Campo>
            <Campo label="KM inicial (opcional)">
              <input
                type="number"
                step="0.1"
                className={classeInput}
                value={formHoras.km_inicial}
                onChange={(e) => setFormHoras({ ...formHoras, km_inicial: e.target.value })}
              />
            </Campo>
            <Campo label="KM final (opcional)">
              <input
                type="number"
                step="0.1"
                className={classeInput}
                value={formHoras.km_final}
                onChange={(e) => setFormHoras({ ...formHoras, km_final: e.target.value })}
              />
            </Campo>
            <Campo label="Observação">
              <input
                className={classeInput}
                value={formHoras.observacao}
                onChange={(e) => setFormHoras({ ...formHoras, observacao: e.target.value })}
              />
            </Campo>
            <div className="md:col-span-3">
              <Button variante="primario" type="submit" disabled={salvandoHoras}>
                {salvandoHoras ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {mostrarFormPeca && (
        <Card className="mb-6">
          <form onSubmit={handleCriarPeca} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {erroPeca && (
              <p className="sm:col-span-2 md:col-span-3 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">
                {erroPeca}
              </p>
            )}
            <Campo label="Máquina">
              <select
                required
                className={classeInput}
                value={formPeca.maquina}
                onChange={(e) => setFormPeca({ ...formPeca, maquina: e.target.value })}
              >
                <option value="">—</option>
                {maquinas.map((m) => (
                  <option key={m.id} value={m.id}>{m.nome}</option>
                ))}
              </select>
            </Campo>
            <Campo label="Nome da peça">
              <input
                required
                className={classeInput}
                value={formPeca.nome}
                onChange={(e) => setFormPeca({ ...formPeca, nome: e.target.value })}
              />
            </Campo>
            <Campo label="Código/modelo">
              <input
                className={classeInput}
                value={formPeca.codigo}
                onChange={(e) => setFormPeca({ ...formPeca, codigo: e.target.value })}
              />
            </Campo>
            <div className="md:col-span-3">
              <Campo label="Observações">
                <input
                  className={classeInput}
                  value={formPeca.observacoes}
                  onChange={(e) => setFormPeca({ ...formPeca, observacoes: e.target.value })}
                />
              </Campo>
            </div>
            <div className="md:col-span-3">
              <Button variante="primario" type="submit" disabled={salvandoPeca}>
                {salvandoPeca ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {carregando ? (
        <p className="text-sm text-texto-sutil">Carregando...</p>
      ) : (
        <div className="space-y-3">
          {maquinas.map((m) => (
            <Card key={m.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <h2 className="font-medium text-mato-800">
                  {m.nome} <span className="text-sm text-texto-sutil">— {m.tipo}</span>
                  {m.status === "VENDIDA" && (
                    <span className="ml-2 rounded-full bg-alerta-600/10 px-2 py-0.5 text-xs font-medium text-alerta-700">
                      Vendida{m.data_saida ? ` em ${m.data_saida.split("-").reverse().join("/")}` : ""}
                    </span>
                  )}
                </h2>
                <span className="text-sm text-texto-sutil">
                  {m.modelo && `Modelo: ${m.modelo}`}
                  {m.placa && ` Placa: ${m.placa}`}
                </span>
              </div>
              {m.observacoes && <p className="mt-1 text-sm text-mato-700">{m.observacoes}</p>}
              <div className="mt-2">
                <span className="text-xs font-medium text-texto-sutil">Peças:</span>{" "}
                {m.pecas && m.pecas.length > 0 ? (
                  <span className="text-sm text-mato-700">
                    {m.pecas.map((p) => `${p.nome}${p.codigo ? ` (${p.codigo})` : ""}`).join(", ")}
                  </span>
                ) : (
                  <span className="text-sm text-texto-sutil">nenhuma cadastrada</span>
                )}
              </div>
            </Card>
          ))}
          {maquinas.length === 0 && (
            <p className="text-sm text-texto-sutil">Nenhuma máquina cadastrada ainda.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function MaquinasPage() {
  return (
    <RequireAuth>
      <MaquinasConteudo />
    </RequireAuth>
  );
}
