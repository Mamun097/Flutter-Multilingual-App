import 'package:flutter/material.dart';
import 'locale_service.dart';

enum LoadStatus { idle, loading, loaded, error }

class LocaleProvider extends ChangeNotifier {
  final LocaleService _localeService = LocaleService();

  // Language manifest state
  List<dynamic> languages = [];
  LoadStatus languagesStatus = LoadStatus.idle;
  String? languagesError;

  // Active translations state
  String currentLanguageCode = 'en';
  Map<String, dynamic> translations = {};
  LoadStatus translationsStatus = LoadStatus.idle;
  String? translationsError;

  bool get isRtl {
    final current = languages.firstWhere(
      (l) => l['code'] == currentLanguageCode,
      orElse: () => {'rtl': false},
    );
    return current['rtl'] == true;
  }

  List<dynamic> get activeLanguages =>
    languages.where((lang) => lang['active'] == true).toList();

  /// Call once on app startup.
  Future<void> initialize() async {
    await loadLanguages();
    await switchLanguage('en');
  }

  Future<void> loadLanguages() async {
    languagesStatus = LoadStatus.loading;
    notifyListeners();

    try {
      languages = await _localeService.getLanguages();
      languagesStatus = LoadStatus.loaded;
    } catch (e) {
      languagesError = e.toString();
      languagesStatus = LoadStatus.error;
    }
    notifyListeners();
  }

  Future<void> switchLanguage(String langCode) async {
    translationsStatus = LoadStatus.loading;
    notifyListeners();

    try {
      translations = await _localeService.getTranslations(langCode);
      currentLanguageCode = langCode;
      translationsStatus = LoadStatus.loaded;
    } catch (e) {
      translationsError = e.toString();
      translationsStatus = LoadStatus.error;
    }
    notifyListeners();
  }

  /// Helper to safely read a translation key, with a fallback.
  String t(String key) {
    return translations[key]?.toString() ?? key;
  }
}