import 'package:flutter/material.dart';
import 'locale_service.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Day 5 - HTTP Integration',
      theme: ThemeData(primarySwatch: Colors.indigo),
      home: const HomePage(),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final LocaleService _localeService = LocaleService();

  bool isLoading = false;
  String? errorMessage;
  Map<String, dynamic>? translations;
  List<dynamic>? languages;

  Future<void> loadLanguages() async {
    setState(() {
      isLoading = true;
      errorMessage = null;
    });

    try {
      final result = await _localeService.getLanguages();
      setState(() {
        languages = result;
        isLoading = false;
      });
    } catch (e) {
      setState(() {
        errorMessage = e.toString();
        isLoading = false;
      });
    }
  }

  Future<void> loadTranslations(String langCode) async {
    setState(() {
      isLoading = true;
      errorMessage = null;
    });

    try {
      final result = await _localeService.getTranslations(langCode);
      setState(() {
        translations = result;
        isLoading = false;
      });
    } catch (e) {
      setState(() {
        errorMessage = e.toString();
        isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Day 5 - HTTP Integration')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ElevatedButton(
              onPressed: loadLanguages,
              child: const Text('Fetch Language Manifest'),
            ),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => loadTranslations('bn'),
              child: const Text('Fetch Bangla Translations'),
            ),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => loadTranslations('bn'),
              child: const Text('Fetch Bangla AGAIN (test cache)'),
            ),
            const SizedBox(height: 24),

            if (isLoading) const Center(child: CircularProgressIndicator()),

            if (errorMessage != null)
              Container(
                padding: const EdgeInsets.all(12),
                color: Colors.red[100],
                child: Text(
                  'Error: $errorMessage',
                  style: const TextStyle(color: Colors.red),
                ),
              ),

            if (languages != null)
              Text('Languages: ${languages!.map((l) => l['name']).join(', ')}'),

            const SizedBox(height: 12),

            if (translations != null)
              Text('Translations: $translations'),
          ],
        ),
      ),
    );
  }
}