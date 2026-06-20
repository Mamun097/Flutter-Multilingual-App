import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Day 3 - Widgets & State',
      theme: ThemeData(primarySwatch: Colors.teal),
      home: const HomePage(),
    );
  }
}

// ── STATELESS WIDGET ──
// No memory of its own. Just takes data in, displays it.
// Like a "dumb" React component that only receives props.
class InfoCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;

  const InfoCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
      child: ListTile(
        leading: Icon(icon, color: Colors.teal, size: 32),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Text(subtitle),
      ),
    );
  }
}

// ── STATEFUL WIDGET ──
// Has memory. Re-renders itself when its internal state changes.
class LanguagePicker extends StatefulWidget {
  const LanguagePicker({super.key});

  @override
  State<LanguagePicker> createState() => _LanguagePickerState();
}

class _LanguagePickerState extends State<LanguagePicker> {
  final List<String> languages = ['English', 'বাংলা', 'العربية', 'Français', 'हिन्दी'];
  String selectedLanguage = 'English';

  void selectLanguage(String lang) {
    setState(() {
      selectedLanguage = lang;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          'Selected: $selectedLanguage',
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          children: languages.map((lang) {
            final isSelected = lang == selectedLanguage;
            return ChoiceChip(
              label: Text(lang),
              selected: isSelected,
              onSelected: (_) => selectLanguage(lang),
              selectedColor: Colors.teal,
              labelStyle: TextStyle(
                color: isSelected ? Colors.white : Colors.black,
              ),
            );
          }).toList(),
        ),
      ],
    );
  }
}
class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Day 3 - Widgets & State')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          InfoCard(
            title: 'StatelessWidget',
            subtitle: 'No memory — same output every time given same input',
            icon: Icons.lock_outline,
          ),
          InfoCard(
            title: 'StatefulWidget',
            subtitle: 'Has memory — re-renders when internal state changes',
            icon: Icons.autorenew,
          ),
          SizedBox(height: 24),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16),
            child: Text(
              'Try the language picker below (this is a StatefulWidget):',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
          SizedBox(height: 12),
          LanguagePicker(),
        ],
      ),
    );
  }
}