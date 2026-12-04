// Container padrão pra conteúdo do painel — borda fina + cantos discretos,
// sem sombra genérica de card (ver skill de design: sombra cinza igual em
// tudo é o "kit SaaS" padrão, aqui a hierarquia vem da borda/cor, não de
// elevação falsa).
export default function Card({ className = "", destacado = false, children, ...props }) {
  return (
    <div
      className={`rounded-lg border bg-papel p-4 ${
        destacado ? "border-alerta-600/40 bg-alerta-600/5" : "border-linha"
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
