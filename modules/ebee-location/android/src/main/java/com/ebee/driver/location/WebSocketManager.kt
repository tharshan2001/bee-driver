package com.ebee.driver.location

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * The one connection that carries positions to the server. Only the newest unsent position is
 * kept: the server holds no history, so older ones have nowhere to go.
 */
object WebSocketManager {

    private const val TAG = "WebSocketManager"
    private const val MAX_DELAY_MS = 30_000L
    private const val RECENT_MS = 30_000L

    private var url = ""
    private var authToken = ""
    private var ws: WebSocket? = null
    private var isAuthenticated = false
    private var wanted = false
    private var attempts = 0
    private var pending: LocationData? = null
    private var lastSentAt = 0L

    var onGpsConfig: ((intervalMs: Long, minAccuracy: Int) -> Unit)? = null

    private val handler = Handler(Looper.getMainLooper())
    private val retry = Runnable { connect() }

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .writeTimeout(10, TimeUnit.SECONDS)
        .pingInterval(15, TimeUnit.SECONDS)
        .build()

    @Synchronized
    fun configure(wsUrl: String, token: String) {
        val moved = wsUrl.isNotEmpty() && wsUrl != url
        // A new token matters only to a connection that has not got in yet.
        val stuck = token != authToken && !isAuthenticated
        if (wsUrl.isNotEmpty()) url = wsUrl
        authToken = token
        if (moved || stuck) drop()
    }

    /** Does nothing when a connection is already open or opening. */
    @Synchronized
    fun connect() {
        wanted = true
        handler.removeCallbacks(retry)
        if (ws != null || url.isEmpty()) return
        ws = client.newWebSocket(Request.Builder().url(url).build(), Listener())
    }

    @Synchronized
    fun disconnect() {
        wanted = false
        pending = null
        lastSentAt = 0L
        handler.removeCallbacks(retry)
        drop()
    }

    @Synchronized
    fun send(loc: LocationData) {
        if (isAuthenticated && ws?.send(json(loc)) == true) {
            lastSentAt = SystemClock.elapsedRealtime()
            pending = null
        } else {
            pending = loc
        }
    }

    /** True when a position has gone to the server in the last half minute. */
    @Synchronized
    fun isSharing(): Boolean =
        isAuthenticated && lastSentAt > 0 && SystemClock.elapsedRealtime() - lastSentAt < RECENT_MS

    private fun drop() {
        ws?.cancel()
        ws = null
        isAuthenticated = false
    }

    private fun retryIn(delayMs: Long) {
        handler.removeCallbacks(retry)
        if (wanted) handler.postDelayed(retry, delayMs)
    }

    private fun backOff() {
        retryIn((1_000L shl attempts.coerceAtMost(5)).coerceAtMost(MAX_DELAY_MS))
        attempts++
    }

    private fun json(loc: LocationData): String = JSONObject().apply {
        put("latitude", loc.latitude)
        put("longitude", loc.longitude)
        loc.accuracy?.let { put("accuracy", it.toDouble()) }
        loc.bearing?.let { put("bearing", it.toDouble()) }
        loc.speed?.let { put("speed", it.toDouble()) }
        // A duration, so a wrong phone clock cannot make the point look old or new.
        val age = (SystemClock.elapsedRealtime() - loc.capturedAt) / 1000
        if (age > 0) put("ageSeconds", age)
    }.toString()

    /** Every callback first checks that it belongs to the current socket, not a dropped one. */
    private class Listener : WebSocketListener() {

        override fun onOpen(webSocket: WebSocket, response: Response) = synchronized(WebSocketManager) {
            if (webSocket !== ws) return@synchronized
            webSocket.send(authToken)
            Unit
        }

        override fun onMessage(webSocket: WebSocket, text: String) = synchronized(WebSocketManager) {
            if (webSocket !== ws) return@synchronized
            when {
                text == "AUTH_OK" -> {
                    isAuthenticated = true
                    attempts = 0
                    pending?.let { send(it) }
                }
                // Refused: an expired token or a suspended driver. Wait before trying again.
                text.startsWith("ERROR:") && !text.startsWith("ERROR:Invalid") -> {
                    Log.w(TAG, "Server refused: $text")
                    drop()
                    retryIn(MAX_DELAY_MS)
                }
                text.startsWith("{\"type\":\"GPS_CONFIG\"") -> {
                    try {
                        val config = JSONObject(text)
                        val interval = config.getLong("gpsIntervalMs")
                        val accuracy = config.optInt("minAccuracy", 10)
                        onGpsConfig?.let { apply -> handler.post { apply(interval, accuracy) } }
                    } catch (e: Exception) {
                        Log.e(TAG, "Bad GPS config: ${e.message}")
                    }
                }
            }
            Unit
        }

        override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
            webSocket.close(1000, null)
        }

        override fun onClosed(webSocket: WebSocket, code: Int, reason: String) = lost(webSocket, "$code $reason")

        override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) =
            lost(webSocket, t.message ?: "failed")

        private fun lost(webSocket: WebSocket, why: String) = synchronized(WebSocketManager) {
            if (webSocket !== ws) return@synchronized
            Log.d(TAG, "Connection lost: $why")
            ws = null
            isAuthenticated = false
            backOff()
        }
    }
}
