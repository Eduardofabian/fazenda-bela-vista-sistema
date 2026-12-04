"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from rest_framework.authtoken.views import ObtainAuthToken


def health(request):
    """Endpoint bem barato (sem auth, sem banco) pro app do peão confirmar
    que o backend está de pé antes de tentar sincronizar de verdade — só
    ter sinal de rede não quer dizer que o servidor responde."""
    return JsonResponse({"ok": True})


class LoginView(ObtainAuthToken):
    """Login da API: POST {"username", "password"} -> {"token": "..."}.

    authentication_classes = [] desliga a SessionAuthentication herdada do
    DRF só pra esta view: sem isso, se quem chama já tiver um cookie de
    sessão válido do /admin/ no mesmo navegador, o DRF exige um CSRF token
    que o login nunca envia, e a requisição cai com 403 mesmo com usuário e
    senha certos."""

    authentication_classes = []


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="api-health"),
    path("api/auth-token/", LoginView.as_view(), name="api-auth-token"),
    path("api/rebanho/", include("apps.rebanho.urls")),
    path("api/financeiro/", include("apps.financeiro.urls")),
    path("api/maquinas/", include("apps.maquinas.urls")),
    path("api/rh/", include("apps.rh.urls")),
    path("api/obras/", include("apps.obras.urls")),
]

if settings.DEBUG:
    # Em produção o Caddy serve /media/ direto do volume compartilhado
    # (ver Caddyfile) — isto aqui é só pra dev local sem Docker.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
