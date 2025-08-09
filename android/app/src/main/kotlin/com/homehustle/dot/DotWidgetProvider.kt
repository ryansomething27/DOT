package com.homehustle.dot

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import android.util.Log

/**
 * DOT Widget Provider - Revolutionary Home Screen Integration
 * [Bridget Thomas] - August 4, 2025
 * 
 * Creates a simple blue dot on the home screen that:
 * - Tap = Voice recognition (opens app with voice intent)
 * - Long press = Show task lists (opens app with list intent)
 */
class DotWidgetProvider : AppWidgetProvider() {

    companion object {
        private const val TAG = "DotWidgetProvider"
        private const val ACTION_WIDGET_TAP = "com.homehustle.dot.WIDGET_TAP"
        private const val ACTION_WIDGET_LONG_PRESS = "com.homehustle.dot.WIDGET_LONG_PRESS"
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        Log.d(TAG, "Widget update requested for ${appWidgetIds.size} widgets")
        
        // Update each widget instance
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onEnabled(context: Context) {
        Log.d(TAG, "First widget instance created")
    }

    override fun onDisabled(context: Context) {
        Log.d(TAG, "Last widget instance removed")
    }

    private fun updateAppWidget(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int
    ) {
        Log.d(TAG, "Updating widget $appWidgetId")

        // Create RemoteViews for the widget layout
        val views = RemoteViews(context.packageName, R.layout.dot_widget)

        // Set up tap intent (voice recognition)
        val tapIntent = Intent(context, MainActivity::class.java).apply {
            action = ACTION_WIDGET_TAP
            putExtra("widget_action", "voice_recognition")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        
        val tapPendingIntent = PendingIntent.getActivity(
            context,
            appWidgetId * 2, // Unique request code
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Set up long press intent (show task lists)  
        val longPressIntent = Intent(context, MainActivity::class.java).apply {
            action = ACTION_WIDGET_LONG_PRESS
            putExtra("widget_action", "show_tasks")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        
        val longPressPendingIntent = PendingIntent.getActivity(
            context,
            appWidgetId * 2 + 1, // Unique request code
            longPressIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Set click listeners on the dot button
        views.setOnClickPendingIntent(R.id.dot_button, tapPendingIntent)
        
        // Note: Android widgets don't support long press natively
        // We'll use a different approach - maybe double tap or separate button
        
        // Update the widget
        appWidgetManager.updateAppWidget(appWidgetId, views)
        
        Log.d(TAG, "Widget $appWidgetId updated successfully")
    }
}
