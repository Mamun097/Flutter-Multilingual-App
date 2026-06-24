import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class LocaleService {
  static final LocaleService _instance = LocaleService._internal();
  factory LocaleService() => _instance;
  LocaleService._internal();

  static const String baseUrl = 'http://10.0.2.2:3000';

  final Map<String, Map<String, dynamic>> _cache = {};
  List<dynamic>? _languageManifest;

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

  /// Cache-first fetch — unchanged behaviour from Day 5/6.
  /// On a genuine first fetch, also stores the Last-Modified timestamp
  /// so future freshness checks have a baseline to compare against.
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
        await _storeLastModified(langCode, response.headers['last-modified']);
        return data;
      } else {
        throw Exception('Server returned ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to load translations for $langCode: $e');
    }
  }

  /// Background freshness check using If-Modified-Since.
  /// Returns the updated translation map if the server has newer data,
  /// or null if unchanged (304) or on any error — never throws, so it
  /// can safely run without disrupting the UI.
  Future<Map<String, dynamic>?> checkFreshness(String langCode) async {
    final prefs = await SharedPreferences.getInstance();
    final lastFetch = prefs.getString('last_fetch_$langCode');

    final headers = <String, String>{};
    if (lastFetch != null) {
      headers['If-Modified-Since'] = lastFetch;
    }

    try {
      final response = await http
          .get(Uri.parse('$baseUrl/locales/$langCode'), headers: headers)
          .timeout(const Duration(seconds: 5));

      if (response.statusCode == 304) {
        print('[Freshness] $langCode unchanged');
        return null;
      }

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        _cache[langCode] = data;
        await _storeLastModified(langCode, response.headers['last-modified']);
        print('[Freshness] $langCode updated from server');
        return data;
      }

      return null;
    } catch (e) {
      print('[Freshness] check failed for $langCode: $e');
      return null; // fail silently — this must never break the UI
    }
  }

  Future<void> _storeLastModified(String langCode, String? lastModified) async {
    if (lastModified == null) return;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('last_fetch_$langCode', lastModified);
  }
}