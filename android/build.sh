#!/bin/bash
# Uso: ./build.sh https://USUARIO.github.io/REPO/
set -e
cd "$(dirname "$0")"
URL="$1"; [ -n "$URL" ] || { echo "Falta la URL"; exit 1; }
SDK=/usr/lib/android-sdk/platforms/android-23/android.jar
VER=$(grep -o 'versionName="[^"]*"' AndroidManifest.xml | cut -d'"' -f2)
rm -rf build && mkdir -p build/gen build/classes build/src
cp -r src/* build/src/ && sed -i "s#@@APP_URL@@#$URL#" build/src/es/bfm/gemelo/MainActivity.java
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I $SDK -F build/unsigned.apk
javac --release 8 -nowarn -Xlint:-options -cp $SDK -d build/classes $(find build/src build/gen -name '*.java')
dalvik-exchange --dex --output=build/classes.dex build/classes
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks firma.keystore --ks-pass pass:gemelo2026 --ks-key-alias gemelo --out "build/GemeloGestoria-v$VER.apk" build/aligned.apk
apksigner verify "build/GemeloGestoria-v$VER.apk" && echo "OK build/GemeloGestoria-v$VER.apk"
