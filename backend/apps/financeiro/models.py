"""
Lançamentos financeiros. Substitui as abas de despesas/receitas da planilha.

Decisões e PREMISSAS:
- Categoria é TextChoices fixo (padrão do `rebanho`), não tabela editável.
  A hierarquia da planilha (ex: Diesel > Tratores / Camionetes) está achatada
  no próprio valor (DIESEL_TRATORES, DIESEL_CAMIONETES...). Se o Gerci precisar
  criar categoria nova sem deploy, isso vira model `Categoria` com FK `pai`.
- Confirmado em 15/11: categoria própria pra venda de gado (receita). Formas
  de pagamento cobrem tudo, incluindo troca/permuta (cai em `FormaPagamento.OUTROS`).
- Fornecedor é texto livre (não há cadastro de fornecedores nos requisitos).
- "Fechamento" NÃO é um model: é o relatório `Lancamento.objects.fechamento()`,
  soma por categoria/tipo num período. Não trava lançamento.
- Decisão fechada em 15/11: gasto de obra (cerca, reforma) é lançado AQUI
  (categoria CERCAS_OBRAS), com a FK `obra` preenchida — `obras.Obra` é só
  cadastro/histórico, não tem mais lançamento próprio (`LancamentoObra` foi
  removido). Mesmo padrão já usado com `maquina`.
"""

from django.db import models
from django.db.models import Sum
from django.db.models.signals import m2m_changed
from django.dispatch import receiver


class LancamentoQuerySet(models.QuerySet):
    def fechamento(self, inicio, fim):
        """Soma por tipo e categoria entre `inicio` e `fim` (inclusive)."""
        return (
            self.filter(data__range=(inicio, fim))
            .values("tipo", "categoria")
            .annotate(total=Sum("valor"))
            .order_by("tipo", "categoria")
        )


