#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=scripts/dev-env.sh
. "$ROOT/scripts/dev-env.sh"

CLIENT="$ROOT/apps/client"
ANDROID_DIR="$CLIENT/android"
PROPS="$ANDROID_DIR/keystore.properties"
KEYSTORE_NAME="xiaonuo-puzzle-release.jks"
KEY_ALIAS="xiaonuopuzzle"
APK_DIR="$ANDROID_DIR/app/build/outputs/apk/release"

log() { printf '\033[1;34m[build-android]\033[0m %s\n' "$*"; }
die() { printf '\033[1;31m[build-android]\033[0m %s\n' "$*" >&2; exit 1; }

command -v node >/dev/null 2>&1 || die "node not found on PATH"
command -v pnpm >/dev/null 2>&1 || die "pnpm not found on PATH"
KEYTOOL="${JAVA_HOME:+$JAVA_HOME/bin/keytool}"
KEYTOOL="${KEYTOOL:-$(command -v keytool || true)}"
[[ -x "$KEYTOOL" ]] || die "keytool not found"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[[ -n "$SDK" && -d "$SDK" ]] || die "Android SDK not found"
if [[ ! -f "$ANDROID_DIR/local.properties" ]]; then
  printf 'sdk.dir=%s\n' "$SDK" > "$ANDROID_DIR/local.properties"
fi

if [[ ! -f "$PROPS" ]]; then
  log "Generating local release keystore ($KEYSTORE_NAME)"
  umask 077
  PASS="$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 40)"
  {
    printf 'storeFile=%s\n' "$KEYSTORE_NAME"
    printf 'storePassword=%s\n' "$PASS"
    printf 'keyAlias=%s\n' "$KEY_ALIAS"
    printf 'keyPassword=%s\n' "$PASS"
  } > "$PROPS"
  chmod 600 "$PROPS"
  XP_KS_PASS="$PASS" "$KEYTOOL" -genkeypair -noprompt \
    -keystore "$ANDROID_DIR/$KEYSTORE_NAME" -storetype PKCS12 \
    -storepass:env XP_KS_PASS -keypass:env XP_KS_PASS \
    -alias "$KEY_ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
    -dname "CN=Xiaonuo Puzzle, O=Xiaonuo Puzzle" >/dev/null 2>&1
  chmod 600 "$ANDROID_DIR/$KEYSTORE_NAME"
  unset PASS
fi

log "Building web client"
(cd "$ROOT" && pnpm --filter @xiaonuo-puzzle/client build)

log "cap sync android"
(cd "$CLIENT" && pnpm exec cap sync android)

log "gradlew testDebugUnitTest assembleRelease"
(cd "$ANDROID_DIR" && ./gradlew --no-daemon testDebugUnitTest assembleRelease)

APK="$APK_DIR/app-release.apk"
[[ -f "$APK" ]] || die "release APK not found at $APK"

APKSIGNER="$(ls -1d "$SDK"/build-tools/*/apksigner 2>/dev/null | sort -V | tail -n 1 || true)"
[[ -x "$APKSIGNER" ]] || die "apksigner not found"
"$APKSIGNER" verify --print-certs "$APK" | grep -E 'Signer #1 certificate (DN|SHA-256)'

VERSION="$(grep -m1 'versionName' "$ANDROID_DIR/app/build.gradle" | sed -E 's/.*"([^"]+)".*/\1/')"
OUT_APK="$APK_DIR/xiaonuo-puzzle-$VERSION-release.apk"
cp -f "$APK" "$OUT_APK"
log "Done: $OUT_APK"
