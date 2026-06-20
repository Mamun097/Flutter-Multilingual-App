import 'dart:convert';
import 'package:http/http.dart' as http;

class LocaleService {
  // Singleton pattern — one shared instance across the app
  static final LocaleService _instance = LocaleService._internal();
  factory LocaleService() => _instance;
  LocaleService._internal();

  static const String baseUrl = 'http://10.0.2.2:3000';

  // In-memory cache — language code -> translation map
  final Map<String, Map<String, dynamic>> _cache = {};

  // Cached language manifest
  List<dynamic>? _languageManifest;

  /// Fetches the list of supported languages from the server.
  Future<List<dynamic>> getLanguages() async {
    if (_languageManifest != null) {
      return _languageManifest!;
    }

    try {
      final response = await http
          .get(Uri.parse('$baseUrl/languages'))
          .timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        _languageManifest = data['supported'];
        return _languageManifest!;
      } else {
        throw Exception('Server returned ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to load languages: $e');
    }
  }

  /// Fetches translations for a given language code, using cache if available.
  Future<Map<String, dynamic>> getTranslations(String langCode) async {
    if (_cache.containsKey(langCode)) {
      print('[Cache HIT] $langCode loaded from memory');
      return _cache[langCode]!;
    }

    print('[Cache MISS] Fetching $langCode from server...');

    try {
      final response = await http
          .get(Uri.parse('$baseUrl/locales/$langCode'))
          .timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        _cache[langCode] = data;
        return data;
      } else {
        throw Exception('Server returned ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to load translations for $langCode: $e');
    }
  }
}