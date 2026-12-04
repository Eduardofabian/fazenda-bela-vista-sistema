import 'dart:io';

import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:uuid/uuid.dart';

import '../models/evento.dart';
import '../services/db.dart';
import '../services/sync_service.dart';

class NovoEventoScreen extends StatefulWidget {
  const NovoEventoScreen({super.key});

  @override
  State<NovoEventoScreen> createState() => _NovoEventoScreenState();
}

class _NovoEventoScreenState extends State<NovoEventoScreen> {
  String _tipo = 'NASCIMENTO';
  AnimalCache? _animalSelecionado;
  DateTime _data = DateTime.now();
  final _observacoesController = TextEditingController();
  String? _fotoPath;
  bool _salvando = false;

  List<AnimalCache> _animais = [];
  bool _carregandoAnimais = true;

  // Nascimento só faz sentido pra fêmea que já pode ter parido — evita o
  // peão escolher por engano um boi/touro/bezerro como "a vaca que pariu".
  static const _categoriasFemeas = {'VACA', 'NOVILHA'};

  List<AnimalCache> get _animaisFiltrados => _tipo == 'NASCIMENTO'
      ? _animais.where((a) => _categoriasFemeas.contains(a.categoria)).toList()
      : _animais;

  @override
  void initState() {
    super.initState();
    _carregarAnimaisCache();
  }

  Future<void> _carregarAnimaisCache() async {
    final animais = await AppDb.listarAnimaisCache();
    setState(() {
      _animais = animais;
      _carregandoAnimais = false;
    });
  }

  Future<void> _tirarFoto() async {
    final picker = ImagePicker();
    final XFile? arquivo = await picker.pickImage(source: ImageSource.camera, imageQuality: 70);
    if (arquivo == null) return;

    // Copia pra um lugar estável do app — o arquivo temporário da câmera
    // pode ser apagado pelo sistema antes de sincronizar.
    final diretorio = await getApplicationDocumentsDirectory();
    final nomeArquivo = '${const Uuid().v4()}${p.extension(arquivo.path)}';
    final destino = p.join(diretorio.path, 'eventos', nomeArquivo);
    await Directory(p.dirname(destino)).create(recursive: true);
    await File(arquivo.path).copy(destino);

    setState(() => _fotoPath = destino);
  }

  Future<void> _salvar() async {
    if (_animalSelecionado == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Escolhe o animal antes de salvar.')),
      );
      return;
    }

    setState(() => _salvando = true);

    final evento = Evento(
      uuid: const Uuid().v4(),
      tipo: _tipo,
      animalId: _animalSelecionado!.id,
      animalBrinco: _animalSelecionado!.numeroBrinco,
      data: DateFormat('yyyy-MM-dd').format(_data),
      fotoPath: _fotoPath,
      observacoes: _observacoesController.text.trim(),
      sincronizado: false,
      criadoEm: DateTime.now().toIso8601String(),
    );
    await AppDb.salvarEvento(evento);

    if (!mounted) return;
    Navigator.of(context).pop(true);

    // Tenta mandar na hora, sem travar a tela — se não tiver sinal, o
    // evento já está salvo e fica pendente até a próxima sincronização.
    SyncService.sincronizarPendentes();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Novo evento')),
      body: _carregandoAnimais
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Tipo de evento', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  SegmentedButton<String>(
                    segments: const [
                      ButtonSegment(value: 'NASCIMENTO', label: Text('Nascimento')),
                      ButtonSegment(value: 'MORTE', label: Text('Morte')),
                    ],
                    selected: {_tipo},
                    onSelectionChanged: (novo) => setState(() {
                      _tipo = novo.first;
                      // Troca de tipo pode invalidar o animal já escolhido
                      // (ex: tinha um touro selecionado e mudou pra Nascimento).
                      if (!_animaisFiltrados.contains(_animalSelecionado)) {
                        _animalSelecionado = null;
                      }
                    }),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    _tipo == 'NASCIMENTO' ? 'Qual vaca pariu?' : 'Animal',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  if (_tipo == 'NASCIMENTO') ...[
                    const SizedBox(height: 4),
                    const Text(
                      'O bezerro ainda não existe no sistema — escolhe a mãe. '
                      'O cadastro do bezerro é feito depois, no painel.',
                      style: TextStyle(fontSize: 12, color: Colors.black54),
                    ),
                  ],
                  const SizedBox(height: 8),
                  if (_animais.isEmpty)
                    const Text(
                      'Nenhum animal na lista local. Conecta numa internet e faz login de novo pra atualizar.',
                      style: TextStyle(color: Colors.red),
                    )
                  else if (_animaisFiltrados.isEmpty)
                    const Text(
                      'Nenhuma vaca/novilha na lista local. Conecta numa internet e faz login de novo pra atualizar.',
                      style: TextStyle(color: Colors.red),
                    )
                  else
                    DropdownButtonFormField<AnimalCache>(
                      initialValue: _animalSelecionado,
                      decoration: const InputDecoration(border: OutlineInputBorder()),
                      hint: const Text('Escolhe pelo número do brinco'),
                      items: _animaisFiltrados
                          .map((a) => DropdownMenuItem(value: a, child: Text(a.rotulo)))
                          .toList(),
                      onChanged: (valor) => setState(() => _animalSelecionado = valor),
                    ),
                  const SizedBox(height: 20),
                  const Text('Data', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: () async {
                      final escolhida = await showDatePicker(
                        context: context,
                        initialDate: _data,
                        firstDate: DateTime(2020),
                        lastDate: DateTime.now(),
                      );
                      if (escolhida != null) setState(() => _data = escolhida);
                    },
                    child: Text(DateFormat('dd/MM/yyyy').format(_data)),
                  ),
                  const SizedBox(height: 20),
                  const Text('Foto (opcional)', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  if (_fotoPath != null)
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.file(File(_fotoPath!), height: 160, fit: BoxFit.cover),
                    ),
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    onPressed: _tirarFoto,
                    icon: const Icon(Icons.camera_alt),
                    label: Text(_fotoPath == null ? 'Tirar foto' : 'Tirar outra foto'),
                  ),
                  const SizedBox(height: 20),
                  const Text('Observações (opcional)', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _observacoesController,
                    maxLines: 3,
                    decoration: const InputDecoration(border: OutlineInputBorder()),
                  ),
                  const SizedBox(height: 28),
                  FilledButton(
                    onPressed: _salvando ? null : _salvar,
                    style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
                    child: _salvando
                        ? const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Text('Salvar'),
                  ),
                ],
              ),
            ),
    );
  }
}
