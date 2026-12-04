// Label + espaçamento padrão de campo de formulário — usado em todo
// formulário do painel pra não repetir a mesma classe em cada tela.
export const classeInput =
  "w-full rounded-md border border-linha px-2.5 py-1.5 text-sm focus:border-mato-600 focus:outline-none";

export default function Campo({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-mato-700">{label}</label>
      {children}
    </div>
  );
}
