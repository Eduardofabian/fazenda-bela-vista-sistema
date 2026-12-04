import 'package:shared_preferences/shared_preferences.dart';

/// Guarda o token de login no dispositivo — assim o peão loga uma vez e
/// o app continua autenticado mesmo depois de reabrir sem sinal.
class AuthStorage {
  static const _chaveToken = 'token_auth';
  static const _chaveUsuario = 'usuario_logado';

  // Credenciais guardadas separado do token: o objetivo aqui é só
  // pré-preencher a tela de login (usuário e senha já escritos), mesmo
  // depois de um "Sair" — por isso `limpar()` (chamado no logout) NÃO
  // apaga essas duas chaves, só o token da sessão.
  static const _chaveUsuarioSalvo = 'usuario_salvo_login';
  static const _chaveSenhaSalva = 'senha_salva_login';

  static Future<void> salvar(String token, String usuario) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_chaveToken, token);
    await prefs.setString(_chaveUsuario, usuario);
  }

  static Future<void> salvarCredenciais(String usuario, String senha) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_chaveUsuarioSalvo, usuario);
    await prefs.setString(_chaveSenhaSalva, senha);
  }

  /// Usuário e senha da última vez que alguém logou com sucesso, pra
  /// pré-preencher os campos da tela de login.
  static Future<(String, String)?> getCredenciaisSalvas() async {
    final prefs = await SharedPreferences.getInstance();
    final usuario = prefs.getString(_chaveUsuarioSalvo);
    final senha = prefs.getString(_chaveSenhaSalva);
    if (usuario == null || senha == null) return null;
    return (usuario, senha);
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_chaveToken);
  }

  static Future<String?> getUsuario() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_chaveUsuario);
  }

  static Future<void> limpar() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_chaveToken);
    await prefs.remove(_chaveUsuario);
  }
}
