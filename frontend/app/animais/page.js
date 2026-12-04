"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, History, X } from "lucide-react";
import { api } from "@/lib/api";
import RequireAuth from "@/components/RequireAuth";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";

const SEXO_OPCOES = [
  { value: "FEMEA", label: "Fêmea" },
  { value: "MACHO", label: "Macho" },
];
const CATEGORIA_OPCOES = [
  "VACA",
  "NOVILHA",
  "NOVILHO",
  "BOI",
  "TOURO",
  "BEZERRO",
];
const ORIGEM_OPCOES = ["NASCIMENTO", "COMPRA", "INVENTARIO_INICIAL"];

function CampoEdicao({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-mato-700">{label}</label>
      {children}
    </div>
  );
}

const classeInput =
  "w-full rounded-md border border-linha px-2.5 py-1.5 text-sm focus:border-mato-600 focus:outline-none";

// Componente de nível superior (fora de AnimaisConteudo) de propósito: se
// fosse definido dentro do componente pai, cada render criaria uma função
// nova e o React remontaria o formulário a cada tecla digitada, perdendo o
// foco do input.
function FormularioEdicao({ id, editForm, setEditForm, salvarEdicao, cancelarEdicao, salvandoEdicao }) {
  return (
    <Card destacado={false} className="mt-2 grid grid-cols-1 gap-3 border-terra-600/30 bg-terra-600/5 sm:grid-cols-2">
      <CampoEdicao label="Número do brinco">
        <input
          className={classeInput}
          value={editForm.numero_brinco}
          onChange={(e) => setEditForm({ ...editForm, numero_brinco: e.target.value })}
        />
      </CampoEdicao>
      <CampoEdicao label="Sexo">
        <select
          className={classeInput}
          value={editForm.sexo}
          onChange={(e) => setEditForm({ ...editForm, sexo: e.target.value })}
        >
          {SEXO_OPCOES.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </CampoEdicao>
      <CampoEdicao label="Categoria">
        <select
          className={classeInput}
          value={editForm.categoria}
          onChange={(e) => setEditForm({ ...editForm, categoria: e.target.value })}
        >
          {CATEGORIA_OPCOES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </CampoEdicao>
      <CampoEdicao label="Status">
        <select
          className={classeInput}
          value={editForm.status}
          onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
        >
          <option value="ATIVO">Ativo</option>
          <option value="MORTO">Morto</option>
          <option value="VENDIDO">Vendido</option>
        </select>
      </CampoEdicao>
      <CampoEdicao label="Origem">
        <select
          className={classeInput}
          value={editForm.origem}
          onChange={(e) => setEditForm({ ...editForm, origem: e.target.value })}
        >
          {ORIGEM_OPCOES.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </CampoEdicao>
      <CampoEdicao label="Data nascimento/entrada">
        <input
          type="date"
          className={classeInput}
          value={editForm.data_nascimento_ou_entrada}
          onChange={(e) => setEditForm({ ...editForm, data_nascimento_ou_entrada: e.target.value })}
        />
      </CampoEdicao>
      <div className="sm:col-span-2">
        <CampoEdicao label="Observações">
          <input
            className={classeInput}
            value={editForm.observacoes}
            onChange={(e) => setEditForm({ ...editForm, observacoes: e.target.value })}
          />
        </CampoEdicao>
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <Button variante="primario" tamanho="sm" onClick={() => salvarEdicao(id)} disabled={salvandoEdicao}>
          {salvandoEdicao ? "Salvando..." : "Salvar"}
        </Button>
        <Button variante="fantasma" tamanho="sm" onClick={cancelarEdicao}>
          Cancelar
        </Button>
      </div>
    </Card>
  );
}

function AnimaisConteudo() {
  const [animais, setAnimais] = useState([]);
  // Brincos (numero_brinco) das vacas atrasadas, segundo o ciclo reprodutivo
  // em aberto — ver /reproducao pra lançar cobertura/IATF e gerar esse dado.
  const [vacasAtrasadasIds, setVacasAtrasadasIds] = useState(new Set());
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({
    numero_brinco: "",
    sexo: "FEMEA",
    categoria: "VACA",
    origem: "NASCIMENTO",
    data_nascimento_ou_entrada: "",
    observacoes: "",
  });

  // Edição de um animal já cadastrado — corrige erro de digitação (ex: sexo
  // errado) sem precisar apagar e recriar o registro.
  const [editandoId, setEditandoId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const [dadosAnimais, dadosCiclos] = await Promise.all([
        api.get("/api/rebanho/animais/"),
        api.get("/api/rebanho/ciclos-reprodutivos/"),
      ]);
      setAnimais(dadosAnimais.results ?? dadosAnimais);
      const ciclos = dadosCiclos.results ?? dadosCiclos;
      setVacasAtrasadasIds(new Set(ciclos.filter((c) => c.atrasada).map((c) => c.vaca)));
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
      const payload = { ...form, data_nascimento_ou_entrada: form.data_nascimento_ou_entrada || null };
      await api.post("/api/rebanho/animais/", payload);
      setMostrarForm(false);
      setForm({ ...form, numero_brinco: "", observacoes: "" });
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  function iniciarEdicao(a) {
    setEditandoId(a.id);
    setEditForm({
      numero_brinco: a.numero_brinco || "",
      sexo: a.sexo,
      categoria: a.categoria,
      status: a.status,
      origem: a.origem,
      data_nascimento_ou_entrada: a.data_nascimento_ou_entrada || "",
      observacoes: a.observacoes || "",
    });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setEditForm(null);
  }

  async function salvarEdicao(id) {
    setSalvandoEdicao(true);
    setErro("");
    try {
      const payload = {
        ...editForm,
        data_nascimento_ou_entrada: editForm.data_nascimento_ou_entrada || null,
      };
      await api.patch(`/api/rebanho/animais/${id}/`, payload);
      cancelarEdicao();
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvandoEdicao(false);
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-mato-800">Rebanho — Animais</h1>
        <Button
          variante={mostrarForm ? "fantasma" : "primario"}
          icone={mostrarForm ? X : Plus}
          onClick={() => setMostrarForm((v) => !v)}
        >
          {mostrarForm ? "Cancelar" : "Novo animal"}
        </Button>
      </div>

      {erro && (
        <p className="mb-4 rounded-md bg-alerta-600/10 px-3 py-2 text-sm text-alerta-700">{erro}</p>
      )}

      {mostrarForm && (
        <Card className="mb-6">
          <form onSubmit={handleCriar} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CampoEdicao label="Número do brinco">
              <input
                className={classeInput}
                value={form.numero_brinco}
                onChange={(e) => setForm({ ...form, numero_brinco: e.target.value })}
                placeholder="ex: 400 (ou deixe vazio pra S/N)"
              />
            </CampoEdicao>
            <CampoEdicao label="Sexo">
              <select
                className={classeInput}
                value={form.sexo}
                onChange={(e) => setForm({ ...form, sexo: e.target.value })}
              >
                {SEXO_OPCOES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </CampoEdicao>
            <CampoEdicao label="Categoria">
              <select
                className={classeInput}
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              >
                {CATEGORIA_OPCOES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </CampoEdicao>
            <CampoEdicao label="Origem">
              <select
                className={classeInput}
                value={form.origem}
                onChange={(e) => setForm({ ...form, origem: e.target.value })}
              >
                {ORIGEM_OPCOES.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </CampoEdicao>
            <CampoEdicao label="Data nascimento/entrada">
              <input
                type="date"
                className={classeInput}
                value={form.data_nascimento_ou_entrada}
                onChange={(e) => setForm({ ...form, data_nascimento_ou_entrada: e.target.value })}
              />
            </CampoEdicao>
            <div className="sm:col-span-2">
              <CampoEdicao label="Observações">
                <input
                  className={classeInput}
                  value={form.observacoes}
                  onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                />
              </CampoEdicao>
            </div>
            <div className="sm:col-span-2">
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
          {/* Celular: cada animal como cartão (sem rolagem lateral). */}
          <div className="space-y-2 sm:hidden">
            {animais.map((a) => {
              const atrasada = vacasAtrasadasIds.has(a.id);
              return (
              <Card key={a.id} destacado={atrasada}>
                <div className="flex items-baseline justify-between">
                  <button
                    onClick={() => (editandoId === a.id ? cancelarEdicao() : iniciarEdicao(a))}
                    className="text-sm font-semibold text-mato-800"
                  >
                    {a.numero_brinco || "S/N"}
                  </button>
                  {atrasada ? (
                    <Badge tom="atencao">Atrasada</Badge>
                  ) : (
                    <span className="text-xs text-texto-sutil">{a.status}</span>
                  )}
                </div>
                {(a.categoria === "VACA" || a.categoria === "NOVILHA") && (
                  <Link
                    href={`/reproducao?vaca=${a.id}`}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-terra-700"
                  >
                    <History size={13} strokeWidth={2} />
                    Histórico reprodutivo
                  </Link>
                )}
                <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-sm text-mato-700">
                  <div className="flex gap-1">
                    <dt className="text-texto-sutil">Sexo:</dt>
                    <dd>{a.sexo}</dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="text-texto-sutil">Categoria:</dt>
                    <dd>{a.categoria}</dd>
                  </div>
                  {a.categoria === "VACA" && (
                    <div className="col-span-2 flex gap-1">
                      <dt className="text-texto-sutil">Dias sem parir:</dt>
                      <dd>{a.dias_desde_ultimo_parto ?? "sem registro"}</dd>
                    </div>
                  )}
                  {a.observacoes && (
                    <div className="col-span-2 flex gap-1">
                      <dt className="text-texto-sutil">Obs:</dt>
                      <dd>{a.observacoes}</dd>
                    </div>
                  )}
                </dl>
                {editandoId === a.id && (
                  <FormularioEdicao
                    id={a.id}
                    editForm={editForm}
                    setEditForm={setEditForm}
                    salvarEdicao={salvarEdicao}
                    cancelarEdicao={cancelarEdicao}
                    salvandoEdicao={salvandoEdicao}
                  />
                )}
              </Card>
              );
            })}
            {animais.length === 0 && (
              <p className="text-sm text-texto-sutil">Nenhum animal cadastrado.</p>
            )}
          </div>

          {/* Telas maiores: tabela de verdade, dentro de um Card. */}
          <Card className="hidden overflow-x-auto p-0 sm:block">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-linha bg-mato-900/[0.03] text-left text-texto-sutil">
                  <th className="px-4 py-2.5 font-medium">Brinco</th>
                  <th className="px-4 py-2.5 font-medium">Sexo</th>
                  <th className="px-4 py-2.5 font-medium">Categoria</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Dias sem parir</th>
                  <th className="px-4 py-2.5 font-medium">Observações</th>
                  <th className="px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {animais.map((a) => {
                  const atrasada = vacasAtrasadasIds.has(a.id);
                  return (
                  <Fragment key={a.id}>
                  <tr className={`border-b border-linha last:border-0 ${atrasada ? "bg-alerta-600/5" : ""}`}>
                    <td className="px-4 py-2.5 font-medium text-mato-800">{a.numero_brinco || "S/N"}</td>
                    <td className="px-4 py-2.5">{a.sexo}</td>
                    <td className="px-4 py-2.5">{a.categoria}</td>
                    <td className="px-4 py-2.5">
                      {atrasada ? <Badge tom="atencao">Atrasada</Badge> : a.status}
                    </td>
                    <td className="px-4 py-2.5">
                      {a.categoria === "VACA"
                        ? a.dias_desde_ultimo_parto ?? "sem registro"
                        : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-texto-sutil">{a.observacoes}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {(a.categoria === "VACA" || a.categoria === "NOVILHA") && (
                          <Link
                            href={`/reproducao?vaca=${a.id}`}
                            className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium text-mato-700 transition-colors hover:bg-mato-900/5"
                          >
                            <History size={16} strokeWidth={2} />
                            Histórico
                          </Link>
                        )}
                        <Button
                          variante="fantasma"
                          tamanho="sm"
                          icone={editandoId === a.id ? X : Pencil}
                          onClick={() => (editandoId === a.id ? cancelarEdicao() : iniciarEdicao(a))}
                        >
                          {editandoId === a.id ? "Fechar" : "Editar"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {editandoId === a.id && (
                    <tr className="border-b border-linha last:border-0">
                      <td colSpan={7} className="px-4 py-3">
                        <FormularioEdicao
                          id={a.id}
                          editForm={editForm}
                          setEditForm={setEditForm}
                          salvarEdicao={salvarEdicao}
                          cancelarEdicao={cancelarEdicao}
                          salvandoEdicao={salvandoEdicao}
                        />
                      </td>
                    </tr>
                  )}
                  </Fragment>
                  );
                })}
                {animais.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-texto-sutil">
                      Nenhum animal cadastrado.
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

export default function AnimaisPage() {
  return (
    <RequireAuth>
      <AnimaisConteudo />
    </RequireAuth>
  );
}
