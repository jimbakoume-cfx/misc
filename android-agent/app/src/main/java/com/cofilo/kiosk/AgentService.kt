package com.cofilo.kiosk

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.net.ConnectivityManager
import android.net.Network
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.database.ContentObserver
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import kotlin.concurrent.thread

/** `optString` that gives [def] for JSON null too (org.json would give the text "null"). */
private fun JSONObject.str(key: String, def: String = ""): String =
    if (isNull(key)) def else optString(key, def)

/**
 * Long-running foreground service: enrolls the device, then every [Prefs.intervalSec] seconds (or
 * [Prefs.pushIntervalSec] while the push channel is live) sends a heartbeat to the backend and applies the returned
 * policy + commands.
 * 1.4.0: check-ins go to the Supabase REST RPC when the policy gave a `rest` address (falling back to `serverUrl`),
 * carry data usage / app usage / location, and the command set grows with install, lost/found, ring, locate, wipe.
 * Managed apps from `policy.installApps` are installed silently, one per check-in, at most once an hour per package.
 */
class AgentService : Service() {
    @Volatile private var running = false
    private var worker: Thread? = null
    private val wakeSignal = java.util.concurrent.Semaphore(0)
    private val push = PushClient(
        onState = { sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName)) },
        onWake = { wakeSignal.release() },
    )
    /** Keeps the processor awake so the instant channel survives a dark screen (see [stayReachable]). */
    private var keepAwake: PowerManager.WakeLock? = null
    private var netCallback: ConnectivityManager.NetworkCallback? = null
    private val pendingAcks = JSONArray()
    private var lastPolicyVersion = -1
    /** Non-fatal problem met inside the current tick (managed-app install); becomes `status.lastError`. */
    @Volatile private var tickError = ""
    // Live map: while somebody watches it on the dashboard (and only when location reporting is on for the fleet),
    // every check-in answer carries {sec, every}. Until [liveUntil] (elapsed-realtime ms) the phone checks in every
    // [liveEveryMs] with a fresh position; the server stops sending it when the map is closed, and the phone goes
    // back to its normal rhythm by itself.
    private var failedTicks = 0
    // A big app can take hours to arrive on a slow connection. It is fetched on its own thread, so that check-ins and
    // commands (lock, ring, locate...) keep working meanwhile. What is shown on the app's tile while it downloads:
    @Volatile private var installThread: Thread? = null
    @Volatile private var liveUntil = 0L
    @Volatile private var liveEveryMs = 1_000L
    @Volatile private var liveThread: Thread? = null
    private fun liveNow() = android.os.SystemClock.elapsedRealtime() < liveUntil
    private fun liveRunning() = liveThread?.isAlive == true

    /** Reads the {sec, every} a server answer carries; absent means "stop". */
    private fun noteLive(res: JSONObject) {
        val live = res.optJSONObject("live")
        if (live != null && live.optInt("sec", 0) > 0) {
            liveUntil = android.os.SystemClock.elapsedRealtime() + minOf(live.optInt("sec", 0), 120) * 1000L
            liveEveryMs = live.optInt("every", 1).coerceIn(1, 60) * 1000L
        } else liveUntil = 0L
    }

    /**
     * One position a second while the live map is watched. The GPS is listened to continuously (it gives one fix a
     * second at best) and each new fix is posted on its own, without a full check-in. Ends by itself when the server
     * stops asking, the network is gone for a while, or the service stops. Nothing in here may take the service down.
     */
    private fun startLive(prefs: Prefs) {
        if (liveRunning() || !prefs.hasRest || !prefs.reportLocation || !DeviceInfo.hasLocationPermission(this)) return
        if (!fgsHasLocation) main.post { runCatching { startForegroundCompat() } }
        liveThread = thread(name = "kiosk-live", isDaemon = true) {
            val lm = getSystemService(Context.LOCATION_SERVICE) as? android.location.LocationManager
            val gps = android.os.HandlerThread("kiosk-gps").apply { start() }
            val latest = java.util.concurrent.atomic.AtomicReference<android.location.Location?>(null)
            val listener = android.location.LocationListener { l ->
                // Several sources answer. Never go back in time; and a clearly worse fix (a Wi-Fi guess arriving
                // between two satellite fixes) only replaces a better one once that one is a few seconds old.
                val cur = latest.get()
                val age = if (cur == null) Long.MAX_VALUE else l.elapsedRealtimeNanos - cur.elapsedRealtimeNanos
                val worse = cur != null && l.hasAccuracy() && cur.hasAccuracy() && l.accuracy > cur.accuracy * 1.5f
                if (age > 0 && (!worse || age > 4_000_000_000L)) latest.set(l)
            }
            val precise = android.location.LocationListener { l -> listener.onLocationChanged(l) }
            try {
                val providers = buildList {
                    if (android.os.Build.VERSION.SDK_INT >= 31) add(android.location.LocationManager.FUSED_PROVIDER)
                    add(android.location.LocationManager.GPS_PROVIDER); add(android.location.LocationManager.NETWORK_PROVIDER)
                }.filter { runCatching { lm?.isProviderEnabled(it) == true }.getOrDefault(false) }
                // Every source, once a second (indoors the combined source answers from Wi-Fi at that pace)...
                @Suppress("MissingPermission")
                for (p in providers) runCatching { lm?.requestLocationUpdates(p, 1000L, 0f, listener, gps.looper) }
                // ... and, beside it, the combined source asked explicitly for the satellites (its default is a cheaper
                // mode). A second listener object, because one listener holds a single request per source.
                if (android.os.Build.VERSION.SDK_INT >= 31 && android.location.LocationManager.FUSED_PROVIDER in providers) runCatching {
                    val req = android.location.LocationRequest.Builder(1000L)
                        .setQuality(android.location.LocationRequest.QUALITY_HIGH_ACCURACY).setMinUpdateIntervalMillis(500L).build()
                    @Suppress("MissingPermission")
                    lm?.requestLocationUpdates(android.location.LocationManager.FUSED_PROVIDER, req, java.util.concurrent.Executor { r -> android.os.Handler(gps.looper).post(r) }, precise)
                }
                var sentAt = 0L; var failures = 0; var quiet = 0; var postedAt = 0L; var lastBody: JSONObject? = null
                while (running && liveNow() && failures < 20) {
                    val t0 = android.os.SystemClock.elapsedRealtime()
                    val fix = latest.get()
                    var position: JSONObject? = if (fix != null && fix.time > sentAt) DeviceInfo.toJson(fix) else null
                    // Nothing new from the listeners for a few seconds (indoors, just started): ask the way Locate does.
                    if (position != null) quiet = 0
                    else if (++quiet >= 4) {
                        quiet = 0
                        position = runCatching { DeviceInfo.freshLocation(this, 2_500) }.getOrNull()?.takeIf { it.optLong("at") > sentAt }
                    }
                    // A phone that is not moving gets no new fix: repeat the last one every 5 s, so that the map keeps
                    // showing it as live and the phone keeps hearing whether somebody is still watching.
                    if (position == null && lastBody != null && t0 - postedAt >= 5_000L) position = lastBody
                    if (position != null) {
                        try {
                            noteLive(Api.rpc(prefs.restUrl, "kiosk_position", JSONObject().put("token", prefs.deviceToken).put("location", position), prefs.restKey, 6_000))
                            sentAt = maxOf(sentAt, position.optLong("at")); failures = 0; postedAt = t0; lastBody = position
                        } catch (t: Throwable) {
                            failures++
                            if (t is Api.ApiException && (t.code == 401 || t.code == 404)) break // not known to the server (any more)
                        }
                    }
                    val left = liveEveryMs - (android.os.SystemClock.elapsedRealtime() - t0)
                    if (left > 0) Thread.sleep(left)
                }
            } catch (t: Throwable) {
                Log.w(TAG, "live positions stopped: ${t.message}")
            } finally {
                runCatching { lm?.removeUpdates(listener) }
                runCatching { lm?.removeUpdates(precise) }
                runCatching { gps.quitSafely() }
                liveThread = null
            }
        }
    }

    private val main = Handler(Looper.getMainLooper())
    private var ringer: MediaPlayer? = null
    private var ringStop: Runnable? = null
    private var ringLock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForegroundCompat()
        if (!running) {
            running = true
            worker = thread(name = "kiosk-agent", isDaemon = true) { loop() }
            instance = this
            watchAutoBlocker()
            stayReachable()
        }
        return START_STICKY
    }

    /**
     * Without this the phone falls asleep a minute after its screen goes dark: timers stop, the instant channel dies
     * silently and the dashboard can only reach the phone at its next check-in. A partial wake lock keeps the
     * processor (not the screen) running; the app is exempt from battery optimisation, so it also holds in Doze.
     * A network callback reconnects the channel the moment the network comes back or changes (Wi-Fi to cellular).
     */
    private fun stayReachable() {
        runCatching {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            keepAwake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kiosk:reachable").apply {
                setReferenceCounted(false)
                acquire()
            }
        }.onFailure { Log.w(TAG, "wake lock: ${it.message}") }
        runCatching {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val cb = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    push.kick()
                    wakeSignal.release()   // check in now: commands queued while offline run at once
                    sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
                }
                override fun onLost(network: Network) {
                    push.drop()
                    sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
                }
            }
            cm.registerDefaultNetworkCallback(cb)
            netCallback = cb
        }.onFailure { Log.w(TAG, "network callback: ${it.message}") }
    }

    override fun onDestroy() {
        running = false
        wakeSignal.release()
        push.stop()
        main.post { stopRinging() }
        if (instance === this) instance = null
        runCatching { contentResolver.unregisterContentObserver(autoBlockerObserver) }
        runCatching { netCallback?.let { (getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager).unregisterNetworkCallback(it) } }
        netCallback = null
        runCatching { keepAwake?.release() }
        keepAwake = null
        super.onDestroy()
    }

    private fun startForegroundCompat() {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL, "Confiance Kiosk", NotificationManager.IMPORTANCE_MIN)
        )
        val n = Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setContentTitle("Confiance Kiosk")
            .setContentText("Device management active")
            .setOngoing(true)
            .build()
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            // "location" lets the live map work with the screen off. Android refuses that type while the permission
            // is not granted yet (first start after setup): then the service starts as before and is upgraded later.
            val withLocation = ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC or ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
            val ok = DeviceInfo.hasLocationPermission(this) && runCatching { startForeground(1, n, withLocation) }.isSuccess
            if (!ok) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
            fgsHasLocation = ok
        } else startForeground(1, n)
    }

    private fun loop() {
        // Re-apply the lockdown at every service start (boot, update, crash recovery).
        runCatching { Policy.apply(this) }
        if (!fgsHasLocation) main.post { runCatching { startForegroundCompat() } }
        // A refused self-update is tried again from scratch after a restart: its old message would only mislead.
        Prefs(this).let { if (it.installError.startsWith("install $packageName")) it.installError = "" }
        while (running) {
            val prefs = Prefs(this)
            wakeSignal.drainPermits()
            tickError = ""
            runCatching { Policy.resumeStaleAppScan(this) }
            runCatching { tick() }
                .onSuccess { prefs.lastError = tickError.ifEmpty { prefs.installError }; failedTicks = 0 }
                .onFailure {
                    Log.w(TAG, "tick failed: ${it.message}")
                    prefs.lastError = "${it.javaClass.simpleName}: ${it.message}".take(200)
                    failedTicks++
                }
            sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
            // Not enrolled yet: retry quickly. Enrolled: normal interval; with the live channel up it is only a safety net.
            val waitMs = when {
                !prefs.enrolled -> RETRY_MS
                // A check-in that did not get through (weak or slow network) is tried again after 15 s, 30 s, 1 min,
                // 2 min, then every 5 min, instead of waiting for the next normal check-in up to half an hour later.
                failedTicks > 0 -> minOf(RETRY_MS shl minOf(failedTicks - 1, 5), 5 * 60_000L)
                liveNow() && !liveRunning() -> maxOf(liveEveryMs, 10_000L)
                PushClient.connected -> maxOf(prefs.pushIntervalSec, prefs.intervalSec) * 1000L
                else -> prefs.intervalSec * 1000L
            }
            // Sleeps until the interval ends or a ping / "retry now" / locate arrives.
            wakeSignal.tryAcquire(waitMs, java.util.concurrent.TimeUnit.MILLISECONDS)
        }
    }

    private fun tick() {
        val prefs = Prefs(this)
        if (!prefs.enrolled) {
            if (!prefs.hasEnrollConfig) return
            enroll(prefs)
        }
        // Samsung Auto Blocker is written off before every check-in, so the dashboard always sees the enforced state.
        runCatching { Policy.disableAutoBlocker(this) }
        if (prefs.enrolled) heartbeat(prefs)
        if (prefs.enrolled) maybeSelfUpdate(prefs)
    }

    /** Re-writes Auto Blocker off the moment one of its switches changes (someone turned it on in Settings). */
    private val autoBlockerObserver = object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) { runCatching { Policy.disableAutoBlocker(this@AgentService) } }
    }
    private fun watchAutoBlocker() {
        runCatching {
            for (sw in Policy.autoBlockerSwitches(this)) {
                val uri = if (sw.table == "secure") Settings.Secure.getUriFor(sw.key) else Settings.Global.getUriFor(sw.key)
                contentResolver.registerContentObserver(uri, false, autoBlockerObserver)
            }
        }
    }

    /**
     * Installs the release the policy offers when it is newer than this build. Retried every check-in after a
     * [UPDATE_RETRY_MS] pause (an install the phone refused shows up as `lastError`); "Update now" resets the pause.
     */
    private fun maybeSelfUpdate(prefs: Prefs) {
        val info = prefs.updateInfo.takeIf { it.isNotEmpty() }?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return
        val mine = packageManager.getPackageInfo(packageName, 0).longVersionCode
        if (info.optLong("versionCode", 0L) <= mine) {
            // Up to date: a refusal reported by an earlier attempt of this same update no longer means anything.
            if (prefs.installError.startsWith("install $packageName")) prefs.installError = ""
            return
        }
        if (SystemClock.elapsedRealtime() - prefs.lastUpdateAttempt < UPDATE_RETRY_MS && prefs.lastUpdateAttempt > 0) return
        prefs.lastUpdateAttempt = SystemClock.elapsedRealtime()
        Log.i(TAG, "updating to ${info.optString("versionName")} (${info.optLong("versionCode")})")
        try {
            selfUpdate(info.getString("url"), info.getString("sha256"))
        } catch (e: Throwable) {
            tickError = "update: ${e.message ?: e.javaClass.simpleName}".take(200)
        }
    }

    private fun enroll(prefs: Prefs) {
        val body = DeviceInfo.identity(this).put("enrollToken", prefs.enrollToken)
        val res = try {
            Api.post(prefs.serverUrl, "/api/device/enroll", body)
        } catch (e: Api.ApiException) {
            if (e.code == 403) {
                // The code was rejected: forget it so the entry form comes back and it can be retyped.
                prefs.enrollToken = ""
                throw Api.ApiException(403, "Code not accepted (${e.message}). Check it and try again.")
            }
            throw e
        }
        prefs.deviceToken = res.getString("deviceToken")
        prefs.lastAppsHash = 0 // a newly enrolled phone sends its full app list at its first check-in
        prefs.deviceName = res.str("name")
        storeRest(prefs, res.optJSONObject("rest"))
        Log.i(TAG, "enrolled as ${prefs.deviceName}")
    }

    /** Keeps the REST check-in address when the server gave a usable one, clears it otherwise. */
    private fun storeRest(prefs: Prefs, rest: JSONObject?) {
        val url = rest?.str("url")?.trim().orEmpty()
        val key = rest?.str("key")?.trim().orEmpty()
        if (url.startsWith("https://") && key.isNotEmpty()) {
            prefs.restUrl = url; prefs.restKey = key
        } else {
            prefs.restUrl = ""; prefs.restKey = ""
        }
    }

    private fun heartbeat(prefs: Prefs) {
        val body = JSONObject()
            .put("status", DeviceInfo.status(this))
            .put("acks", JSONArray(pendingAcks.toString()))
        // Only upload the app list when it changed (it can be long).
        val apps = DeviceInfo.installedApps(this)
        val hash = apps.toString().hashCode()
        if (hash != prefs.lastAppsHash) body.put("apps", apps)

        // Data usage since the last accepted heartbeat + today's foreground minutes per allowed app.
        val traffic = runCatching { DeviceInfo.sampleTraffic(prefs) }.getOrNull()
        val usage = traffic?.toJson() ?: JSONObject()
        runCatching { DeviceInfo.appUsage(this, prefs) }.getOrNull()?.let { usage.put("appUsage", it) }
        if (usage.length() > 0) body.put("usage", usage)

        // Location: fresh fix after a `locate` command or while the live map is being watched, last known fix
        // otherwise when the policy asks for it.
        val locate = prefs.pendingLocate
        val location = runCatching {
            when {
                locate -> DeviceInfo.freshLocation(this)
                prefs.reportLocation && liveNow() -> DeviceInfo.freshLocation(this, 4_000)
                prefs.reportLocation -> DeviceInfo.lastKnownLocation(this)
                else -> null
            }
        }.getOrNull()
        if (location != null) body.put("location", location)

        val res = send(prefs, body)

        if (!liveRunning() || res.optJSONObject("live") != null) noteLive(res)

        prefs.lastCheckIn = System.currentTimeMillis()
        if (body.has("apps")) prefs.lastAppsHash = hash
        if (traffic != null) DeviceInfo.commitTraffic(prefs, traffic)
        if (location != null) prefs.lastLocation = location.toString()
        if (locate) prefs.pendingLocate = false
        // Server received the acks; clear them.
        while (pendingAcks.length() > 0) pendingAcks.remove(0)

        val policy = res.optJSONObject("policy")
        if (policy != null) applyPolicy(prefs, policy)
        val cmds = res.optJSONArray("commands")
        if (cmds != null) for (i in 0 until cmds.length()) handleCommand(prefs, cmds.getJSONObject(i))
        // After the policy (it says whether reporting is on) and before any long app download.
        if (liveNow()) runCatching { startLive(prefs) }
        if (policy != null) maintainApps(prefs, policy.optJSONArray("installApps"))
    }

    /**
     * REST RPC first (cheap, no function invocation); on 401/403/404, 5xx or any transport failure the function
     * API at `serverUrl`. A 401 from that path means the phone was removed from the dashboard.
     */
    private fun send(prefs: Prefs, body: JSONObject): JSONObject {
        if (prefs.hasRest) {
            try {
                body.put("token", prefs.deviceToken)
                return Api.rpc(prefs.restUrl, "kiosk_heartbeat", body, prefs.restKey)
            } catch (t: Throwable) {
                if (!Api.shouldFallBack(t)) throw t
                Log.w(TAG, "REST check-in failed (${t.message}); falling back to serverUrl")
            } finally {
                body.remove("token")
            }
        }
        return try {
            Api.post(prefs.serverUrl, "/api/device/heartbeat", body, prefs.deviceToken)
        } catch (e: Api.ApiException) {
            if (e.code == 401) {
                // Removed from the dashboard: forget the token so we can re-enroll if still configured.
                prefs.deviceToken = ""
            }
            throw e
        }
    }

    private fun applyPolicy(prefs: Prefs, p: JSONObject) {
        val version = p.optInt("version", 0)
        prefs.deviceName = p.str("name", prefs.deviceName)
        prefs.driverName = p.str("driverName").trim()
        prefs.vehicle = p.str("vehicle").trim()
        prefs.message = p.str("message")
        prefs.pinSalt = p.str("pinSalt", prefs.pinSalt)
        prefs.pinHash = p.str("pinHash", prefs.pinHash)
        prefs.disableDebugging = p.optBoolean("disableDebugging", true)
        prefs.intervalSec = p.optInt("intervalSec", 600)
        prefs.pushIntervalSec = p.optInt("pushIntervalSec", 1800)
        prefs.driverWifi = p.optBoolean("driverWifi", true)
        prefs.dispatchPhone = p.str("dispatchPhone").trim()
        p.optBoolean("reportLocation", false).let { on ->
            if (on != prefs.reportLocation || on) runCatching { Policy.enforceLocation(this, on) }
            prefs.reportLocation = on
        }
        prefs.dataBudgetMb = p.optInt("dataBudgetMb", 0)
        prefs.updateInfo = p.optJSONObject("update")?.toString() ?: ""

        // Addresses: `rest` is stored when present and cleared when absent; `serverUrl` migrates phones from the
        // old Netlify address to the Supabase function.
        storeRest(prefs, p.optJSONObject("rest"))
        val newServer = p.str("serverUrl").trim().trimEnd('/')
        if (newServer.startsWith("https://") && newServer != prefs.serverUrl) {
            Log.i(TAG, "server address changed to $newServer")
            prefs.serverUrl = newServer
        }

        val pushCfg = p.optJSONObject("push")
        if (pushCfg != null && pushCfg.str("channel").isNotEmpty()) {
            push.configure(pushCfg.str("url"), pushCfg.str("key"), pushCfg.str("channel"))
        } else push.stop()
        val apps = p.optJSONArray("allowedApps")
        if (apps != null) {
            prefs.allowedApps = (0 until apps.length()).map {
                val o = apps.getJSONObject(it)
                o.getString("pkg") to o.str("label", o.getString("pkg"))
            }
        }
        val lost = p.optJSONObject("lostMode")
        if (lost != null) {
            if (lost.optBoolean("on", false)) enterLostMode(lost.str("message"), lost.str("phone"))
            else if (prefs.lostMode) leaveLostMode()
        }
        if (version != lastPolicyVersion) {
            lastPolicyVersion = version
            Policy.apply(this)
        }
        sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
    }

    private fun handleCommand(prefs: Prefs, c: JSONObject) {
        val id = c.getString("id")
        val payload = c.optJSONObject("payload") ?: JSONObject()
        var status = "done"
        var error = ""
        try {
            when (c.getString("type")) {
                "refresh" -> Policy.apply(this)
                "reboot" -> {
                    ack(id, "done", "")
                    Policy.dpm(this).reboot(Policy.admin(this))
                    return
                }
                "lock" -> Policy.dpm(this).lockNow()
                "release" -> Policy.release(this)
                "relock" -> Policy.relock(this)
                "unenroll" -> Policy.unenroll(this)
                "update" -> selfUpdate(payload.getString("url"), payload.getString("sha256"))
                "install" -> if (!installInBackground(payload.str("pkg"), payload.str("url"), payload.str("sha256"))) throw IllegalStateException("another app is being installed")
                "lost" -> enterLostMode(payload.str("message"), payload.str("phone"))
                "found" -> leaveLostMode()
                "ring" -> ring(payload.optInt("seconds", 30))
                "locate" -> {
                    // Acked now; the fresh fix travels with the next heartbeat, which the wake-up makes immediate.
                    prefs.pendingLocate = true
                    ack(id, "done", "")
                    wakeSignal.release()
                    return
                }
                "wipe" -> {
                    // No ack is possible: the server marks it done when sent.
                    Policy.dpm(this).wipeData(0)
                    return
                }
                else -> { status = "failed"; error = "unknown command" }
            }
        } catch (e: Throwable) {
            status = "failed"
            error = e.message ?: e.javaClass.simpleName
        }
        ack(id, status, error)
    }

    private fun ack(id: String, status: String, error: String) {
        pendingAcks.put(JSONObject().put("id", id).put("status", status).put("error", error))
    }

    private fun selfUpdate(url: String, sha256: String) {
        // Named after the content: a download that was cut continues, and a file left by an earlier version of the
        // app is never continued by mistake.
        val file = File(cacheDir, "update-" + sha256.take(24).replace(Regex("[^A-Za-z0-9]"), "") + ".apk")
        cacheDir.listFiles { f -> (f.name == "update.apk" || f.name.startsWith("update-")) && f.name != file.name }?.forEach { it.delete() }
        val actual = Api.download(url, file, resume = true)
        if (!actual.equals(sha256, ignoreCase = true)) {
            file.delete()
            throw IllegalStateException("checksum mismatch")
        }
        val info = packageManager.getPackageArchiveInfo(file.path, 0)
            ?: throw IllegalStateException("invalid apk")
        if (info.packageName != packageName) throw IllegalStateException("wrong package")
        Installer.install(this, file)
    }

    // ---------- managed apps ----------

    /** Downloads, verifies and silently installs [pkg]. Throws with a short reason on any failure. */
    private fun installApp(pkg: String, url: String, sha256: String) {
        if (pkg.isBlank() || !url.startsWith("https://") || sha256.isBlank()) throw IllegalArgumentException("bad install payload")
        // Named after the content, so a download cut by the network continues where it stopped (a big app over
        // mobile data is not fetched from zero again) and a new version never continues an old file.
        val file = File(cacheDir, "install-" + sha256.take(24).replace(Regex("[^A-Za-z0-9]"), "") + ".apk")
        cacheDir.listFiles { f -> f.name.startsWith("install-") && f.name != file.name }?.forEach { it.delete() }
        var keep = false
        try {
            val actual = try {
                Api.download(url, file, resume = true) { done, total ->
                    installProgress = pkg to (if (total > 0) (done * 100 / total).toInt().coerceIn(0, 99) else -1)
                    sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
                }
            } catch (e: java.io.IOException) { keep = true; throw e }
            if (!actual.equals(sha256, ignoreCase = true)) throw IllegalStateException("checksum mismatch")
            val info = packageManager.getPackageArchiveInfo(file.path, 0)
            if (info == null && Installer.isBundle(file)) {
                // An .apkm: several APK pieces in one file. Android checks that they carry [pkg].
                val parts = Installer.installBundle(this, file, pkg)
                Log.i(TAG, "bundle install committed: $pkg (${parts.size} pieces)")
            } else {
                if (info == null) throw IllegalStateException("invalid apk")
                if (info.packageName != pkg) throw IllegalStateException("wrong package (${info.packageName})")
                Installer.install(this, file, pkg)
                Log.i(TAG, "install committed: $pkg")
            }
        } finally {
            // The session holds its own copy once commit() returned; only an interrupted download is kept.
            if (!keep) runCatching { file.delete() }
            installProgress = null
            sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
        }
    }

    /** True when a download of this file was cut and can be continued. */
    private fun partialInstall(sha256: String) =
        File(cacheDir, "install-" + sha256.take(24).replace(Regex("[^A-Za-z0-9]"), "") + ".apk").length() > 0

    /** Starts [installApp] beside the check-ins. False when another app is already being fetched. */
    private fun installInBackground(pkg: String, url: String, sha256: String): Boolean {
        if (installThread?.isAlive == true) return false
        installThread = thread(name = "kiosk-install", isDaemon = true) {
            try {
                installApp(pkg, url, sha256)
            } catch (t: Throwable) {
                Log.w(TAG, "install $pkg failed: ${t.message}")
                val msg = "install $pkg: ${t.message ?: t.javaClass.simpleName}".take(200)
                Prefs(this).apply {
                    installError = msg; lastError = msg
                    // Not a network problem: the file itself is wrong for this phone. Space the retries out like a refusal.
                    if (t !is java.io.IOException) installFails = installFails.apply {
                        val f = optJSONObject(pkg) ?: JSONObject().put("sha", sha256)
                        put(pkg, f.put("n", f.optInt("n") + 1))
                    }
                }
            }
        }
        return true
    }

    /**
     * `policy.installApps`: installs the first entry that is missing or older than asked, if its last attempt was
     * more than an hour ago. One install per check-in; a failure is reported as `status.lastError`.
     */
    private fun maintainApps(prefs: Prefs, list: JSONArray?) {
        // An app that is no longer asked for cannot stay "refused" on the dashboard.
        prefs.installError.let { err ->
            val about = err.removePrefix("install ").substringBefore(' ').trimEnd(':')
            val wanted = (0 until (list?.length() ?: 0)).any { list?.optJSONObject(it)?.str("pkg") == about }
            if (err.startsWith("install ") && about != packageName && !wanted) prefs.installError = ""
        }
        if (list == null || list.length() == 0) return
        val attempts = prefs.installAttempts
        val now = System.currentTimeMillis()
        for (i in 0 until list.length()) {
            val e = list.optJSONObject(i) ?: continue
            val pkg = e.str("pkg").trim()
            if (pkg.isEmpty() || pkg == packageName) continue
            val wanted = e.optLong("versionCode", 0L)
            val installed = DeviceInfo.installedVersionCode(this, pkg)
            if (installed >= 0 && installed >= wanted) continue
            val last = attempts.optLong(pkg, 0L)
            // A file the phone itself refused is retried after 1 h, then 4 h, 16 h and daily: downloading it again
            // every hour would only burn mobile data. A new version (another checksum) starts afresh.
            val fails = prefs.installFails
            val f = fails.optJSONObject(pkg)
            val refused = if (f != null && f.optString("sha") == e.str("sha256")) f.optInt("n") else 0
            // A download that was cut (network lost, phone restarted) continues where it stopped, so it is taken up
            // again after a few minutes rather than an hour.
            val pause = if (refused == 0 && partialInstall(e.str("sha256"))) 3 * 60_000L
                        else minOf(INSTALL_RETRY_MS shl (2 * minOf(refused, 3)), 24 * 60 * 60_000L)
            if (last in 1..now && now - last < pause) continue
            if (installThread?.isAlive == true) return
            attempts.put(pkg, now)
            prefs.installAttempts = attempts
            prefs.installFails = fails.put(pkg, JSONObject().put("sha", e.str("sha256")).put("n", refused))
            installInBackground(pkg, e.str("url"), e.str("sha256"))
            return
        }
    }

    // ---------- lost mode / ring ----------

    private fun enterLostMode(message: String, phone: String) {
        val prefs = Prefs(this)
        val wasLost = prefs.lostMode
        prefs.lostMessage = message
        prefs.lostPhone = phone.trim()
        prefs.lostMode = true
        sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
        if (!wasLost) {
            prefs.pendingLocate = true      // the next check-in carries a fresh fix
            ring(60)
        }
    }

    private fun leaveLostMode() {
        val prefs = Prefs(this)
        prefs.lostMode = false
        prefs.lostMessage = ""
        prefs.lostPhone = ""
        main.post { stopRinging() }
        sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
    }

    /** Alarm sound at full volume for [seconds], screen on, kiosk screen brought to the front. Any thread. */
    @Suppress("DEPRECATION")
    private fun ring(seconds: Int) {
        val secs = seconds.coerceIn(1, 600)
        ringingUntil = SystemClock.elapsedRealtime() + secs * 1000L
        main.post {
            stopRinging()
            ringingUntil = SystemClock.elapsedRealtime() + secs * 1000L
            runCatching {
                val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
                val wl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP or PowerManager.ON_AFTER_RELEASE,
                    "kiosk:ring"
                )
                wl.acquire(secs * 1000L + 2000L)
                ringLock = wl
            }
            runCatching {
                val audio = getSystemService(AudioManager::class.java)
                audio.setStreamVolume(AudioManager.STREAM_ALARM, audio.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0)
            }
            runCatching {
                val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                    ?: Settings.System.DEFAULT_ALARM_ALERT_URI
                val mp = MediaPlayer()
                mp.setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                mp.setDataSource(this, uri)
                mp.isLooping = true
                mp.prepare()
                mp.start()
                ringer = mp
            }.onFailure { Log.w(TAG, "ring failed: ${it.message}") }
            val stop = Runnable { stopRinging() }
            ringStop = stop
            main.postDelayed(stop, secs * 1000L)
        }
        runCatching {
            startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
    }

    /** Main thread only. */
    private fun stopRinging() {
        ringStop?.let { main.removeCallbacks(it) }
        ringStop = null
        ringer?.let { mp -> runCatching { mp.stop() }; runCatching { mp.release() } }
        ringer = null
        ringLock?.let { wl -> runCatching { if (wl.isHeld) wl.release() } }
        ringLock = null
        ringingUntil = 0L
        sendBroadcast(Intent(Policy.ACTION_STATE_CHANGED).setPackage(packageName))
    }

    companion object {
        private const val TAG = "KioskAgent"
        private const val CHANNEL = "agent"
        private const val RETRY_MS = 15_000L
        /** True once the service runs with the "location" type, which Android wants for positions with the screen off. */
        @Volatile var fgsHasLocation = false
        /** Package being downloaded and its progress in percent (-1 = size unknown), for the home screen. */
        @Volatile var installProgress: Pair<String, Int>? = null
        private const val INSTALL_RETRY_MS = 60 * 60_000L
        private const val UPDATE_RETRY_MS = 10 * 60_000L
        @Volatile private var instance: AgentService? = null

        /** elapsedRealtime until which the alarm sound plays (0 = silent). The kiosk screen keeps the screen on meanwhile. */
        @Volatile var ringingUntil = 0L
        val ringing: Boolean get() = SystemClock.elapsedRealtime() < ringingUntil

        /** Wakes the agent thread so it retries enrolment / check-in immediately. */
        fun retryNow(ctx: Context) {
            start(ctx)
            instance?.wakeSignal?.release()
        }

        /** "Update now" from Settings: forgets the retry pause and checks in at once. */
        fun updateNow(ctx: Context) {
            Prefs(ctx).lastUpdateAttempt = 0L
            retryNow(ctx)
        }

        /** Silences a `ring` / lost-mode alarm (admin "leave lost mode"). */
        fun stopRing() {
            instance?.let { s -> s.main.post { s.stopRinging() } }
        }

        fun start(ctx: Context) {
            ctx.startForegroundService(Intent(ctx, AgentService::class.java))
        }
    }
}
