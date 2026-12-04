// Número grande + rótulo — o "olhar de 5 segundos" da página inicial. O
// acento é a cor de terra (destaque neutro) ou o vermelho de alerta quando o
// número representa algo que precisa de ação.
export default function StatTile({ valor, rotulo, tom = "marca", href }) {
  const cores = {
    marca: "text-terra-700",
    alerta: "text-alerta-600",
    mato: "text-mato-700",
  };
  const conteudo = (
    <>
      <div className={`text-3xl font-semibold tabular-nums ${cores[tom]}`}>{valor}</div>
      <div className="mt-1 text-sm text-texto-sutil">{rotulo}</div>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        className="block rounded-lg border border-linha bg-papel p-4 transition-colors hover:border-mato-600"
      >
        {conteudo}
      </a>
    );
  }
  return <div className="rounded-lg border border-linha bg-papel p-4">{conteudo}</div>;
}
