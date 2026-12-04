import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

import '../models/evento.dart';

/// Banco local (SQLite) — é a "fila" que guarda os eventos criados offline
/// até conseguir mandar pro servidor, e o cache da lista de animais pra
/// poder escolher qual animal mesmo sem sinal.
class AppDb {
  static Database? _db;

  static Future<Database> _getDb() async {
    if (_db != null) return _db!;
    final caminho = p.join(await getDatabasesPath(), 'app_peao.db');
    _db = await openDatabase(
      caminho,
      version: 1,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE eventos (
            uuid TEXT PRIMARY KEY,
            tipo TEXT NOT NULL,
            animal_id INTEGER NOT NULL,
            animal_brinco TEXT NOT NULL,
            data TEXT NOT NULL,
            foto_path TEXT,
            observacoes TEXT NOT NULL,
            sincronizado INTEGER NOT NULL,
            criado_em TEXT NOT NULL
          )
        ''');
        await db.execute('''
          CREATE TABLE animais_cache (
            id INTEGER PRIMARY KEY,
            numero_brinco TEXT NOT NULL,
            categoria TEXT NOT NULL
          )
        ''');
      },
    );
    return _db!;
  }

  static Future<void> salvarEvento(Evento evento) async {
    final db = await _getDb();
    await db.insert(
      'eventos',
      evento.toMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  static Future<List<Evento>> listarEventos() async {
    final db = await _getDb();
    final linhas = await db.query('eventos', orderBy: 'criado_em DESC');
    return linhas.map(Evento.fromMap).toList();
  }

  static Future<List<Evento>> listarPendentes() async {
    final db = await _getDb();
    final linhas = await db.query('eventos', where: 'sincronizado = 0');
    return linhas.map(Evento.fromMap).toList();
  }

  static Future<void> marcarSincronizado(String uuid) async {
    final db = await _getDb();
    await db.update(
      'eventos',
      {'sincronizado': 1},
      where: 'uuid = ?',
      whereArgs: [uuid],
    );
  }

  static Future<void> substituirAnimaisCache(List<AnimalCache> animais) async {
    final db = await _getDb();
    await db.transaction((txn) async {
      await txn.delete('animais_cache');
      for (final animal in animais) {
        await txn.insert('animais_cache', animal.toMap());
      }
    });
  }

  static Future<List<AnimalCache>> listarAnimaisCache() async {
    final db = await _getDb();
    final linhas = await db.query('animais_cache', orderBy: 'numero_brinco');
    return linhas.map(AnimalCache.fromMap).toList();
  }
}
