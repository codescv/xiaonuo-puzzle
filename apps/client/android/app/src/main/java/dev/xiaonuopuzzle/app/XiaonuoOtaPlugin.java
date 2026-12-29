package dev.xiaonuopuzzle.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONObject;

/**
 * Signed Web OTA updater plugin for Android, matching iOS VibeOtaKit security & reliability:
 * - Verifies ECDSA P-256 (SHA256withECDSA) manifest signature against pinned SPKI key
 * - Enforces HTTPS host allowlist (port 443 only, no userinfo) across redirects
 * - Verifies SHA-256 digest of ZIP bundle & prevents zip-slip canonical path traversal
 * - Implements boot confirmation watchdog (8s) + crash-loop rollback & failedVersions blocklist
 * - Dispatches Capacitor plugin notifications safely on plugin executor & shuts down cleanly on destroy
 */
@CapacitorPlugin(name = "XiaonuoOta")
public class XiaonuoOtaPlugin extends Plugin {
    public static final String APP_ID = "dev.xiaonuopuzzle.app";
    public static final int NATIVE_BRIDGE_VERSION = 1;
    public static final String MANIFEST_URL =
        "https://github.com/codescv/xiaonuo-puzzle/releases/download/ota-latest/ota-manifest.json";
    public static final String PUBLIC_KEY_SPKI_BASE64 =
        "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEAKaKwL33zGXFpWA/r+8B8ZhLbjrRUcYJeRe/E/oObPKOzNS1lCdieThVunEitN3hvhrO0Q+0qE0FTWz24bn0Ug==";

    private static final String PREFS_NAME = "xiaonuo_ota_prefs";
    private static final String KEY_ACTIVE_VERSION = "active_version";
    private static final String KEY_PREVIOUS_VERSION = "previous_version";
    private static final String KEY_PENDING_VERSION = "pending_version";
    private static final String KEY_UNCONFIRMED_VERSION = "unconfirmed_version";
    private static final String KEY_UNCONFIRMED_ATTEMPTS = "unconfirmed_attempts";
    private static final String KEY_FAILED_VERSIONS = "failed_versions";
    private static final String KEY_LAST_BUNDLED = "last_bundled_version";

    private static final int MAX_UNCONFIRMED_BOOT_ATTEMPTS = 2;
    private static final long WATCHDOG_TIMEOUT_MS = 8000L;
    private static final long MAX_MANIFEST_BYTES = 64 * 1024;
    private static final long MAX_BUNDLE_BYTES = 50L * 1024 * 1024;
    private static final int MAX_ENTRIES = 2000;
    private static final int MAX_REDIRECTS = 5;
    private static final Pattern SEMVER_RE =
        Pattern.compile("^[0-9]{1,9}\\.[0-9]{1,9}\\.[0-9]{1,9}(?:-[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$");

    private static final Set<String> ALLOWED_HOSTS = new HashSet<>(Arrays.asList(
        "github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com"
    ));

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final AtomicBoolean syncing = new AtomicBoolean(false);
    private final AtomicBoolean destroyed = new AtomicBoolean(false);
    private Runnable pendingReloadRunnable = null;
    private Runnable watchdogRunnable = null;

    private volatile String syncPhase = "idle";
    private volatile String syncTargetVersion = null;
    private volatile long syncDownloadedBytes = 0;
    private volatile long syncTotalBytes = 0;

    @Override
    public void load() {
        super.load();
        armWatchdogIfNeeded();
    }

