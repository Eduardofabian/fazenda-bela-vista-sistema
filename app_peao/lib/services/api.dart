import 'dart:convert';
import 'package:http/http.dart' as http;

import '../models/evento.dart';

class ApiException implements Exception {
  final String mensagem;
  ApiException(this.mensagem);
  @override
  String toString() => mensagem;
}

/// Tudo que fala com o backend Django.
///
/// baseUrl: "10.0.2.2" é o endereço especial que o EMULADOR Android usa pra
/// chegar no "localhost" da própria máquina onde ele roda — não é o IP da
/// rede. Isso só serve pra testar no emulador. Num celular físico ou em
/// produção, troca pela URL real (ex: "https://fazendabelavista.com.br").
class Api {
  static const String baseUrl = 'http://10.0.2.2:8000';

  /// Confirma que o backend está respondendo de verdade — "tem wifi/dados
  /// ligado" não é a mesma coisa que "o servidor responde" (rede local sem
  /// saída pra internet, servidor fora do ar, etc). Usado antes de disparar
  /// sincronização automática, pra não ficar tentando (e falhando) toda
  /// hora à toa. Timeout curto de propósito — isso roda sozinho, sem o
  /// peão saber, então não pode travar o app esperando.
  static Future<bool> estaOnline() async {
    try {
      final resposta = await http
          .get(Uri.parse('$baseUrl/api/health/'))
          .timeout(const Duration(seconds: 4));
      return resposta.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  static Future<String> login(String usuario, String senha) async {
    http.Response resposta;
    try {
      resposta = await http.post(
        Uri.parse('$baseUrl/api/auth-token/'),
        body: {'username': usuario, 'password': senha},
      );
    } catch (_) {
      throw ApiException('Não foi possível conectar ao servidor. Verifique sua internet.');
    }

    if (resposta.statusCode == 200) {
      final dados = jsonDecode(resposta.body) as Map<String, dynamic>;
      return dados['token'] as String;
    }
    throw ApiException('Usuário ou senha incorretos.');
  }

  static Future<List<AnimalCache>> listarAnimais(String token) async {
    final resposta = await http.get(
      Uri.parse('$baseUrl/api/rebanho/animais/'),
      headers: {'Authorization': 'Token $token'},
    );
    if (resposta.statusCode != 200) {
      throw ApiException('Não foi possível carregar a lista de animais.');
    }
    final corpo = jsonDecode(resposta.body);
    // A API pagina as listas ({"results": [...]}); sem paginação vem a lista direto.
    final List<dynamic> lista = corpo is Map && corpo.containsKey('results')
        ? corpo['results'] as List<dynamic>
        : corpo as List<dynamic>;
    return lista
        .map((item) => AnimalCache(
              id: item['id'] as int,
              numeroBrinco: (item['numero_brinco'] as String?) ?? '',
              categoria: (item['categoria'] as String?) ?? '',
            ))
        .toList();
  }

  /// Envia um evento pro servidor. Idempotente pelo lado do backend (mesmo
  /// uuid_origem reenviado não duplica), então é seguro chamar de novo se a
  /// conexão cair no meio.
  static Future<bool> enviarEvento(String token, Evento evento) async {
    final uri = Uri.parse('$baseUrl/api/rebanho/eventos-vida/');
    final request = http.MultipartRequest('POST', uri);
    request.headers['Authorization'] = 'Token $token';
    request.fields['animal'] = evento.animalId.toString();
    request.fields['tipo'] = evento.tipo;
    request.fields['data'] = evento.data;
    request.fields['uuid_origem'] = evento.uuid;
    if (evento.observacoes.isNotEmpty) {
      request.fields['observacoes'] = evento.observacoes;
    }
    if (evento.fotoPath != null) {
      request.files.add(await http.MultipartFile.fromPath('foto', evento.fotoPath!));
    }

    final streamed = await request.send();
    final resposta = await http.Response.fromStream(streamed);
    return resposta.statusCode == 200 || resposta.statusCode == 201;
  }
}
