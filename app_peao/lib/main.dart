import 'package:material_ui/material_ui.dart';

import 'services/auth_storage.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'tema.dart';

void main() {
  runApp(const AppPeao());
}

class AppPeao extends StatelessWidget {
  const AppPeao({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Fazenda Bela Vista — Campo',
      theme: temaFazenda,
      home: const _TelaInicial(),
      debugShowCheckedModeBanner: false,
    );
  }
}

/// Decide, na abertura do app, se mostra login ou já vai direto pra tela
/// principal (token salvo de uma sessão anterior).
class _TelaInicial extends StatelessWidget {
  const _TelaInicial();

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<String?>(
      future: AuthStorage.getToken(),
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        return snapshot.data != null ? const HomeScreen() : const LoginScreen();
      },
    );
  }
}
