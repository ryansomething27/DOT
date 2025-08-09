// Simple widget test
// ignore: unused_import
import 'package:flutter_test/flutter_test.dart';
import 'package:dot/main.dart';

void main() {
  testWidgets('DOT demo test', (WidgetTester tester) async {
    await tester.pumpWidget(const DotApp());
    expect(find.text('Tap to speak'), findsOneWidget);
  });
}
