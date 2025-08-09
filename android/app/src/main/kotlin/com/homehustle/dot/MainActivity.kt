package com.homehustle.dot

import android.content.Intent
import android.os.Bundle
import android.util.Log
import io.flutter.embedding.android.FlutterActivity
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val CHANNEL = "com.homehustle.dot/widget"
    private val TAG = "MainActivity"
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        handleWidgetIntent(intent)
    }
    
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleWidgetIntent(intent)
    }
    
    private fun handleWidgetIntent(intent: Intent?) {
        intent?.let {
            val action = it.getStringExtra("widget_action")
            Log.d(TAG, "Widget action received: $action")
            
            when (action) {
                "voice_recognition" -> {
                    // Communicate with Flutter to start voice recognition
                    sendToFlutter("startVoice", null)
                }
                "show_tasks" -> {
                    // Communicate with Flutter to show task lists  
                    sendToFlutter("showTasks", null)
                }
            }
        }
    }
    
    private fun sendToFlutter(method: String, arguments: Any?) {
        flutterEngine?.dartExecutor?.binaryMessenger?.let { messenger ->
            MethodChannel(messenger, CHANNEL).invokeMethod(method, arguments)
        }
    }
}
