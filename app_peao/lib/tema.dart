import 'package:material_ui/material_ui.dart';

/// Paleta espelhando o painel web (app/globals.css do frontend). Mantém os
/// mesmos nomes/tons — se a cor mudar lá, muda aqui também.
class Cores {
  static const mato900 = Color(0xFF0F1F12);
  static const mato800 = Color(0xFF16281A);
  static const mato700 = Color(0xFF203A26);
  static const mato600 = Color(0xFF2E5233);
  static const grama500 = Color(0xFF4CAF42);
  static const grama600 = Color(0xFF3F9637);
  static const terra600 = Color(0xFF9A4B2C);
  static const terra700 = Color(0xFF7D3C23);
  static const alerta600 = Color(0xFFA8352B);
  static const alerta700 = Color(0xFF8C2A21);
  static const papel = Color(0xFFFFFFFF);
  static const linha = Color(0xFFE6E4DE);
  static const textoSutil = Color(0xFF6B6A62);
  static const fundo = Color(0xFFF7F7F4);
  static const foreground = Color(0xFF131313);
}

final temaFazenda = ThemeData(
  useMaterial3: true,
  scaffoldBackgroundColor: Cores.fundo,
  colorScheme: const ColorScheme.light(
    primary: Cores.grama500,
    onPrimary: Colors.white,
    secondary: Cores.terra600,
    onSecondary: Colors.white,
    surface: Cores.papel,
    onSurface: Cores.foreground,
    error: Cores.alerta600,
    onError: Colors.white,
  ),
  appBarTheme: const AppBarTheme(
    backgroundColor: Cores.mato800,
    foregroundColor: Colors.white,
    elevation: 0,
    centerTitle: false,
  ),
  cardTheme: CardThemeData(
    elevation: 0,
    color: Cores.papel,
    surfaceTintColor: Colors.transparent,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(10),
      side: const BorderSide(color: Cores.linha),
    ),
    margin: const EdgeInsets.only(bottom: 8),
  ),
  floatingActionButtonTheme: const FloatingActionButtonThemeData(
    backgroundColor: Cores.grama500,
    foregroundColor: Colors.white,
    extendedTextStyle: TextStyle(fontWeight: FontWeight.w600),
  ),
  elevatedButtonTheme: ElevatedButtonThemeData(
    style: ElevatedButton.styleFrom(
      backgroundColor: Cores.grama500,
      foregroundColor: Colors.white,
      elevation: 0,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: OutlinedButton.styleFrom(
      foregroundColor: Cores.mato700,
      side: const BorderSide(color: Cores.linha),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
    ),
  ),
  inputDecorationTheme: InputDecorationTheme(
    filled: true,
    fillColor: Cores.papel,
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(8),
      borderSide: const BorderSide(color: Cores.linha),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(8),
      borderSide: const BorderSide(color: Cores.linha),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(8),
      borderSide: const BorderSide(color: Cores.mato600, width: 1.5),
    ),
  ),
  textTheme: const TextTheme(
    titleLarge: TextStyle(fontWeight: FontWeight.w600, color: Cores.mato800),
    titleMedium: TextStyle(fontWeight: FontWeight.w600, color: Cores.mato800),
    bodyMedium: TextStyle(color: Cores.foreground),
    bodySmall: TextStyle(color: Cores.textoSutil),
  ),
);
