// DOT Voice Assistant - PRODUCTION VERSION
// [Bridget Thomas] - Connected to real backend infrastructure
// Time to stop playing with demos and show real magic

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;
import 'package:permission_handler/permission_handler.dart';
import 'dart:async';
import 'dart:typed_data';
import 'services/voice_service.dart';

void main() {
  runApp(const ProviderScope(child: DotApp()));
}

// State providers for clean architecture
final voiceServiceProvider = Provider((ref) => VoiceService());
final speechToTextProvider = Provider((ref) => stt.SpeechToText());

class DotApp extends StatelessWidget {
  const DotApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'DOT Voice Assistant',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      home: const DotProductionDemo(),
      debugShowCheckedModeBanner: false,
    );
  }
}

class DotProductionDemo extends ConsumerStatefulWidget {
  const DotProductionDemo({super.key});

  @override
  ConsumerState<DotProductionDemo> createState() => _DotProductionDemoState();
}

class _DotProductionDemoState extends ConsumerState<DotProductionDemo> 
    with TickerProviderStateMixin {
  
  // Core state
  bool _isListening = false;
  bool _isProcessing = false;
  bool _backendReady = false;
  String _currentTranscript = '';
  String _aiResponse = '';
  Map<String, dynamic>? _lastIntent;
  
  // Animations
  late AnimationController _pulseController;
  late AnimationController _scaleController;
  late Animation<double> _pulseAnimation;
  late Animation<double> _scaleAnimation;
  
  // Services
  late VoiceService _voiceService;
  late stt.SpeechToText _speechToText;
  
  // Timers
  Timer? _listeningTimeout;
  
  @override
  void initState() {
    super.initState();
    _voiceService = ref.read(voiceServiceProvider);
    _speechToText = ref.read(speechToTextProvider);
    _setupAnimations();
    _initializeServices();
  }

  void _setupAnimations() {
    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    );
    
    _scaleController = AnimationController(
      duration: const Duration(milliseconds: 200),
      vsync: this,
    );

    _pulseAnimation = Tween<double>(
      begin: 1.0,
      end: 1.4,
    ).animate(CurvedAnimation(
      parent: _pulseController,
      curve: Curves.easeInOut,
    ));

    _scaleAnimation = Tween<double>(
      begin: 1.0,
      end: 0.85,
    ).animate(CurvedAnimation(
      parent: _scaleController,
      curve: Curves.easeInOut,
    ));
  }

  Future<void> _initializeServices() async {
    // Check microphone permissions
    final micPermission = await Permission.microphone.request();
    if (micPermission != PermissionStatus.granted) {
      _showError('Microphone permission required for voice commands');
      return;
    }

    // Initialize speech recognition
    final speechEnabled = await _speechToText.initialize(
      onStatus: _onSpeechStatus,
      onError: _onSpeechError,
    );

    if (!speechEnabled) {
      _showError('Speech recognition not available on this device');
      return;
    }

    // Test backend connectivity
    await _testBackendHealth();
  }

  Future<void> _testBackendHealth() async {
    final result = await _voiceService.healthCheck();
    
    setState(() {
      _backendReady = result['success'] == true;
    });

    if (_backendReady) {
      _showSuccess('Connected to DOT backend');
      // Start the pulse animation when ready
      _pulseController.repeat(reverse: true);
    } else {
      _showError('Backend connection failed: ${result['message']}');
    }
  }

  void _onSpeechStatus(String status) {
    if (status == 'done' || status == 'notListening') {
      _stopListening();
    }
  }

  void _onSpeechError(dynamic error) {
    _stopListening();
    _showError('Speech error: ${error.toString()}');
  }

  Future<void> _startListening() async {
    if (!_backendReady || _isListening || _isProcessing) return;

    final available = await _speechToText.listen(
      onResult: _onSpeechResult,
      listenFor: const Duration(seconds: 30),
      pauseFor: const Duration(seconds: 3),
      partialResults: true,
      localeId: 'en_US',
      listenMode: stt.ListenMode.confirmation,
    );

    if (!available) {
      _showError('Could not start speech recognition');
      return;
    }

    setState(() {
      _isListening = true;
      _currentTranscript = '';
      _aiResponse = '';
      _lastIntent = null;
    });

    // Haptic feedback
    HapticFeedback.lightImpact();

    // Auto-stop timeout
    _listeningTimeout = Timer(const Duration(seconds: 30), () {
      _stopListening();
    });
  }

  void _onSpeechResult(result) {
    setState(() {
      _currentTranscript = result.recognizedWords;
    });

    if (result.finalResult) {
      _stopListening();
      _processWithBackend(_currentTranscript);
    }
  }

  Future<void> _stopListening() async {
    await _speechToText.stop();
    _listeningTimeout?.cancel();
    
    setState(() {
      _isListening = false;
    });
  }

  Future<void> _processWithBackend(String transcript) async {
    if (transcript.trim().isEmpty) return;

    setState(() {
      _isProcessing = true;
    });

    HapticFeedback.mediumImpact();

    // Send to chat endpoint for processing
    final result = await _voiceService.sendChatMessage(
      transcript,
      context: 'DOT Voice Command'
    );

    setState(() {
      _isProcessing = false;
    });

    if (result['success'] == true) {
      setState(() {
        _aiResponse = result['response'] ?? 'Command processed successfully';
        _lastIntent = result['intent'];
      });
      
      HapticFeedback.notificationImpact(NotificationFeedbackType.success);
      
      // Show command result if available
      if (result['commandResult'] != null) {
        final commandResult = result['commandResult'];
        final action = commandResult['action'] ?? 'processed';
        _showSuccess('✅ Successfully $action');
      }
    } else {
      _showError('Processing failed: ${result['message']}');
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: Colors.red.shade400,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showSuccess(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: Colors.green.shade400,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Color get _buttonColor {
    if (!_backendReady) return Colors.grey.shade400;
    if (_isListening) return Colors.red.shade500;
    if (_isProcessing) return Colors.orange.shade500;
    return Colors.deepPurple.shade500;
  }

  IconData get _buttonIcon {
    if (!_backendReady) return Icons.cloud_off;
    if (_isListening) return Icons.stop;
    if (_isProcessing) return Icons.psychology;
    return Icons.mic;
  }

  String get _statusText {
    if (!_backendReady) return 'Connecting to backend...';
    if (_isListening) return 'Listening... speak your command!';
    if (_isProcessing) return 'Processing with AI...';
    if (_aiResponse.isNotEmpty) return 'Ready for next command';
    return 'Tap to start voice command';
  }

  String get _intentText {
    if (_lastIntent == null) return '';
    final type = _lastIntent!['type'] ?? 'UNKNOWN';
    final confidence = _lastIntent!['confidence'] ?? 0.0;
    return 'Intent: $type (${(confidence * 100).toInt()}% confidence)';
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _scaleController.dispose();
    _listeningTimeout?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              Colors.deepPurple.shade50,
              Colors.white,
              Colors.blue.shade50,
            ],
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              children: [
                // Header with backend status
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'DOT Voice Assistant',
                            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              color: Colors.deepPurple.shade700,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Text(
                            'Production API Integration',
                            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                              color: Colors.grey.shade600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: _backendReady ? Colors.green.shade100 : Colors.red.shade100,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: _backendReady ? Colors.green.shade300 : Colors.red.shade300,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            _backendReady ? Icons.cloud_done : Icons.cloud_off,
                            size: 16,
                            color: _backendReady ? Colors.green.shade700 : Colors.red.shade700,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            _backendReady ? 'Online' : 'Offline',
                            style: TextStyle(
                              color: _backendReady ? Colors.green.shade700 : Colors.red.shade700,
                              fontWeight: FontWeight.w500,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                
                const Spacer(),
                
                // Main voice button
                GestureDetector(
                  onTapDown: (_) => _scaleController.forward(),
                  onTapUp: (_) => _scaleController.reverse(),
                  onTapCancel: () => _scaleController.reverse(),
                  onTap: _backendReady ? (_isListening ? _stopListening : _startListening) : _testBackendHealth,
                  child: AnimatedBuilder(
                    animation: _scaleAnimation,
                    child: AnimatedBuilder(
                      animation: _pulseAnimation,
                      child: Container(
                        width: 140,
                        height: 140,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: _buttonColor,
                          boxShadow: [
                            BoxShadow(
                              color: _buttonColor.withOpacity(0.3),
                              blurRadius: 30,
                              spreadRadius: 10,
                            ),
                          ],
                        ),
                        child: Icon(
                          _buttonIcon,
                          color: Colors.white,
                          size: 56,
                        ),
                      ),
                      builder: (context, child) {
                        return Transform.scale(
                          scale: (_isListening && _backendReady) ? _pulseAnimation.value : 1.0,
                          child: child,
                        );
                      },
                    ),
                    builder: (context, child) {
                      return Transform.scale(
                        scale: _scaleAnimation.value,
                        child: child,
                      );
                    },
                  ),
                ),
                
                const SizedBox(height: 32),
                
                // Status text
                Text(
                  _statusText,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: Colors.grey.shade700,
                    fontWeight: FontWeight.w500,
                  ),
                  textAlign: TextAlign.center,
                ),
                
                const SizedBox(height: 24),
                
                // Current transcript
                if (_currentTranscript.isNotEmpty) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: Colors.blue.shade50,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: Colors.blue.shade200),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(Icons.mic, color: Colors.blue.shade600, size: 20),
                            const SizedBox(width: 8),
                            Text(
                              'You said:',
                              style: TextStyle(
                                color: Colors.blue.shade700,
                                fontWeight: FontWeight.w600,
                                fontSize: 16,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          _currentTranscript,
                          style: const TextStyle(fontSize: 16),
                        ),
                        if (_intentText.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Text(
                            _intentText,
                            style: TextStyle(
                              color: Colors.grey.shade600,
                              fontSize: 12,
                              fontStyle: FontStyle.italic,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                ],
                
                // AI Response
                if (_aiResponse.isNotEmpty) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: Colors.green.shade200),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(Icons.psychology, color: Colors.green.shade600, size: 20),
                            const SizedBox(width: 8),
                            Text(
                              'DOT Assistant:',
                              style: TextStyle(
                                color: Colors.green.shade700,
                                fontWeight: FontWeight.w600,
                                fontSize: 16,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          _aiResponse,
                          style: const TextStyle(fontSize: 16),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                ],
                
                const Spacer(),
                
                // Help text
                if (!_isListening && !_isProcessing && _backendReady) ...[
                  Text(
                    'Try saying: "Note: Buy groceries tomorrow" or "Add task: Call dentist"',
                    style: TextStyle(
                      color: Colors.grey.shade600,
                      fontSize: 14,
                    ),
                    textAlign: TextAlign.center,
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}