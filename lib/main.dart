import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'locale_provider.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => LocaleProvider()..initialize(),
      child: MaterialApp(
        title: 'Day 6 - State Management',
        theme: ThemeData(primarySwatch: Colors.indigo),
        home: const HomePage(),
      ),
    );
  }
}

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Day 6 - State Management')),
      body: Consumer<LocaleProvider>(
        builder: (context, localeProvider, child) {
          return Padding(
            padding: const EdgeInsets.all(16),
            child: Directionality(
              textDirection:
                  localeProvider.isRtl ? TextDirection.rtl : TextDirection.ltr,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildLanguagesSection(localeProvider),
                  const SizedBox(height: 24),
                  _buildTranslationsSection(localeProvider),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildLanguagesSection(LocaleProvider provider) {
    if (provider.languagesStatus == LoadStatus.loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (provider.languagesStatus == LoadStatus.error) {
      return _errorBox('Languages error: ${provider.languagesError}');
    }

    return Wrap(
      spacing: 8,
      children: provider.languages.map<Widget>((lang) {
        final isSelected = lang['code'] == provider.currentLanguageCode;
        return ChoiceChip(
          label: Text(lang['name']),
          selected: isSelected,
          onSelected: (_) => provider.switchLanguage(lang['code']),
          selectedColor: Colors.indigo,
          labelStyle: TextStyle(color: isSelected ? Colors.white : Colors.black),
        );
      }).toList(),
    );
  }

  Widget _buildTranslationsSection(LocaleProvider provider) {
    if (provider.translationsStatus == LoadStatus.loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (provider.translationsStatus == LoadStatus.error) {
      return _errorBox('Translations error: ${provider.translationsError}');
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          provider.t('appTitle'),
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        Text(provider.t('welcomeMessage'), style: const TextStyle(fontSize: 18)),
        const SizedBox(height: 8),
        Text(provider.t('description')),
        const SizedBox(height: 8),
        Text(provider.t('footerNote'), style: const TextStyle(color: Colors.grey)),
      ],
    );
  }

  Widget _errorBox(String message) {
    return Container(
      padding: const EdgeInsets.all(12),
      color: Colors.red[100],
      child: Text(message, style: const TextStyle(color: Colors.red)),
    );
  }
}