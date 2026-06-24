import 'package:flutter/material.dart';
import 'locale_service.dart';
import 'dart:async';

enum LoadStatus { idle, loading, loaded, error }

class LocaleProvider extends ChangeNotifier {
  final LocaleService _localeService = LocaleService();

  List<dynamic> languages = [];
  LoadStatus languagesStatus = LoadStatus.idle;
  String? languagesError;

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

  Future<void> initialize() async {
    await loadLanguages();
    // Show the default language immediately — don't make the user wait
    await switchLanguage('en');
    // Warm the cache for every other active language in the background.
    // Not awaited on purpose — this must never block the first render.
    unawaited(_prefetchRemainingLanguages());
  }

  Future<void> _prefetchRemainingLanguages() async {
    final codes = activeLanguages
        .map((l) => l['code'] as String)
        .where((code) => code != currentLanguageCode);

    await Future.wait(
      codes.map((code) async {
        try {
          await _localeService.getTranslations(code);
        } catch (e) {
          print('[Prefetch] failed for $code: $e');
        }
      }),
    );

    print('[Prefetch] all active languages warmed in cache');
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
      notifyListeners();

      // Non-blocking — UI already shows data above, this just checks
      // in the background whether the server has something newer.
      _revalidateInBackground(langCode);
    } catch (e) {
      translationsError = e.toString();
      translationsStatus = LoadStatus.error;
      notifyListeners();
    }
  }

  /// Call this when the app resumes from the background, to silently
  /// re-check whether the currently displayed language is still fresh.
  Future<void> revalidateCurrentLanguage() async {
    await _revalidateInBackground(currentLanguageCode);
  }

  Future<void> _revalidateInBackground(String langCode) async {
    final updated = await _localeService.checkFreshness(langCode);
    // Only apply the update if the user hasn't already switched away
    if (updated != null && langCode == currentLanguageCode) {
      translations = updated;
      notifyListeners();
    }
  }

  String t(String key) {
    return translations[key]?.toString() ?? key;
  }
}