    @Override
    protected void handleOnDestroy() {
        destroyed.set(true);
        cancelMainCallbacks();
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private void cancelMainCallbacks() {
        if (pendingReloadRunnable != null) {
            mainHandler.removeCallbacks(pendingReloadRunnable);
            pendingReloadRunnable = null;
        }
        if (watchdogRunnable != null) {
            mainHandler.removeCallbacks(watchdogRunnable);
            watchdogRunnable = null;
        }
    }

    private void armWatchdogIfNeeded() {
        Context ctx = getContext();
        if (ctx == null || destroyed.get()) return;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String unconfirmed = prefs.getString(KEY_UNCONFIRMED_VERSION, null);
        if (unconfirmed == null) return;
        if (watchdogRunnable != null) {
            mainHandler.removeCallbacks(watchdogRunnable);
        }
        final String expectedUnconfirmed = unconfirmed;
        watchdogRunnable = () -> {
            if (destroyed.get()) return;
            Context c = getContext();
            Bridge b = getBridge();
            if (c == null || b == null) return;
            SharedPreferences p = c.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String stillUnconfirmed = p.getString(KEY_UNCONFIRMED_VERSION, null);
            if (!expectedUnconfirmed.equals(stillUnconfirmed)) return;
            rollbackUnconfirmedLocked(c, p, expectedUnconfirmed);
            File fallbackDir = currentValidActiveDir(c, p);
            if (fallbackDir != null) {
                b.setServerBasePath(fallbackDir.getAbsolutePath());
            } else {
                b.setServerAssetPath("public");
            }
        };
        mainHandler.postDelayed(watchdogRunnable, WATCHDOG_TIMEOUT_MS);
    }

    private void disarmWatchdog() {
        if (watchdogRunnable != null) {
            mainHandler.removeCallbacks(watchdogRunnable);
            watchdogRunnable = null;
        }
    }

    /** Resolves an active verified OTA bundle directory on cold launch, with crash-loop rollback. */
    public static synchronized File resolveLaunchOtaDirectory(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String bundled = readBundledVersion(context);
        String lastBundled = prefs.getString(KEY_LAST_BUNDLED, null);
        SharedPreferences.Editor ed = prefs.edit();
        if (lastBundled == null || !lastBundled.equals(bundled)) {
            if (lastBundled != null) {
                ed.remove(KEY_FAILED_VERSIONS);
            }
            ed.putString(KEY_LAST_BUNDLED, bundled);
        }

        // Drop stale entries <= bundled
        String pending = prefs.getString(KEY_PENDING_VERSION, null);
        if (pending != null && (!isValidSemver(pending) || compareSemver(pending, bundled) <= 0)) {
            ed.remove(KEY_PENDING_VERSION);
            pending = null;
        }
        String active = prefs.getString(KEY_ACTIVE_VERSION, null);
        if (active != null && (!isValidSemver(active) || compareSemver(active, bundled) <= 0)) {
            ed.remove(KEY_ACTIVE_VERSION).remove(KEY_UNCONFIRMED_VERSION).remove(KEY_UNCONFIRMED_ATTEMPTS);
            active = null;
        }
        String prev = prefs.getString(KEY_PREVIOUS_VERSION, null);
        if (prev != null && (!isValidSemver(prev) || compareSemver(prev, bundled) <= 0)) {
            ed.remove(KEY_PREVIOUS_VERSION);
            prev = null;
        }
        ed.apply();

        // Crash-loop rollback if previous unconfirmed launch failed repeatedly
        String unconfirmed = prefs.getString(KEY_UNCONFIRMED_VERSION, null);
        int attempts = prefs.getInt(KEY_UNCONFIRMED_ATTEMPTS, 0);
        if (unconfirmed != null) {
            if (attempts >= MAX_UNCONFIRMED_BOOT_ATTEMPTS) {
                rollbackUnconfirmedLocked(context, prefs, unconfirmed);
            } else {
                prefs.edit().putInt(KEY_UNCONFIRMED_ATTEMPTS, attempts + 1).apply();
            }
        }

        // Promote staged pendingVersion if current launch is confirmed
        if (prefs.getString(KEY_UNCONFIRMED_VERSION, null) == null) {
            String candidate = prefs.getString(KEY_PENDING_VERSION, null);
            if (candidate != null) {
                Set<String> failed = readFailedVersions(prefs);
                if (isValidSemver(candidate)
                    && !failed.contains(candidate)
                    && compareSemver(candidate, bundled) > 0
                    && hasValidBundleDir(context, candidate)) {
                    String curActive = prefs.getString(KEY_ACTIVE_VERSION, null);
                    SharedPreferences.Editor promote = prefs.edit();
                    if (curActive != null && compareSemver(curActive, bundled) > 0 && hasValidBundleDir(context, curActive)) {
                        promote.putString(KEY_PREVIOUS_VERSION, curActive);
                    } else {
                        promote.remove(KEY_PREVIOUS_VERSION);
                    }
                    promote
                        .putString(KEY_ACTIVE_VERSION, candidate)
                        .remove(KEY_PENDING_VERSION)
                        .putString(KEY_UNCONFIRMED_VERSION, candidate)
                        .putInt(KEY_UNCONFIRMED_ATTEMPTS, 1)
                        .apply();
                } else {
                    prefs.edit().remove(KEY_PENDING_VERSION).apply();
                }
            }
        }

        garbageCollectBundles(context, prefs);
        return currentValidActiveDir(context, prefs);
    }

    private static void rollbackUnconfirmedLocked(Context context, SharedPreferences prefs, String failedVer) {
        String bundled = readBundledVersion(context);
        Set<String> failed = readFailedVersions(prefs);
        failed.add(failedVer);
        String prev = prefs.getString(KEY_PREVIOUS_VERSION, null);
        String fallback = null;
        if (prev != null && !failed.contains(prev) && compareSemver(prev, bundled) > 0 && hasValidBundleDir(context, prev)) {
            fallback = prev;
        }
        SharedPreferences.Editor ed = prefs.edit();
        ed.putStringSet(KEY_FAILED_VERSIONS, failed);
        if (failedVer.equals(prefs.getString(KEY_PENDING_VERSION, null))) {
            ed.remove(KEY_PENDING_VERSION);
        }
        ed.remove(KEY_PREVIOUS_VERSION);
        if (fallback != null) {
            ed.putString(KEY_ACTIVE_VERSION, fallback)
                .putString(KEY_UNCONFIRMED_VERSION, fallback)
                .putInt(KEY_UNCONFIRMED_ATTEMPTS, 1);
        } else {
            ed.remove(KEY_ACTIVE_VERSION)
                .remove(KEY_UNCONFIRMED_VERSION)
                .remove(KEY_UNCONFIRMED_ATTEMPTS);
        }
        ed.apply();
    }

    private static File currentValidActiveDir(Context context, SharedPreferences prefs) {
        String bundled = readBundledVersion(context);
        String active = prefs.getString(KEY_ACTIVE_VERSION, null);
        if (active != null && isValidSemver(active) && compareSemver(active, bundled) > 0 && hasValidBundleDir(context, active)) {
            return bundleDir(context, active);
        }
        if (active != null) {
            prefs.edit().remove(KEY_ACTIVE_VERSION).remove(KEY_UNCONFIRMED_VERSION).remove(KEY_UNCONFIRMED_ATTEMPTS).apply();
        }
        return null;
    }

    @PluginMethod
    public void notifyAppReady(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().remove(KEY_UNCONFIRMED_VERSION).remove(KEY_UNCONFIRMED_ATTEMPTS).apply();
            garbageCollectBundles(ctx, prefs);
        }
        disarmWatchdog();
        JSObject payload = buildStatusPayload();
        payload.put("confirmed", true);
        call.resolve(payload);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(buildStatusPayload());
    }

