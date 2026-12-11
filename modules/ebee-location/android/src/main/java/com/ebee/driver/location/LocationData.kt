package com.ebee.driver.location

data class LocationData(
    val latitude: Double,
    val longitude: Double,
    val accuracy: Float?,
    val bearing: Float?,
    val speed: Float?,
    val altitude: Double?,
    val timestamp: Long,
    /** SystemClock.elapsedRealtime() at the fix. */
    val capturedAt: Long
)
