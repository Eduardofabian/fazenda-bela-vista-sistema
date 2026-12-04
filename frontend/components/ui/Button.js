// Botões do painel — substitui os links sublinhados "Editar"/"Salvar" que
// davam aquela cara de planilha. Três variantes cobrem os usos reais do
// sistema: ação principal (salvar, criar), ação secundária (editar, ver
// histórico) e ação neutra (cancelar).
const VARIANTES = {
  primario: "bg-grama-500 text-white hover:bg-grama-600 disabled:opacity-50",
  secundario:
    "bg-white text-mato-700 border border-linha hover:border-mato-600 hover:text-mato-800 disabled:opacity-50",
  perigo: "bg-alerta-600 text-white hover:bg-alerta-700 disabled:opacity-50",
  fantasma: "text-mato-700 hover:bg-mato-900/5 disabled:opacity-50",
};

const TAMANHOS = {
  sm: "px-2.5 py-1 text-xs gap-1",
  md: "px-3.5 py-2 text-sm gap-1.5",
};

export default function Button({
  variante = "secundario",
  tamanho = "md",
  icone: Icone,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-md font-medium transition-colors ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`}
      {...props}
    >
      {Icone && <Icone size={tamanho === "sm" ? 14 : 16} strokeWidth={2} />}
      {children}
    </button>
  );
}