    @PluginMethod
    public void resetToBundled(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                .remove(KEY_ACTIVE_VERSION)
                .remove(KEY_PREVIOUS_VERSION)
                .remove(KEY_PENDING_VERSION)
                .remove(KEY_UNCONFIRMED_VERSION)
                .remove(KEY_UNCONFIRMED_ATTEMPTS)
                .apply();
            garbageCollectBundles(ctx, prefs);
        }
        disarmWatchdog();
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    @PluginMethod
    public void applyUpdate(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null || destroyed.get() || syncing.get()) {
            JSObject out = new JSObject();
            out.put("applied", false);
            out.put("activeVersion", currentActiveVersion());
            call.resolve(out);
            return;
        }
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String pending = prefs.getString(KEY_PENDING_VERSION, null);
        String bundled = readBundledVersion(ctx);
        Set<String> failed = readFailedVersions(prefs);
        if (pending == null
            || !isValidSemver(pending)
            || failed.contains(pending)
            || compareSemver(pending, bundled) <= 0
            || !hasValidBundleDir(ctx, pending)) {
            JSObject out = new JSObject();
            out.put("applied", false);
            out.put("activeVersion", currentActiveVersion());
            call.resolve(out);
            return;
        }

        String curActive = prefs.getString(KEY_ACTIVE_VERSION, null);
        SharedPreferences.Editor ed = prefs.edit();
        if (curActive != null && compareSemver(curActive, bundled) > 0 && hasValidBundleDir(ctx, curActive)) {
            ed.putString(KEY_PREVIOUS_VERSION, curActive);
        } else {
            ed.remove(KEY_PREVIOUS_VERSION);
        }
        ed.putString(KEY_ACTIVE_VERSION, pending)
            .remove(KEY_PENDING_VERSION)
            .putString(KEY_UNCONFIRMED_VERSION, pending)
            .putInt(KEY_UNCONFIRMED_ATTEMPTS, 1)
            .apply();

