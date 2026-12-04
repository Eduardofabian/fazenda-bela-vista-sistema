import 'api.dart';
import 'auth_storage.dart';
import 'db.dart';

class ResultadoSync {
  final int enviados;
  final int falhas;
  final String? erro; // erro geral (ex: sem internet), null se rodou normal
  ResultadoSync({required this.enviados, required this.falhas, this.erro});
}

/// Varre os eventos pendentes (criados offline, ainda não confirmados pelo
/// servidor) e tenta mandar cada um. Cada evento é independente — se um
/// falhar (sem sinal, por exemplo), os outros nem são tentados, porque
/// provavelmente é a mesma causa (sem internet) pra todos.
class SyncService {
  static Future<ResultadoSync> sincronizarPendentes() async {
    final token = await AuthStorage.getToken();
    if (token == null) {
      return ResultadoSync(enviados: 0, falhas: 0, erro: 'Não está logado.');
    }

    final pendentes = await AppDb.listarPendentes();
    if (pendentes.isEmpty) {
      return ResultadoSync(enviados: 0, falhas: 0);
    }

    // Confirma que o backend responde antes de tentar — evita ficar
    // tentando (e falhando devagar, um por um) quando o celular tem rede
    // mas sem saída de verdade pra internet (wifi sem sinal, etc).
    if (!await Api.estaOnline()) {
      return ResultadoSync(
        enviados: 0,
        falhas: pendentes.length,
        erro: 'Sem conexão com o servidor.',
      );
    }

    int enviados = 0;

    for (final evento in pendentes) {
      try {
        final sucesso = await Api.enviarEvento(token, evento);
        if (sucesso) {
          await AppDb.marcarSincronizado(evento.uuid);
          enviados++;
        }
      } catch (_) {
        // Provavelmente sem internet agora — para aqui e tenta de novo na
        // próxima sincronização, em vez de insistir nos outros que vão
        // falhar pelo mesmo motivo.
        return ResultadoSync(
          enviados: enviados,
          falhas: pendentes.length - enviados,
          erro: 'Sem conexão com o servidor.',
        );
      }
    }

    return ResultadoSync(enviados: enviados, falhas: pendentes.length - enviados);
  }
}
