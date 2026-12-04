"""
Importa o histórico real da fazenda a partir da planilha
"Fazenda Bela Vista - Controle v2.xlsx" (a versão estruturada, não a
planilha bruta original de 48 abas).

Cria: Funcionario, Maquina, Obra (+ Lancamento do adiantamento da obra),
Animal (censo do rebanho), Lancamento (financeiro) e CotacaoMercado.

O QUE NÃO É IMPORTADO (e por quê — ver relatório impresso ao final):
- 40 das 94 linhas de "Nascimento" em Rebanho_Movimentacoes não puderam ser
  cruzadas com um Animal do censo atual de forma segura: 16 citam um
  "Nº/brinco original" que não existe no censo (bezerro já vendido/morto e
  removido da planilha, ou erro de digitação na planilha original) e 8 citam
  um número que hoje pertence a MAIS de um animal (a planilha tem brincos
  duplicados — ver `numero_brinco_duplicado`), tornando o cruzamento
  ambíguo. Essas 24 ficam só registradas no relatório, sem alterar nada.
- As 15 linhas "Compra" de Rebanho_Movimentacoes são registros agregados
  (ex: "comprou 5 novilhas"), sem identidade individual — não há como virar
  um `Animal` sem inventar um brinco. Ficam só no relatório.
- `Forma Pagamento` em Financeiro_Lancamentos está vazia nas 508 linhas da
  planilha real — o campo no sistema é opcional (`blank=True`), então os
  lançamentos entram sem forma de pagamento, exatamente como estão na fonte.

Uso:
    python manage.py importar_planilha /caminho/para/arquivo.xlsx
    python manage.py importar_planilha /caminho/para/arquivo.xlsx --dry-run
    python manage.py importar_planilha /caminho/para/arquivo.xlsx --limpar-antes
"""

import re
from datetime import date, datetime

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

MARCADOR = "[importado-planilha-v2]"

SEXO_MAP = {"Fêmea": "FEMEA", "Macho": "MACHO"}

CATEGORIA_FIXA_MAP = {
    "Vaca": "VACA",
    "Boi": "BOI",
    "Touro": "TOURO",
    "Bezerro(a)": "BEZERRO",
}

MAQUINA_TIPO_MAP = {
    "Trator": "TRATOR",
    "Máquina Pesada": "TRATOR_ESTEIRA",  # confirmado com o usuário
    "Veículo": "CAMINHONETE",  # Hilux = caminhonete
    "Moto": "MOTO",
}

FINANCEIRO_CATEGORIA_MAP = {
    "Outras Despesas": "OUTROS",
    "Diesel": "DIESEL",
    "Manutenção Máquina/Veículo": "MANUTENCAO_MAQUINA",
    "Alimentação": "ALIMENTACAO",
    "Sal Mineral/Remédios/Insumos": "INSUMOS_GADO",
    "Adiantamento": "ADIANTAMENTO",
    "Internet/Energia": "INTERNET_ENERGIA",
    "Serraria/Madeira": "SERRARIA_MADEIRA",
    "FGTS/INSS": "FGTS_INSS",
    "Cercas": "CERCAS_OBRAS",
    "Compra de Gado": "COMPRA_GADO",
    "Gasolina": "GASOLINA",
    "Salário": "SALARIO",
    "Peças/Oficina": "PECAS_OFICINA",
    "Contabilidade/Impostos": "CONTABILIDADE_IMPOSTOS",
    "Obras/Construção": "OBRAS_CONSTRUCAO",
    "Arrendamento Recebido": "ARRENDAMENTO_RECEBIDO",
}

TIPO_MAP = {"Despesa": "DESPESA", "Receita": "RECEITA"}

BRINCO_ORIGINAL_RE = re.compile(r"N[ºo]\.?/?\s*brinco original:\s*(\S+)", re.IGNORECASE)


def to_date(valor):
    if valor is None:
        return None
    if isinstance(valor, datetime):
        return valor.date()
    if isinstance(valor, date):
        return valor
    return None


