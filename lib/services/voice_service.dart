// DOT Voice Service - Production Ready
// [Bridget Thomas] - Real API integration with Kori's backend
// No more mock-ups, no more demos - this is the real deal

import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'package:path/path.dart' as path;

class VoiceService {
  static const String _baseUrl = 'https://dot-voice-worker.ryan-glomboske.workers.dev';
  static const Duration _requestTimeout = Duration(seconds: 30);
  
  String? _sessionId;
  String? _userId;
  
  // Generate session ID for conversation tracking
  String get sessionId {
    _sessionId ??= _generateSessionId();
    return _sessionId!;
  }
  
  String _generateSessionId() {
    return 'session_${DateTime.now().millisecondsSinceEpoch}_${_generateRandomString(8)}';
  }
  
  String _generateRandomString(int length) {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    return List.generate(length, (index) => chars[DateTime.now().microsecond % chars.length]).join();
  }
  
  /// Test if the backend is alive and responding
  Future<Map<String, dynamic>> healthCheck() async {
    try {
      final response = await http.get(
        Uri.parse('$_baseUrl/health'),
        headers: {'Content-Type': 'application/json'},
      ).timeout(_requestTimeout);
      
      if (response.statusCode == 200) {
        return {
          'success': true,
          'data': json.decode(response.body),
          'message': 'Backend is healthy and ready'
        };
      } else {
        return {
          'success': false,
          'error': 'Health check failed',
          'statusCode': response.statusCode,
          'message': 'Backend returned error: ${response.statusCode}'
        };
      }
    } catch (e) {
      return {
        'success': false,
        'error': 'Network error',
        'message': 'Could not connect to backend: $e'
      };
    }
  }
  
