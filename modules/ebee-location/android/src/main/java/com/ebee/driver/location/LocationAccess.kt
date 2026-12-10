package com.ebee.driver.location

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

/**
 * Android closes the app if the tracking service starts without location permission,
 * so everything that starts it asks here first.
 */
object LocationAccess {
    private fun has(context: Context, permission: String) =
        context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    fun granted(context: Context) =
        has(context, Manifest.permission.ACCESS_FINE_LOCATION) ||
            has(context, Manifest.permission.ACCESS_COARSE_LOCATION)

    /** Alarms and watchdogs start the service while the app is closed, which needs "all the time". */
    fun grantedInBackground(context: Context) =
        granted(context) && (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
            has(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION))
}