class Command(BaseCommand):
    help = "Importa Funcionarios, Maquinas, Obras, Animais, Lancamentos e Cotacoes da planilha v2."

    def add_arguments(self, parser):
        parser.add_argument("arquivo", type=str, help="Caminho do .xlsx (Controle v2)")
        parser.add_argument(
            "--dry-run", action="store_true", help="Só mostra o que seria importado, não grava nada."
        )
        parser.add_argument(
            "--limpar-antes",
            action="store_true",
            help=f"Apaga registros já marcados com '{MARCADOR}' antes de importar de novo (reexecução segura).",
        )

    def handle(self, *args, **options):
        import openpyxl

        from apps.financeiro.models import Lancamento
        from apps.maquinas.models import Maquina
        from apps.obras.models import Obra
        from apps.rebanho.models import Animal, CotacaoMercado
        from apps.rh.models import Funcionario

        caminho = options["arquivo"]
        dry_run = options["dry_run"]
        limpar_antes = options["limpar_antes"]

        try:
            wb = openpyxl.load_workbook(caminho, read_only=True, data_only=True)
        except FileNotFoundError:
            raise CommandError(f"Arquivo não encontrado: {caminho}")

        def linhas(sheet):
            ws = wb[sheet]
            it = ws.iter_rows(values_only=True)
            next(it)  # cabeçalho
            return [r for r in it if any(c not in (None, "") for c in r)]

        relatorio = []

        with transaction.atomic():
            if limpar_antes and not dry_run:
                # Ordem importa: Lancamento tem FK PROTECT pra Maquina/Obra, então
                # precisa ser apagado primeiro.
                n3 = Lancamento.objects.filter(descricao__contains=MARCADOR).delete()[0]
                n1 = Funcionario.objects.filter(observacoes__contains=MARCADOR).delete()[0]
                n2 = Maquina.objects.filter(observacoes__contains=MARCADOR).delete()[0]
                n4 = Animal.objects.filter(observacoes__contains=MARCADOR).delete()[0]
                n5 = Obra.objects.filter(descricao__contains=MARCADOR).delete()[0]
                n6 = CotacaoMercado.objects.all().delete()[0]
                self.stdout.write(
                    f"Limpeza: {n1} funcionários, {n2} máquinas, {n3} lançamentos, "
                    f"{n4} animais, {n5} obras, {n6} cotações removidos."
                )

            # ---------------------------------------------------------- Funcionarios
            criados_func = 0
            for r in linhas("Cadastro_Funcionarios"):
                _id, nome, cpf, funcao, data_adm, salario, status, obs = r
                if nome is None or funcao is None:
                    relatorio.append(("Cadastro_Funcionarios", "pulada (linha de instrução)", r))
                    continue
                obs_final = f"{obs or ''} {MARCADOR}".strip()
                if not dry_run:
                    Funcionario.objects.create(
                        nome=nome,
                        funcao=funcao,
                        data_admissao=to_date(data_adm),
                        observacoes=obs_final,
                    )
                criados_func += 1
            relatorio.append(("Funcionario", f"{criados_func} criados", None))

            # ---------------------------------------------------------- Maquinas
            criadas_maq = 0
            for r in linhas("Maquinas_Veiculos"):
                _id, nome, tipo_planilha, modelo, ano, placa, status, obs = r
                if nome is None or tipo_planilha is None:
                    relatorio.append(("Maquinas_Veiculos", "pulada (linha de instrução)", r))
                    continue
                tipo = MAQUINA_TIPO_MAP.get(tipo_planilha)
                if tipo is None:
                    relatorio.append(("Maquinas_Veiculos", f"tipo desconhecido '{tipo_planilha}' — pulada", r))
                    continue
                obs_partes = [obs or ""]
                if ano:
                    obs_partes.append(f"Ano: {ano}")
                obs_final = f"{' — '.join(p for p in obs_partes if p)} {MARCADOR}".strip()
                if not dry_run:
                    Maquina.objects.create(
                        nome=nome,
                        modelo=modelo or "",
                        placa=placa or "",
                        tipo=tipo,
                        observacoes=obs_final,
                    )
                criadas_maq += 1
            relatorio.append(("Maquina", f"{criadas_maq} criadas", None))

            # ---------------------------------------------------------- Obras (+ lançamento do adiantamento)
            criadas_obra = 0
            for r in linhas("Obras"):
                data, projeto, fornecedor, descricao, valor, status, obs = r
                if projeto is None or data is None:
                    relatorio.append(("Obras", "pulada (linha de instrução)", r))
                    continue
                data_obra = to_date(data)
                if not dry_run:
                    obra = Obra.objects.create(
                        descricao=f"{projeto} {MARCADOR}".strip(),
                        data_inicio=data_obra,
                    )
                    if valor:
                        Lancamento.objects.create(
                            data=data_obra,
                            categoria="OBRAS_CONSTRUCAO",
                            tipo="DESPESA",
                            descricao=f"{descricao or projeto} {MARCADOR}".strip(),
                            fornecedor=fornecedor or "",
                            valor=valor,
                            obra=obra,
                        )
                criadas_obra += 1
            relatorio.append(("Obra", f"{criadas_obra} criadas (com lançamento do gasto vinculado)", None))

            # ---------------------------------------------------------- Animais (censo)
            # Mapeia brinco -> lista de animais, sempre (mesmo em --dry-run), pra que
            # o cruzamento com Rebanho_Movimentacoes abaixo reflita a realidade mesmo
            # quando nada é de fato gravado no banco.
            animais_por_brinco = {}
            criados_animal = 0
            pulados_animal = 0
            for r in linhas("Rebanho_Cadastro"):
                brinco, sexo_p, categoria_p, data_nasc, origem_p, status_p, data_saida, valor, obs = r
                if sexo_p is None or categoria_p is None:
                    pulados_animal += 1
                    continue
                sexo = SEXO_MAP.get(sexo_p)
                if categoria_p == "Novilho(a)":
                    categoria = "NOVILHA" if sexo == "FEMEA" else "NOVILHO"
                else:
                    categoria = CATEGORIA_FIXA_MAP.get(categoria_p)
                if sexo is None or categoria is None:
                    relatorio.append(("Rebanho_Cadastro", f"sexo/categoria não mapeado: {sexo_p}/{categoria_p}", r))
                    continue
                brinco_str = str(brinco).strip() if brinco is not None else ""
                obs_final = f"{obs or ''} {MARCADOR}".strip()
                if not dry_run:
                    animal = Animal.objects.create(
                        numero_brinco=brinco_str,
                        sexo=sexo,
                        categoria=categoria,
                        data_nascimento_ou_entrada=to_date(data_nasc),
                        origem="INVENTARIO_INICIAL",
                        status="ATIVO",
                        data_saida=to_date(data_saida),
                        valor=valor,
                        observacoes=obs_final,
                    )
                    animais_por_brinco.setdefault(brinco_str, []).append(animal)
                else:
                    animais_por_brinco.setdefault(brinco_str, []).append(None)
                criados_animal += 1
            relatorio.append(
                ("Animal", f"{criados_animal} criados ({pulados_animal} linhas de instrução puladas)", None)
            )

            # ---------------------------------------------------------- Enriquecimento: Movimentacoes -> origem=NASCIMENTO
            enriquecidos, sem_cruzamento, ambiguos, agregados, mov_pulados = 0, 0, 0, 0, 0
            enriquecidos_animais = set()
            for r in linhas("Rebanho_Movimentacoes"):
                data_mov, tipo_mov, qtd, sexo_p, categoria_p, valor_unit, valor_total, obs = r
                if tipo_mov is None:
                    mov_pulados += 1
                    continue
                if tipo_mov != "Nascimento":
                    agregados += 1  # "Compra" agregada — sem identidade individual
                    relatorio.append(("Rebanho_Movimentacoes", "Compra agregada — não linkável", r))
                    continue
                m = BRINCO_ORIGINAL_RE.search(obs or "")
                if not m:
                    sem_cruzamento += 1
                    relatorio.append(("Rebanho_Movimentacoes", "sem 'Nº/brinco original' na Observação", r))
                    continue
                numero = m.group(1)
                candidatos = animais_por_brinco.get(numero, [])
                if len(candidatos) == 0:
                    sem_cruzamento += 1
                    relatorio.append(("Rebanho_Movimentacoes", f"brinco {numero} não existe no censo atual", r))
                    continue
                if len(candidatos) > 1:
                    ambiguos += 1
                    relatorio.append(
                        ("Rebanho_Movimentacoes", f"brinco {numero} pertence a {len(candidatos)} animais — ambíguo", r)
                    )
                    continue
                if not dry_run:
                    animal = candidatos[0]
                    animal.origem = "NASCIMENTO"
                    data_nasc_mov = to_date(data_mov)
                    if data_nasc_mov and not animal.data_nascimento_ou_entrada:
                        animal.data_nascimento_ou_entrada = data_nasc_mov
                    animal.save()
                enriquecidos_animais.add(numero)
                enriquecidos += 1
            repetidos = enriquecidos - len(enriquecidos_animais)
            relatorio.append(
                (
                    "Animal.origem",
                    f"{len(enriquecidos_animais)} animais corrigidos p/ NASCIMENTO "
                    f"({enriquecidos} linhas da planilha cruzadas"
                    + (f", {repetidos} repetidas — mesmo brinco citado 2x na planilha" if repetidos else "")
                    + ") | "
                    f"{sem_cruzamento} sem cruzamento seguro | {ambiguos} ambíguos (brinco duplicado) | "
                    f"{agregados} compras agregadas (sem identidade) | {mov_pulados} linha de instrução",
                    None,
                )
            )

            # ---------------------------------------------------------- Financeiro_Lancamentos
            criados_lanc, pulados_lanc = 0, 0
            maquinas_cache = {m.nome: m for m in Maquina.objects.all()} if not dry_run else {}
            for r in linhas("Financeiro_Lancamentos"):
                data, categoria_p, tipo_p, func_fornec, descricao, maquina_nome, valor, forma_pgto, obs = r
                if categoria_p is None or tipo_p is None:
                    pulados_lanc += 1
                    continue
                categoria = FINANCEIRO_CATEGORIA_MAP.get(categoria_p)
                tipo = TIPO_MAP.get(tipo_p)
                if categoria is None or tipo is None:
                    relatorio.append(("Financeiro_Lancamentos", f"categoria/tipo não mapeado: {categoria_p}/{tipo_p}", r))
                    continue
                descricao_final = f"{descricao or categoria_p} {MARCADOR}".strip()
                if not dry_run:
                    maquina_obj = maquinas_cache.get(maquina_nome) if maquina_nome else None
                    Lancamento.objects.create(
                        data=to_date(data),
                        categoria=categoria,
                        tipo=tipo,
                        descricao=descricao_final,
                        fornecedor=func_fornec or "",
                        valor=valor or 0,
                        maquina=maquina_obj,
                    )
                criados_lanc += 1
            relatorio.append(("Lancamento", f"{criados_lanc} criados ({pulados_lanc} linhas de instrução puladas)", None))

            # ---------------------------------------------------------- Cotacoes
            criadas_cot = 0
            for r in linhas("Cotacoes"):
                (
                    data, boi_vista, boi_prazo, vaca_vista, vaca_prazo,
                    novilha_vista, novilha_prazo, bezerro_macho, bezerra_femea, tendencia,
                ) = r
                data_cot = to_date(data)
                if data_cot is None:
                    continue
                if not dry_run:
                    CotacaoMercado.objects.update_or_create(
                        data=data_cot,
                        defaults=dict(
                            boi_vista=boi_vista,
                            boi_prazo=boi_prazo,
                            vaca_vista=vaca_vista,
                            vaca_prazo=vaca_prazo,
                            novilha_vista=novilha_vista,
                            novilha_prazo=novilha_prazo,
                            bezerro_macho=bezerro_macho,
                            bezerra_femea=bezerra_femea,
                            tendencia=tendencia or "",
                        ),
                    )
                criadas_cot += 1
            relatorio.append(("CotacaoMercado", f"{criadas_cot} criadas/atualizadas", None))

            if dry_run:
                self.stdout.write(self.style.WARNING("\n--dry-run: nada foi gravado no banco.\n"))
                transaction.set_rollback(True)

        # -------------------------------------------------------------- Relatório final
        self.stdout.write(self.style.SUCCESS("\n=== Resumo da importação ===\n"))
        for entidade, msg, _r in relatorio:
            if _r is None:
                self.stdout.write(f"  {entidade}: {msg}")
        self.stdout.write(self.style.WARNING("\n=== Linhas não importadas (detalhe) ===\n"))
        for entidade, msg, r in relatorio:
            if r is not None:
                self.stdout.write(f"  [{entidade}] {msg}: {r}")