        final File targetDir = bundleDir(ctx, pending);
        JSObject out = new JSObject();
        out.put("applied", true);
        out.put("activeVersion", pending);
        call.resolve(out);

        if (pendingReloadRunnable != null) {
            mainHandler.removeCallbacks(pendingReloadRunnable);
        }
        pendingReloadRunnable = () -> {
            if (destroyed.get()) return;
            Bridge b = getBridge();
            if (b != null) {
                armWatchdogIfNeeded();
                b.setServerBasePath(targetDir.getAbsolutePath());
            }
        };
        mainHandler.postDelayed(pendingReloadRunnable, 150);
    }

    @PluginMethod
    public void sync(PluginCall call) {
        if (destroyed.get()) {
            JSObject res = new JSObject();
            res.put("status", "error");
            res.put("error", "Plugin destroyed");
            call.resolve(res);
            return;
        }
        if (!syncing.compareAndSet(false, true)) {
            JSObject busy = new JSObject();
            busy.put("status", "in_progress");
            busy.put("bundledVersion", readBundledVersionSafe());
            busy.put("activeVersion", currentActiveVersion());
            busy.put("nativeBridgeVersion", NATIVE_BRIDGE_VERSION);
            call.resolve(busy);
            return;
        }
        executor.execute(() -> {
            try {
                JSObject result = runSyncBlocking();
                call.resolve(result);
            } catch (Exception e) {
                JSObject err = new JSObject();
                err.put("status", "error");
                err.put("bundledVersion", readBundledVersionSafe());
                err.put("activeVersion", currentActiveVersion());
                err.put("nativeBridgeVersion", NATIVE_BRIDGE_VERSION);
                err.put("error", e.getMessage() != null ? e.getMessage() : "OTA sync failed");
                call.resolve(err);
            } finally {
                syncPhase = "idle";
                syncTargetVersion = null;
                syncDownloadedBytes = 0;
                syncTotalBytes = 0;
                syncing.set(false);
                emitStatusChange();
            }
        });
    }

    private JSObject runSyncBlocking() throws Exception {
        Context ctx = getContext();
        if (ctx == null || destroyed.get()) throw new IOException("Context unavailable");
        String bundled = readBundledVersion(ctx);
        String active = currentActiveVersion();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String pending = prefs.getString(KEY_PENDING_VERSION, null);
        Set<String> failed = readFailedVersions(prefs);

        syncPhase = "checking";
        emitStatusChange();

        byte[] manifestBytes = fetchBytesWithAllowlist(MANIFEST_URL, MAX_MANIFEST_BYTES);
        JSONObject m = new JSONObject(new String(manifestBytes, StandardCharsets.UTF_8));
        int schema = m.optInt("schema", 0);
        String appId = m.optString("appId", "");
        String webVersion = m.optString("webVersion", "");
        int minBridge = m.optInt("minNativeBridgeVersion", 0);
        String bundleUrl = m.optString("bundleUrl", "");
        String expectedSha = m.optString("sha256", "").toLowerCase(Locale.US);
        long sizeBytes = m.optLong("sizeBytes", -1);
        String publishedAt = m.optString("publishedAt", "");
        String signature = m.optString("signature", "");

        if (schema != 1
            || !APP_ID.equals(appId)
            || !isValidSemver(webVersion)
            || minBridge < 1
            || sizeBytes <= 0
            || sizeBytes > MAX_BUNDLE_BYTES) {
            throw new IOException("Invalid OTA manifest fields");
        }
        if (!verifySignature(appId, webVersion, minBridge, bundleUrl, expectedSha, sizeBytes, publishedAt, signature)) {
            throw new SecurityException("Invalid OTA manifest signature");
        }

        JSObject base = new JSObject();
        base.put("bundledVersion", bundled);
        base.put("activeVersion", active);
        base.put("latestVersion", webVersion);
        base.put("minNativeBridgeVersion", minBridge);
        base.put("nativeBridgeVersion", NATIVE_BRIDGE_VERSION);

        if (minBridge > NATIVE_BRIDGE_VERSION) {
            base.put("status", "incompatible_bridge");
            return base;
        }
        if (failed.contains(webVersion)) {
            base.put("status", "blocked_version");
            return base;
        }
        String highestKnown = active;
        if (pending != null && isValidSemver(pending) && compareSemver(pending, highestKnown) > 0 && hasValidBundleDir(ctx, pending)) {
            highestKnown = pending;
        }
        if (webVersion.equals(pending) && hasValidBundleDir(ctx, webVersion)) {
            base.put("status", "already_staged");
            base.put("pendingVersion", pending);
            return base;
        }
        if (compareSemver(webVersion, highestKnown) <= 0) {
            base.put("status", "up_to_date");
            if (pending != null) base.put("pendingVersion", pending);
            return base;
        }

        syncPhase = "downloading";
        syncTargetVersion = webVersion;
        syncTotalBytes = sizeBytes;
        syncDownloadedBytes = 0;
        emitStatusChange();

        File stagingRoot = new File(ctx.getFilesDir(), "vibe_ota/staging");
        stagingRoot.mkdirs();
        File zipFile = new File(stagingRoot, webVersion + ".zip");
        File tmpDir = new File(stagingRoot, "extract_" + webVersion + "_" + System.currentTimeMillis());
        try {
            downloadToFileWithAllowlist(bundleUrl, zipFile, sizeBytes);

            syncPhase = "installing";
            emitStatusChange();

            String actualSha = sha256File(zipFile);
            if (!expectedSha.equals(actualSha)) {
                throw new SecurityException("OTA bundle SHA-256 mismatch");
            }

            File targetDir = bundleDir(ctx, webVersion);
            extractZipSafely(zipFile, tmpDir);
            File indexFile = new File(tmpDir, "index.html");
            if (!indexFile.isFile() || indexFile.length() <= 0) {
                throw new IOException("Extracted OTA bundle missing valid index.html");
            }
            deleteRecursive(targetDir);
            targetDir.getParentFile().mkdirs();
            if (!tmpDir.renameTo(targetDir)) {
                throw new IOException("Failed to commit extracted OTA bundle");
            }
            tmpDir = null;
        } finally {
            if (zipFile.exists()) zipFile.delete();
            if (tmpDir != null && tmpDir.exists()) deleteRecursive(tmpDir);
        }

        prefs.edit().putString(KEY_PENDING_VERSION, webVersion).apply();
        garbageCollectBundles(ctx, prefs);
        base.put("status", "staged");
        base.put("pendingVersion", webVersion);
        return base;
    }

    private JSObject buildStatusPayload() {
        Context ctx = getContext();
        String bundled = ctx != null ? readBundledVersion(ctx) : "0.3.0";
        String active = currentActiveVersion();
        String pending = ctx != null
            ? ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_PENDING_VERSION, null)
            : null;
        JSObject obj = new JSObject();
        obj.put("bundledVersion", bundled);
        obj.put("activeVersion", active);
        obj.put("isOtaActive", !active.equals(bundled));
        obj.put("nativeBridgeVersion", NATIVE_BRIDGE_VERSION);
        obj.put("isSyncing", syncing.get());
        obj.put("syncPhase", syncPhase);
        obj.put("manifestUrl", MANIFEST_URL);
        if (pending != null) obj.put("pendingVersion", pending);
        if (syncTargetVersion != null) obj.put("syncTargetVersion", syncTargetVersion);
        if (syncTotalBytes > 0) {
            obj.put("syncDownloadedBytes", syncDownloadedBytes);
            obj.put("syncTotalBytes", syncTotalBytes);
        }
        return obj;
    }

    /** Safely dispatches statusChange notifications onto Capacitor's plugin handler thread. */
    private void emitStatusChange() {
        if (destroyed.get()) return;
        final JSObject payload = buildStatusPayload();
        execute(() -> {
            if (!destroyed.get() && getBridge() != null) {
                notifyListeners("statusChange", payload);
            }
        });
    }

    private String readBundledVersionSafe() {
        Context ctx = getContext();
        return ctx != null ? readBundledVersion(ctx) : "0.3.0";
    }

    private String currentActiveVersion() {
        Context ctx = getContext();
        if (ctx == null) return "0.3.0";
        String bundled = readBundledVersion(ctx);
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String active = prefs.getString(KEY_ACTIVE_VERSION, null);
        if (active != null && isValidSemver(active) && compareSemver(active, bundled) > 0 && hasValidBundleDir(ctx, active)) {
            return active;
        }
        return bundled;
    }

    private static Set<String> readFailedVersions(SharedPreferences prefs) {
        Set<String> stored = prefs.getStringSet(KEY_FAILED_VERSIONS, null);
        return stored != null ? new HashSet<>(stored) : new HashSet<>();
    }

    private static void garbageCollectBundles(Context context, SharedPreferences prefs) {
        File bundlesRoot = new File(context.getFilesDir(), "vibe_ota/bundles");
        if (!bundlesRoot.isDirectory()) return;
        Set<String> keep = new HashSet<>();
        String a = prefs.getString(KEY_ACTIVE_VERSION, null);
        String p = prefs.getString(KEY_PENDING_VERSION, null);
        String prev = prefs.getString(KEY_PREVIOUS_VERSION, null);
        if (a != null) keep.add(a);
        if (p != null) keep.add(p);
        if (prev != null) keep.add(prev);
        File[] children = bundlesRoot.listFiles();
        if (children == null) return;
        for (File child : children) {
            if (!keep.contains(child.getName())) {
                deleteRecursive(child);
            }
        }
    }

    private static String readBundledVersion(Context context) {
        try {
            PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            if (info.versionName != null && !info.versionName.isEmpty()) return info.versionName;
        } catch (Exception ignored) {
        }
        return "0.3.0";
    }

    private static boolean isValidSemver(String version) {
        return version != null && version.length() <= 64 && SEMVER_RE.matcher(version).matches();
    }

    private static File bundleDir(Context context, String version) {
        if (!isValidSemver(version)) {
            throw new IllegalArgumentException("Invalid SemVer: " + version);
        }
        return new File(new File(context.getFilesDir(), "vibe_ota/bundles"), version);
    }

    private static boolean hasValidBundleDir(Context context, String version) {
        if (!isValidSemver(version)) return false;
        File dir = bundleDir(context, version);
        File idx = new File(dir, "index.html");
        return dir.isDirectory() && idx.isFile() && idx.length() > 0;
    }

    private static boolean verifySignature(
        String appId,
        String webVersion,
        int minBridge,
        String bundleUrl,
        String sha256,
        long sizeBytes,
        String publishedAt,
        String signatureB64
    ) throws Exception {
        String canonical =
            "vibe-ota-v1\n" +
            "appId=" + appId + "\n" +
            "webVersion=" + webVersion + "\n" +
            "minNativeBridgeVersion=" + minBridge + "\n" +
            "bundleUrl=" + bundleUrl + "\n" +
            "sha256=" + sha256 + "\n" +
            "sizeBytes=" + sizeBytes + "\n" +
            "publishedAt=" + publishedAt + "\n";
        byte[] spkiDer = Base64.decode(PUBLIC_KEY_SPKI_BASE64, Base64.DEFAULT);
        PublicKey pubKey = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(spkiDer));
        byte[] sigBytes = Base64.decode(signatureB64.trim(), Base64.DEFAULT);
        Signature verifier = Signature.getInstance("SHA256withECDSA");
        verifier.initVerify(pubKey);
        verifier.update(canonical.getBytes(StandardCharsets.UTF_8));
        return verifier.verify(sigBytes);
    }

    private HttpURLConnection openAllowlistedHttps(String urlStr) throws IOException {
        String current = urlStr;
        for (int hops = 0; hops <= MAX_REDIRECTS; hops++) {
            URL url = new URL(current);
            if (!"https".equalsIgnoreCase(url.getProtocol())) {
                throw new SecurityException("Non-HTTPS OTA URL rejected");
            }
            if (url.getUserInfo() != null && !url.getUserInfo().isEmpty()) {
                throw new SecurityException("URL userinfo rejected");
            }
            int port = url.getPort();
            if (port != -1 && port != 443) {
                throw new SecurityException("Non-443 OTA port rejected");
            }
            String host = url.getHost() != null ? url.getHost().toLowerCase(Locale.US) : "";
            if (!ALLOWED_HOSTS.contains(host)) {
                throw new SecurityException("Disallowed OTA host: " + host);
            }
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(30000);
            conn.setRequestProperty("Cache-Control", "no-cache");
            int code = conn.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = conn.getHeaderField("Location");
                conn.disconnect();
                if (loc == null || loc.isEmpty()) throw new IOException("Redirect without Location");
                current = new URL(url, loc).toString();
                continue;
            }
            if (code != HttpURLConnection.HTTP_OK) {
                conn.disconnect();
                throw new IOException("HTTP " + code);
            }
            return conn;
        }
        throw new IOException("Too many redirects");
    }

    private byte[] fetchBytesWithAllowlist(String urlStr, long maxBytes) throws IOException {
        HttpURLConnection conn = openAllowlistedHttps(urlStr);
        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            long total = 0;
            int n;
            while ((n = in.read(buf)) != -1) {
                total += n;
                if (total > maxBytes) throw new IOException("Payload exceeds size limit");
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        } finally {
            conn.disconnect();
        }
    }

    private void downloadToFileWithAllowlist(String urlStr, File dest, long expectedSize) throws IOException {
        HttpURLConnection conn = openAllowlistedHttps(urlStr);
        long lastEmit = 0;
        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buf = new byte[16384];
            long total = 0;
            int n;
            while ((n = in.read(buf)) != -1) {
                total += n;
                if (total > MAX_BUNDLE_BYTES || (expectedSize > 0 && total > expectedSize)) {
                    throw new IOException("Bundle exceeds expected size");
                }
                out.write(buf, 0, n);
                syncDownloadedBytes = total;
                long now = System.currentTimeMillis();
                if (now - lastEmit >= 120) {
                    lastEmit = now;
                    emitStatusChange();
                }
            }
            emitStatusChange();
        } finally {
            conn.disconnect();
        }
    }

    private static String sha256File(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new BufferedInputStream(new FileInputStream(f))) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) {
                md.update(buf, 0, n);
            }
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) {
            sb.append(String.format(Locale.US, "%02x", b));
        }
        return sb.toString();
    }

    private static void extractZipSafely(File zipFile, File destDir) throws IOException {
        destDir.mkdirs();
        String canonicalDest = destDir.getCanonicalPath() + File.separator;
        int entryCount = 0;
        long totalBytes = 0;
        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            byte[] buf = new byte[16384];
            while ((entry = zis.getNextEntry()) != null) {
                entryCount++;
                if (entryCount > MAX_ENTRIES) throw new IOException("Too many ZIP entries");
                String name = entry.getName();
                if (name == null || name.isEmpty() || name.contains("..")) {
                    throw new SecurityException("Unsafe ZIP path: " + name);
                }
                File outFile = new File(destDir, name);
                String canonicalOut = outFile.getCanonicalPath();
                if (!canonicalOut.startsWith(canonicalDest)) {
                    throw new SecurityException("Zip slip detected: " + name);
                }
                if (entry.isDirectory()) {
                    outFile.mkdirs();
                } else {
                    outFile.getParentFile().mkdirs();
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        int n;
                        while ((n = zis.read(buf)) != -1) {
                            totalBytes += n;
                            if (totalBytes > MAX_BUNDLE_BYTES * 2) throw new IOException("ZIP expansion limit exceeded");
                            fos.write(buf, 0, n);
                        }
                    }
                }
                zis.closeEntry();
            }
        }
    }

    private static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] children = f.listFiles();
            if (children != null) {
                for (File c : children) deleteRecursive(c);
            }
        }
        f.delete();
    }

    /** SemVer 2.0 comparison including prerelease ordering (0.3.1-rc.1 < 0.3.1). */
    private static int compareSemver(String a, String b) {
        String[] splitA = a.split("-", 2);
        String[] splitB = b.split("-", 2);
        String[] coreA = splitA[0].split("\\.");
        String[] coreB = splitB[0].split("\\.");
        int len = Math.max(coreA.length, coreB.length);
        for (int i = 0; i < len; i++) {
            int va = i < coreA.length ? parseIntSafe(coreA[i]) : 0;
            int vb = i < coreB.length ? parseIntSafe(coreB[i]) : 0;
            if (va != vb) return Integer.compare(va, vb);
        }
        boolean hasPreA = splitA.length > 1;
        boolean hasPreB = splitB.length > 1;
        if (!hasPreA && !hasPreB) return 0;
        if (!hasPreA) return 1;
        if (!hasPreB) return -1;
        return splitA[1].compareTo(splitB[1]);
    }

    private static int parseIntSafe(String s) {
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
