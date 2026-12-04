/// Um evento de vida do animal (nascimento ou morte) lançado pelo peão em
/// campo, possivelmente sem sinal. Fica guardado no SQLite local até
/// sincronizar com o servidor.
class Evento {
  final String uuid; // gerado no celular, é a chave que evita duplicar no servidor
  final String tipo; // "NASCIMENTO" ou "MORTE"
  final int animalId;
  final String animalBrinco; // só pra mostrar na lista — o servidor não recebe isso
  final String data; // formato yyyy-MM-dd
  final String? fotoPath; // caminho local do arquivo de foto, se tiver
  final String observacoes;
  final bool sincronizado;
  final String criadoEm;

  Evento({
    required this.uuid,
    required this.tipo,
    required this.animalId,
    required this.animalBrinco,
    required this.data,
    required this.fotoPath,
    required this.observacoes,
    required this.sincronizado,
    required this.criadoEm,
  });

  Map<String, Object?> toMap() {
    return {
      'uuid': uuid,
      'tipo': tipo,
      'animal_id': animalId,
      'animal_brinco': animalBrinco,
      'data': data,
      'foto_path': fotoPath,
      'observacoes': observacoes,
      'sincronizado': sincronizado ? 1 : 0,
      'criado_em': criadoEm,
    };
  }

  factory Evento.fromMap(Map<String, Object?> map) {
    return Evento(
      uuid: map['uuid'] as String,
      tipo: map['tipo'] as String,
      animalId: map['animal_id'] as int,
      animalBrinco: map['animal_brinco'] as String,
      data: map['data'] as String,
      fotoPath: map['foto_path'] as String?,
      observacoes: map['observacoes'] as String,
      sincronizado: (map['sincronizado'] as int) == 1,
      criadoEm: map['criado_em'] as String,
    );
  }
}

/// Um animal da lista cacheada localmente (baixada quando tem sinal) pra
/// poder escolher qual animal lançar o evento mesmo offline.
class AnimalCache {
  final int id;
  final String numeroBrinco;
  final String categoria;

  AnimalCache({required this.id, required this.numeroBrinco, required this.categoria});

  Map<String, Object?> toMap() {
    return {'id': id, 'numero_brinco': numeroBrinco, 'categoria': categoria};
  }

  factory AnimalCache.fromMap(Map<String, Object?> map) {
    return AnimalCache(
      id: map['id'] as int,
      numeroBrinco: map['numero_brinco'] as String,
      categoria: map['categoria'] as String,
    );
  }

  String get rotulo => '${numeroBrinco.isEmpty ? "S/N" : numeroBrinco} ($categoria)';
}
