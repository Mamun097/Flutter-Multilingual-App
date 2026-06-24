import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'locale_provider.dart';
import 'theme/app_colors.dart';
import 'theme/app_fonts.dart';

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
        title: 'Multilingual Demo',
        theme: ThemeData(
          scaffoldBackgroundColor: AppColors.sand,
          colorScheme: ColorScheme.fromSeed(seedColor: AppColors.navy),
        ),
        debugShowCheckedModeBanner: false,
        builder: (context, child) {
          return Consumer<LocaleProvider>(
            builder: (context, provider, _) => Directionality(
              textDirection: provider.isRtl ? TextDirection.rtl : TextDirection.ltr,
              child: child!,
            ),
          );
        },
        home: const HomePage(),
      ),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      print('[Lifecycle] App resumed — revalidating current language');
      context.read<LocaleProvider>().revalidateCurrentLanguage();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<LocaleProvider>(
      builder: (context, provider, _) {
        final lang = provider.currentLanguageCode;

        return Scaffold(
          appBar: AppBar(
            backgroundColor: AppColors.navy,
            elevation: 0,
            title: Text(
              provider.translationsStatus == LoadStatus.loaded
                  ? provider.t('appTitle')
                  : 'Multilingual Demo',
              style: headingFont(lang, base: const TextStyle(fontSize: 20, color: AppColors.white)),
            ),
            actions: [
              _buildLanguageDropdown(provider, lang),
            ],
          ),
          body: SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: _buildBody(context, provider, lang),
            ),
          ),
        );
      },
    );
  }

  Widget _buildLanguageDropdown(LocaleProvider provider, String lang) {
    if (provider.languagesStatus != LoadStatus.loaded || provider.activeLanguages.isEmpty) {
      return const Padding(
        padding: EdgeInsets.only(right: 16),
        child: SizedBox(
          width: 20,
          height: 20,
          child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.gold),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.only(right: 12),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          value: provider.currentLanguageCode,
          dropdownColor: AppColors.white,
          icon: const Icon(Icons.arrow_drop_down, color: AppColors.gold),
          style: bodyFont(lang, base: const TextStyle(color: AppColors.navy, fontSize: 14)),
          items: provider.activeLanguages.map<DropdownMenuItem<String>>((langItem) {
            final code = langItem['code'] as String;
            return DropdownMenuItem<String>(
              value: code,
              child: Text(
                langItem['name'],
                style: bodyFont(code, base: const TextStyle(fontSize: 14)),
              ),
            );
          }).toList(),
          onChanged: (selectedCode) {
            if (selectedCode != null) {
              provider.switchLanguage(selectedCode);
            }
          },
        ),
      ),
    );
  }

  Widget _buildBody(BuildContext context, LocaleProvider provider, String lang) {
    if (provider.translationsStatus == LoadStatus.loading) {
      return const Center(child: CircularProgressIndicator(color: AppColors.teal));
    }

    if (provider.translationsStatus == LoadStatus.error) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.cloud_off, size: 48, color: AppColors.slate),
            const SizedBox(height: 12),
            Text(
              'Could not reach the server.',
              style: bodyFont(lang, base: const TextStyle(color: AppColors.slate)),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.teal),
              onPressed: () => provider.switchLanguage(lang),
              child: const Text('Retry', style: TextStyle(color: AppColors.white)),
            ),
          ],
        ),
      );
    }

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'SERVER-DRIVEN CONTENT',
            style: bodyFont(
              lang,
              base: const TextStyle(
                fontSize: 12,
                letterSpacing: 1.2,
                color: AppColors.teal,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppColors.white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 12, offset: const Offset(0, 4)),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(height: 4, width: 48, color: AppColors.gold, margin: const EdgeInsets.only(bottom: 16)),
                Text(
                  provider.t('welcomeMessage'),
                  style: headingFont(lang, base: const TextStyle(fontSize: 26, color: AppColors.navy)),
                ),
                const SizedBox(height: 12),
                Text(
                  provider.t('description'),
                  style: bodyFont(lang, base: const TextStyle(fontSize: 15, color: AppColors.navy, height: 1.5)),
                ),
                const SizedBox(height: 20),
                Divider(color: AppColors.sand, thickness: 1.5),
                const SizedBox(height: 12),
                Text(
                  provider.t('footerNote'),
                  style: bodyFont(
                    lang,
                    base: const TextStyle(fontSize: 13, color: AppColors.slate, fontStyle: FontStyle.italic),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          Text(
            'Current language: ${provider.languages.firstWhere((l) => l['code'] == lang, orElse: () => {'name': lang})['name']}',
            style: bodyFont(lang, base: const TextStyle(fontSize: 13, color: AppColors.slate)),
          ),
        ],
      ),
    );
  }
}