import 'package:flutter/material.dart';

class AppTheme {
  static const Color emeraldPrimary = Color(0xFF0B3B2B);
  static const Color emeraldSurface = Color(0xFF0D211A);
  static const Color darkBackground = Color(0xFF071510);
  static const Color lightBackground = Color(0xFFF7F8F5);
  static const Color goldAccent = Color(0xFFC8A253);

  static ThemeData lightTheme() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: lightBackground,
      cardColor: Colors.white,
      colorScheme: const ColorScheme.light(
        primary: emeraldPrimary,
        secondary: goldAccent,
        surface: Colors.white,
        onPrimary: Colors.white,
        onSecondary: Color(0xFF071510),
        onSurface: Color(0xFF111C18),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        foregroundColor: emeraldPrimary,
        elevation: 0,
        centerTitle: true,
      ),
    );
  }

  static ThemeData darkTheme() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: darkBackground,
      cardColor: emeraldSurface,
      colorScheme: const ColorScheme.dark(
        primary: goldAccent,
        secondary: emeraldPrimary,
        surface: emeraldSurface,
        onPrimary: darkBackground,
        onSecondary: Colors.white,
        onSurface: Color(0xFFEEF3F0),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: emeraldSurface,
        foregroundColor: goldAccent,
        elevation: 0,
        centerTitle: true,
      ),
    );
  }
}
