import 'package:flutter/material.dart';

/// Returns the correct heading font family for a given language code.
/// Fonts are bundled locally as assets — no network fetch required.
TextStyle headingFont(String langCode, {required TextStyle base}) {
  switch (langCode) {
    case 'bn':
      return base.copyWith(fontFamily: 'NotoSansBengali', fontWeight: FontWeight.w700);
    case 'ar':
      return base.copyWith(fontFamily: 'NotoSansArabic', fontWeight: FontWeight.w700);
    case 'hi':
      return base.copyWith(fontFamily: 'NotoSansDevanagari', fontWeight: FontWeight.w700);
    default:
      return base.copyWith(fontFamily: 'Poppins', fontWeight: FontWeight.w600);
  }
}

/// Returns the correct body font family for a given language code.
TextStyle bodyFont(String langCode, {required TextStyle base}) {
  switch (langCode) {
    case 'bn':
      return base.copyWith(fontFamily: 'NotoSansBengali', fontWeight: FontWeight.w400);
    case 'ar':
      return base.copyWith(fontFamily: 'NotoSansArabic', fontWeight: FontWeight.w400);
    case 'hi':
      return base.copyWith(fontFamily: 'NotoSansDevanagari', fontWeight: FontWeight.w400);
    default:
      return base.copyWith(fontFamily: 'Poppins', fontWeight: FontWeight.w400);
  }
}