import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:material_ui/material_ui.dart';

import '../models/evento.dart';
import '../services/api.dart';
import '../services/auth_storage.dart';
import '../services/db.dart';
import '../services/sync_service.dart';
import '../tema.dart';
import 'login_screen.dart';
import 'novo_evento_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

/// Sincroniza sozinho, sem o peão precisar lembrar de apertar nada: toda
/// vez que o app abre ou volta pro primeiro plano (WidgetsBindingObserver),
/// e toda vez que o celular ganha conectividade de novo (connectivity_plus).
/// O botão manual continua existindo como reforço, caso os dois gatilhos
/// automáticos não peguem por algum motivo.
class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  List<Evento> _eventos = [];
  bool _sincronizando = false;
  bool _atualizandoAnimais = false;
  StreamSubscription<List<ConnectivityResult>>? _assinaturaConectividade;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _carregar();
    // Tenta sincronizar assim que abre o app, caso tenha pendência de uma
    // sessão anterior sem sinal.
    _sincronizar(mostrarMensagem: false);

    _assinaturaConectividade = Connectivity().onConnectivityChanged.listen((resultados) {
      final semRedeNenhuma = resultados.every((r) => r == ConnectivityResult.none);
      if (!semRedeNenhuma) _sincronizar(mostrarMensagem: false);
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _assinaturaConectividade?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // App voltou de ter ficado em segundo plano (peão abriu outro app,
    // recebeu uma ligação, etc.) — aproveita pra tentar sincronizar de novo.
    if (state == AppLifecycleState.resumed) {
      _sincronizar(mostrarMensagem: false);
    }
  }

  Future<void> _carregar() async {
    final eventos = await AppDb.listarEventos();
    setState(() => _eventos = eventos);
  }

  Future<void> _sincronizar({bool mostrarMensagem = true}) async {
    // Evita rodar duas sincronizações ao mesmo tempo — pode acontecer de o
    // app voltar do segundo plano bem na hora que a conectividade muda.
    if (_sincronizando) return;
    setState(() => _sincronizando = true);
    final resultado = await SyncService.sincronizarPendentes();
    await _carregar();
    if (!mounted) return;
    setState(() => _sincronizando = false);

    if (!mostrarMensagem) return;
    final mensagem = resultado.erro != null
        ? resultado.erro!
        : resultado.enviados == 0
            ? 'Nada pra sincronizar.'
            : '${resultado.enviados} evento(s) sincronizado(s).';
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(mensagem)));
  }

  /// Baixa a lista de animais de novo sem precisar sair da conta — pra
  /// quando um animal novo foi cadastrado no painel/admin depois do login.
  Future<void> _atualizarAnimais() async {
    final token = await AuthStorage.getToken();
    if (token == null) return;

    setState(() => _atualizandoAnimais = true);
    try {
      final animais = await Api.listarAnimais(token);
      await AppDb.substituirAnimaisCache(animais);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Lista de animais atualizada.')));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Não deu pra atualizar agora. Confere sua internet.')),
      );
    } finally {
      if (mounted) setState(() => _atualizandoAnimais = false);
    }
  }

  Future<void> _sair() async {
    await AuthStorage.limpar();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final pendentes = _eventos.where((e) => !e.sincronizado).length;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Eventos do rebanho'),
        actions: [
          IconButton(
            tooltip: 'Sincronizar agora',
            onPressed: _sincronizando ? null : () => _sincronizar(),
            icon: _sincronizando
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : const Icon(Icons.sync),
          ),
          IconButton(
            tooltip: 'Atualizar lista de animais',
            onPressed: _atualizandoAnimais ? null : _atualizarAnimais,
            icon: _atualizandoAnimais
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : const Icon(Icons.pets),
          ),
          IconButton(tooltip: 'Sair', onPressed: _sair, icon: const Icon(Icons.logout)),
        ],
      ),
      body: Column(
        children: [
          _BarraDeStatus(sincronizando: _sincronizando, pendentes: pendentes),
          Expanded(
            child: _eventos.isEmpty
                ? const Center(
                    child: Text(
                      'Nenhum evento lançado ainda.',
                      style: TextStyle(color: Cores.textoSutil),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: _eventos.length,
                    itemBuilder: (context, index) {
                      final evento = _eventos[index];
                      final ehNascimento = evento.tipo == 'NASCIMENTO';
                      return Card(
                        child: ListTile(
                          leading: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: (ehNascimento ? Cores.grama600 : Cores.alerta600)
                                  .withValues(alpha: 0.1),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              ehNascimento ? Icons.cake_outlined : Icons.heart_broken_outlined,
                              color: ehNascimento ? Cores.grama600 : Cores.alerta600,
                              size: 20,
                            ),
                          ),
                          title: Text(
                            '${ehNascimento ? "Nascimento" : "Morte"} — brinco ${evento.animalBrinco}',
                            style: const TextStyle(fontWeight: FontWeight.w600, color: Cores.foreground),
                          ),
                          subtitle: Text(evento.data, style: const TextStyle(color: Cores.textoSutil)),
                          trailing: Icon(
                            evento.sincronizado ? Icons.cloud_done_outlined : Icons.cloud_upload_outlined,
                            color: evento.sincronizado ? Cores.grama600 : Cores.terra600,
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          final salvou = await Navigator.of(context).push<bool>(
            MaterialPageRoute(builder: (_) => const NovoEventoScreen()),
          );
          if (salvou == true) _carregar();
        },
        icon: const Icon(Icons.add),
        label: const Text('Novo evento'),
      ),
    );
  }
}

/// Barra sempre visível (não só quando dá problema) — pra quem não entende
/// de tecnologia bastar olhar a cor: verde = tudo certo, laranja = tem
/// coisa esperando sinal, cinza = sincronizando agora. Não precisa clicar
/// em nada pra saber o estado.
class _BarraDeStatus extends StatelessWidget {
  final bool sincronizando;
  final int pendentes;

  const _BarraDeStatus({required this.sincronizando, required this.pendentes});

  @override
  Widget build(BuildContext context) {
    final IconData icone;
    final Color cor;
    final String texto;

    if (sincronizando) {
      icone = Icons.sync;
      cor = Cores.textoSutil;
      texto = 'Sincronizando...';
    } else if (pendentes > 0) {
      icone = Icons.cloud_upload_outlined;
      cor = Cores.terra700;
      texto = '$pendentes evento(s) ainda não sincronizado(s) — fica salvo no celular até ter sinal.';
    } else {
      icone = Icons.cloud_done_outlined;
      cor = Cores.grama600;
      texto = 'Tudo sincronizado.';
    }

    return Container(
      width: double.infinity,
      color: cor.withValues(alpha: 0.1),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icone, size: 16, color: cor),
          const SizedBox(width: 8),
          Flexible(
            child: Text(
              texto,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: cor, fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}
