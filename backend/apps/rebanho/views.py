from django.db.models import OuterRef, Q, Subquery
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.response import Response

from .models import Animal, CicloReprodutivo, CotacaoMercado, EventoVida, RegistroSaude
from .serializers import (
    AnimalSerializer,
    CicloReprodutivoSerializer,
    CotacaoMercadoSerializer,
    EventoVidaSerializer,
    RegistroSaudeSerializer,
)


class AnimalViewSet(viewsets.ModelViewSet):
    # Mantido mesmo com get_queryset() abaixo: o DefaultRouter usa esse
    # atributo de classe só pra inferir o nome da rota (basename) ao montar
    # urlpatterns — sem ele, o import de config/urls.py quebra e derruba o
    # site inteiro (foi exatamente o que aconteceu em produção em 07/12).
    queryset = Animal.objects.all()
    serializer_class = AnimalSerializer

    def get_queryset(self):
        # Anota a data do último parto numa única query (subquery correlacionada)
        # em vez de deixar `Animal.data_ultimo_parto` consultar o banco uma vez
        # por animal — com os 349 animais reais da fazenda isso era 350 queries
        # pra listar o rebanho (confirmado em produção em 07/12, 0.42s só na
        # serialização). Mesma condição Q usada em `filhos_events_mais_recente`.
        ultimo_parto_sq = (
            EventoVida.objects.filter(tipo=EventoVida.Tipo.NASCIMENTO)
            .filter(Q(animal_id=OuterRef("pk")) | Q(animal__mae_id=OuterRef("pk")))
            .order_by("-data")
            .values("data")[:1]
        )
        return Animal.objects.annotate(_data_ultimo_parto_anotada=Subquery(ultimo_parto_sq))


class EventoVidaViewSet(viewsets.ModelViewSet):
    """Endpoint que o app do peão usa pra lançar nascimento/morte/etc.

    Idempotência de sync: o celular manda `uuid_origem` gerado localmente no
    momento do lançamento (mesmo offline). Se o app reenviar o mesmo evento
    (ex: internet caiu antes de confirmar o envio), a API detecta pelo UUID
    e devolve o registro já existente em vez de duplicar.
    """

    queryset = EventoVida.objects.select_related("animal", "criado_por").all()
    serializer_class = EventoVidaSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        tipo = self.request.query_params.get("tipo")
        if tipo:
            qs = qs.filter(tipo=tipo)
        return qs

    def create(self, request, *args, **kwargs):
        uuid_origem = request.data.get("uuid_origem")
        if uuid_origem:
            existente = EventoVida.objects.filter(uuid_origem=uuid_origem).first()
            if existente is not None:
                serializer = self.get_serializer(existente)
                return Response(serializer.data, status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(criado_por=self.request.user, sincronizado_em=timezone.now())


class CicloReprodutivoViewSet(viewsets.ModelViewSet):
    queryset = CicloReprodutivo.objects.select_related("vaca", "bezerro").all()
    serializer_class = CicloReprodutivoSerializer


class RegistroSaudeViewSet(viewsets.ModelViewSet):
    queryset = RegistroSaude.objects.select_related("animal").all()
    serializer_class = RegistroSaudeSerializer


class CotacaoMercadoViewSet(viewsets.ModelViewSet):
    queryset = CotacaoMercado.objects.all()
    serializer_class = CotacaoMercadoSerializer