  /// Send audio data to backend for transcription and processing
  Future<Map<String, dynamic>> processVoiceCommand(Uint8List audioData, {String? customSessionId}) async {
    try {
      final sessionToUse = customSessionId ?? sessionId;
      
      // Create multipart request
      final request = http.MultipartRequest('POST', Uri.parse('$_baseUrl/voice/transcribe'));
      
      // Add audio file
      request.files.add(http.MultipartFile.fromBytes(
        'audio',
        audioData,
        filename: 'voice_command.wav',
      ));
      
      // Add session ID
      request.fields['sessionId'] = sessionToUse;
      
      if (_userId != null) {
        request.headers['Authorization'] = 'Bearer $_userId';
      }
      
      // Send request
      final streamedResponse = await request.send().timeout(_requestTimeout);
      final response = await http.Response.fromStream(streamedResponse);
      
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        
        // Update session ID if returned
        if (data['sessionId'] != null) {
          _sessionId = data['sessionId'];
        }
        
        return {
          'success': true,
          'text': data['text'] ?? '',
          'intent': data['intent'] ?? {},
          'sessionId': data['sessionId'] ?? sessionToUse,
          'timestamp': data['timestamp'] ?? DateTime.now().toIso8601String(),
          'language': data['language'],
          'message': 'Voice command processed successfully'
        };
      } else {
        final errorData = json.decode(response.body);
        return {
          'success': false,
          'error': 'Transcription failed',
          'statusCode': response.statusCode,
          'details': errorData,
          'message': 'Backend error: ${errorData['error'] ?? 'Unknown error'}'
        };
      }
    } catch (e) {
      return {
        'success': false,
        'error': 'Processing error',
        'message': 'Failed to process voice command: $e'
      };
    }
  }
  
  /// Send text message to chat endpoint for processing
  Future<Map<String, dynamic>> sendChatMessage(String message, {String? context}) async {
    try {
      final requestBody = {
        'message': message,
        'sessionId': sessionId,
        'context': context ?? 'DOT Voice Assistant',
      };
      
      final headers = {'Content-Type': 'application/json'};
      if (_userId != null) {
        headers['Authorization'] = 'Bearer $_userId';
      }
      
      final response = await http.post(
        Uri.parse('$_baseUrl/chat'),
        headers: headers,
        body: json.encode(requestBody),
      ).timeout(_requestTimeout);
      
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        
        return {
          'success': true,
          'response': data['response'] ?? '',
          'intent': data['intent'] ?? {},
          'commandResult': data['commandResult'],
          'sessionId': data['sessionId'] ?? sessionId,
          'requiresAuth': data['requiresAuth'] ?? false,
          'timestamp': data['timestamp'] ?? DateTime.now().toIso8601String(),
          'message': 'Chat message processed successfully'
        };
      } else {
        final errorData = json.decode(response.body);
        return {
          'success': false,
          'error': 'Chat processing failed',
          'statusCode': response.statusCode,
          'details': errorData,
          'message': 'Backend error: ${errorData['error'] ?? 'Unknown error'}'
        };
      }
    } catch (e) {
      return {
        'success': false,
        'error': 'Chat error',
        'message': 'Failed to process chat message: $e'
      };
    }
  }
  
  /// Get user's items (notes, todos, shopping lists)
  Future<Map<String, dynamic>> getUserItems({String type = 'all', int limit = 10}) async {
    if (_userId == null) {
      return {
        'success': false,
        'error': 'Authentication required',
        'message': 'Please authenticate to access user items'
      };
    }
    
    try {
      final uri = Uri.parse('$_baseUrl/user/items').replace(
        queryParameters: {
          'type': type,
          'limit': limit.toString(),
        },
      );
      
      final response = await http.get(
        uri,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $_userId',
        },
      ).timeout(_requestTimeout);
      
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return {
          'success': true,
          'items': data['items'] ?? {},
          'timestamp': data['timestamp'] ?? DateTime.now().toIso8601String(),
          'message': 'User items retrieved successfully'
        };
      } else {
        final errorData = json.decode(response.body);
        return {
          'success': false,
          'error': 'Failed to get user items',
          'statusCode': response.statusCode,
          'details': errorData,
          'message': 'Backend error: ${errorData['error'] ?? 'Unknown error'}'
        };
      }
    } catch (e) {
      return {
        'success': false,
        'error': 'Request error',
        'message': 'Failed to get user items: $e'
      };
    }
  }
  
  /// Create anonymous user session
  Future<Map<String, dynamic>> createAnonymousUser() async {
    try {
      final response = await http.post(
        Uri.parse('$_baseUrl/auth/anonymous'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'sessionId': sessionId}),
      ).timeout(_requestTimeout);
      
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        _userId = data['userId'];
        
        return {
          'success': true,
          'userId': _userId,
          'sessionId': sessionId,
          'message': 'Anonymous user created successfully'
        };
      } else {
        final errorData = json.decode(response.body);
        return {
          'success': false,
          'error': 'User creation failed',
          'statusCode': response.statusCode,
          'details': errorData,
          'message': 'Backend error: ${errorData['error'] ?? 'Unknown error'}'
        };
      }
    } catch (e) {
      return {
        'success': false,
        'error': 'Authentication error',
        'message': 'Failed to create anonymous user: $e'
      };
    }
  }
  
  /// Save audio data to temporary file for debugging
  Future<String?> saveAudioToFile(Uint8List audioData) async {
    try {
      final directory = await getTemporaryDirectory();
      final fileName = 'voice_${DateTime.now().millisecondsSinceEpoch}.wav';
      final filePath = path.join(directory.path, fileName);
      final file = File(filePath);
      await file.writeAsBytes(audioData);
      return filePath;
    } catch (e) {
      debugPrint('Failed to save audio file: $e');
      return null;
    }
  }
  
  /// Clear current session and start fresh
  void clearSession() {
    _sessionId = null;
    _userId = null;
  }
  
  /// Get current authentication status
  bool get isAuthenticated => _userId != null;
  String? get currentUserId => _userId;
}