class Lancamento(models.Model):
    class Tipo(models.TextChoices):
        RECEITA = "RECEITA", "Receita"
        DESPESA = "DESPESA", "Despesa"

    class Categoria(models.TextChoices):
        # Categorias originais (mantidas por compatibilidade).
        DIESEL_TRATORES = "DIESEL_TRATORES", "Diesel — Tratores"
        DIESEL_CAMIONETES = "DIESEL_CAMIONETES", "Diesel — Camionetes"
        INSUMO_SAL = "INSUMO_SAL", "Insumos do gado — Sal"
        INSUMO_VACINAS = "INSUMO_VACINAS", "Insumos do gado — Vacinas"
        CERCAS_OBRAS = "CERCAS_OBRAS", "Cercas / Obras"
        NOTAS_FISCAIS = "NOTAS_FISCAIS", "Notas fiscais"
        VENDA_GADO = "VENDA_GADO", "Venda de gado"
        OUTROS = "OUTROS", "Outros"
        # Adicionadas em 18/11 ao importar o histórico real da planilha
        # (Financeiro_Lancamentos, 508 linhas) — a planilha usa 17 categorias
        # próprias que não cabiam nas 8 originais sem perder a distinção real
        # de gasto (ex: Salário e FGTS/INSS virariam "Outros" junto, e isso
        # quebraria o relatório por categoria no Dashboard).
        DIESEL = "DIESEL", "Diesel"
        MANUTENCAO_MAQUINA = "MANUTENCAO_MAQUINA", "Manutenção de máquina/veículo"
        ALIMENTACAO = "ALIMENTACAO", "Alimentação"
        INSUMOS_GADO = "INSUMOS_GADO", "Sal mineral / remédios / insumos do gado"
        ADIANTAMENTO = "ADIANTAMENTO", "Adiantamento (funcionário)"
        INTERNET_ENERGIA = "INTERNET_ENERGIA", "Internet / Energia"
        SERRARIA_MADEIRA = "SERRARIA_MADEIRA", "Serraria / Madeira"
        FGTS_INSS = "FGTS_INSS", "FGTS / INSS"
        COMPRA_GADO = "COMPRA_GADO", "Compra de gado"
        GASOLINA = "GASOLINA", "Gasolina"
        SALARIO = "SALARIO", "Salário"
        PECAS_OFICINA = "PECAS_OFICINA", "Peças / Oficina"
        CONTABILIDADE_IMPOSTOS = "CONTABILIDADE_IMPOSTOS", "Contabilidade / Impostos"
        OBRAS_CONSTRUCAO = "OBRAS_CONSTRUCAO", "Obras / Construção"
        ARRENDAMENTO_RECEBIDO = "ARRENDAMENTO_RECEBIDO", "Arrendamento recebido"
        # Adicionada em 19/11: faltava categoria de receita pra venda de
        # máquina/veículo (só existia venda de gado). Usa o campo `maquina`
        # (já existente, opcional) pra dizer qual máquina/veículo foi
        # vendido — não criei campo novo pra isso.
        VENDA_MAQUINA_VEICULO = "VENDA_MAQUINA_VEICULO", "Venda de máquina/veículo"

    class FormaPagamento(models.TextChoices):
        DINHEIRO = "DINHEIRO", "Dinheiro"
        PIX = "PIX", "Pix"
        TRANSFERENCIA = "TRANSFERENCIA", "Transferência"
        BOLETO = "BOLETO", "Boleto"
        CARTAO = "CARTAO", "Cartão"
        CHEQUE = "CHEQUE", "Cheque"
        OUTROS = "OUTROS", "Outros (ex: troca/permuta)"

    data = models.DateField()
    categoria = models.CharField(max_length=24, choices=Categoria.choices)
    tipo = models.CharField(max_length=10, choices=Tipo.choices, default=Tipo.DESPESA)
    descricao = models.CharField(max_length=255)
    fornecedor = models.CharField(max_length=150, blank=True)
    valor = models.DecimalField(max_digits=12, decimal_places=2)
    forma_pagamento = models.CharField(max_length=15, choices=FormaPagamento.choices, blank=True)
    maquina = models.ForeignKey(
        "maquinas.Maquina",
        null=True,
        blank=True,
        on_delete=models.PROTECT,  # não apagar máquina com gasto lançado — perderia o histórico
        related_name="lancamentos",
        help_text="Opcional — pra saber gasto por máquina (ex: diesel do MF 5285).",
    )
    obra = models.ForeignKey(
        "obras.Obra",
        null=True,
        blank=True,
        on_delete=models.PROTECT,  # não apagar obra com gasto lançado — perderia o histórico
        related_name="lancamentos",
        help_text="Opcional — preencher quando categoria for Cercas/Obras.",
    )
    animais_vendidos = models.ManyToManyField(
        "rebanho.Animal",
        blank=True,
        related_name="lancamentos_venda",
        help_text=(
            "Preencher quando a categoria for Venda de gado. Ao salvar, cada "
            "animal selecionado sai do rebanho ativo (status = Vendido, "
            "data_saida = data do lançamento) automaticamente — ver sinal "
            "'_marcar_animais_vendidos' abaixo."
        ),
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    objects = LancamentoQuerySet.as_manager()

    class Meta:
        verbose_name = "Lançamento"
        verbose_name_plural = "Lançamentos"
        ordering = ["-data"]

    def __str__(self):
        return f"{self.data} — {self.get_categoria_display()} — R$ {self.valor}"

    def save(self, *args, **kwargs):
        """Mesma ideia do sinal de animais_vendidos, mas pra máquina/veículo:
        aqui é FK simples (não M2M), então não dá pra usar m2m_changed —
        comparamos com o estado anterior no banco pra saber se a máquina
        vinculada mudou antes de decidir quem marcar como Vendida e quem
        reativar."""
        maquina_antiga_id = None
        if self.pk:
            anterior = Lancamento.objects.filter(pk=self.pk).values("categoria", "maquina_id").first()
            if anterior and anterior["categoria"] == self.Categoria.VENDA_MAQUINA_VEICULO:
                maquina_antiga_id = anterior["maquina_id"]

        super().save(*args, **kwargs)

        maquina_nova_id = (
            self.maquina_id if self.categoria == self.Categoria.VENDA_MAQUINA_VEICULO else None
        )

        if maquina_antiga_id and maquina_antiga_id != maquina_nova_id:
            _reativar_maquina_se_livre(maquina_antiga_id, excluir_lancamento=self.pk)

        if maquina_nova_id:
            from apps.maquinas.models import Maquina

            Maquina.objects.filter(pk=maquina_nova_id).update(
                status=Maquina.Status.VENDIDA, data_saida=self.data
            )

    def delete(self, *args, **kwargs):
        maquina_id = (
            self.maquina_id if self.categoria == self.Categoria.VENDA_MAQUINA_VEICULO else None
        )
        pk = self.pk
        super().delete(*args, **kwargs)
        if maquina_id:
            _reativar_maquina_se_livre(maquina_id, excluir_lancamento=pk)


def _reativar_maquina_se_livre(maquina_id, excluir_lancamento=None):
    """Só reativa a máquina se ela não estiver mais ligada a NENHUM outro
    lançamento de venda — evita reativar por engano quando há mais de um
    lançamento de venda apontando pra mesma máquina (ex: correção de
    duplicata)."""
    from apps.maquinas.models import Maquina

    ainda_vendida = Lancamento.objects.filter(
        maquina_id=maquina_id, categoria=Lancamento.Categoria.VENDA_MAQUINA_VEICULO
    )
    if excluir_lancamento:
        ainda_vendida = ainda_vendida.exclude(pk=excluir_lancamento)
    if not ainda_vendida.exists():
        Maquina.objects.filter(pk=maquina_id).update(status=Maquina.Status.ATIVA, data_saida=None)


@receiver(m2m_changed, sender=Lancamento.animais_vendidos.through)
def _marcar_animais_vendidos(sender, instance, action, reverse, pk_set, **kwargs):
    """Dá baixa automática no rebanho quando um animal é ligado a um
    lançamento de venda. Decisão de 19/11: a venda de gado é registrada em
    Financeiro (um lançamento pode cobrir vários animais de um lote), e é
    esse vínculo que tira o animal do estoque ativo — não existe mais
    nenhum outro lugar no sistema pra isso (EventoVida.VENDA/MORTE existem
    como tipo mas nunca tiveram lógica associada; ver TODO futuro).

    Só reage ao lado "de cá" (lancamento.animais_vendidos.add/remove) —
    `reverse=True` seria animal.lancamentos_venda.add(...), caminho que a
    tela não usa.
    """
    if reverse:
        return

    from apps.rebanho.models import Animal

    if action == "post_add":
        Animal.objects.filter(pk__in=pk_set).update(
            status=Animal.Status.VENDIDO, data_saida=instance.data
        )
    elif action == "post_remove":
        # Só reativa o animal se ele não estiver ligado a NENHUM outro
        # lançamento de venda (pode ter sido removido por engano de um
        # lançamento duplicado, por exemplo).
        for animal in Animal.objects.filter(pk__in=pk_set):
            if not animal.lancamentos_venda.exclude(pk=instance.pk).exists():
                animal.status = Animal.Status.ATIVO
                animal.data_saida = None
                animal.save(update_fields=["status", "data_saida"])
