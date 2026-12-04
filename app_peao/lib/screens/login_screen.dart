import 'package:material_ui/material_ui.dart';

import '../services/api.dart';
import '../services/auth_storage.dart';
import '../services/db.dart';
import 'home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _usuarioController = TextEditingController();
  final _senhaController = TextEditingController();
  bool _carregando = false;
  bool _senhaVisivel = false;
  String? _erro;

  @override
  void initState() {
    super.initState();
    _preencherCredenciaisSalvas();
  }

  Future<void> _preencherCredenciaisSalvas() async {
    final credenciais = await AuthStorage.getCredenciaisSalvas();
    if (credenciais == null || !mounted) return;
    final (usuario, senha) = credenciais;
    setState(() {
      _usuarioController.text = usuario;
      _senhaController.text = senha;
    });
  }

  Future<void> _entrar() async {
    setState(() {
      _carregando = true;
      _erro = null;
    });
    try {
      final token = await Api.login(_usuarioController.text.trim(), _senhaController.text);
      await AuthStorage.salvar(token, _usuarioController.text.trim());
      await AuthStorage.salvarCredenciais(_usuarioController.text.trim(), _senhaController.text);

      // Baixa a lista de animais agora que tem sinal, pra ficar disponível
      // depois mesmo sem internet (o peão escolhe o animal offline).
      try {
        final animais = await Api.listarAnimais(token);
        await AppDb.substituirAnimaisCache(animais);
      } catch (_) {
        // Se isso falhar não impede o login — só significa que a lista de
        // animais pode estar desatualizada até a próxima sincronização.
      }

      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const HomeScreen()),
      );
    } catch (e) {
      setState(() {
        _erro = e is ApiException ? e.mensagem : 'Erro inesperado. Tente de novo.';
      });
    } finally {
      if (mounted) setState(() => _carregando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Fazenda Bela Vista',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Registro de campo',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 14, color: Colors.grey),
                ),
                const SizedBox(height: 32),
                TextField(
                  controller: _usuarioController,
                  decoration: const InputDecoration(labelText: 'Usuário', border: OutlineInputBorder()),
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _senhaController,
                  decoration: InputDecoration(
                    labelText: 'Senha',
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      tooltip: _senhaVisivel ? 'Ocultar senha' : 'Mostrar senha',
                      icon: Icon(_senhaVisivel ? Icons.visibility_off : Icons.visibility),
                      onPressed: () => setState(() => _senhaVisivel = !_senhaVisivel),
                    ),
                  ),
                  obscureText: !_senhaVisivel,
                  onSubmitted: (_) => _entrar(),
                ),
                if (_erro != null) ...[
                  const SizedBox(height: 12),
                  Text(_erro!, style: const TextStyle(color: Colors.red)),
                ],
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: _carregando ? null : _entrar,
                  style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
                  child: _carregando
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Text('Entrar'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
