import 'dart:async';
import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Dart Basics Demo',
      theme: ThemeData(primarySwatch: Colors.blue),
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
  // variables
  int counter = 0;
  String greeting = "I am Batman!";
  bool isLoading = false;

  // a normal function
  int addNumbers(int a, int b) {
    return a + b;
  }

  // an async function — same syntax as JS
  Future<void> simulateNetworkCall() async {
    setState(() => isLoading = true);
    await Future.delayed(const Duration(seconds: 1)); // like setTimeout
    setState(() {
      isLoading = false;
      counter = addNumbers(counter, 1);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Day 2 - Dart Basics')),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(greeting, style: const TextStyle(fontSize: 22)),
            const SizedBox(height: 20),
            Text('Counter: $counter', style: const TextStyle(fontSize: 28)),
            const SizedBox(height: 20),
            isLoading
                ? const CircularProgressIndicator()
                : ElevatedButton(
                    onPressed: simulateNetworkCall,
                    child: const Text('Increment (async)'),
                  ),
          ],
        ),
      ),
    );
  }
}