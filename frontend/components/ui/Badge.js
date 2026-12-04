// Selo de status — cor comunica o estado, não vira decoração. "atrasada" usa
// o vermelho-tijolo (só ele tem esse tom, pra não competir com a terra roxa).
const TONS = {
  atencao: "bg-alerta-600 text-white",
  neutro: "bg-mato-900/5 text-texto-sutil",
  marca: "bg-terra-600/10 text-terra-700",
  sucesso: "bg-grama-600/10 text-grama-600",
};

export default function Badge({ tom = "neutro", children }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${TONS[tom]}`}>
      {children}
    </span>
  );
}
