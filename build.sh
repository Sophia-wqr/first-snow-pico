#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export XR_KIT="${XR_KIT:-$PWD/xr-kit}"
export SNOW_KEYS="${SNOW_KEYS:-$PWD/signing}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export GODOT="${GODOT:-/Applications/Godot.app/Contents/MacOS/Godot}"
export PATH="${JAVA_HOME:+$JAVA_HOME/bin:}$ANDROID_HOME/build-tools/${BUILD_TOOLS:-37.0.0}:$PATH"
for exe in python3 keytool d8 aapt aapt2 zipalign apksigner unzip; do command -v "$exe" >/dev/null || { echo "Missing $exe · see BUILD.md";exit 1; }; done
test -f "$ANDROID_HOME/platforms/android-35/android.jar" || { echo "Android Platform 35 required";exit 1; }
test -x "$GODOT" || { echo "Set GODOT to the absolute path of the 4.7.1 binary";exit 1; }
"$GODOT" --version |grep -E '^4\.7\.1\.' >/dev/null || { echo "Expected Godot 4.7.1";exit 1; }
python3 prepare.py
cd snowxr
mkdir -p runtime
bash pack/export.sh >runtime/files.log
for name in gestures through;do
  "$GODOT" --headless --path play --xr-mode off --quit-after 480 --script ../pack/$name.gd >runtime/$name.log 2>&1
  grep 'PASS ' runtime/$name.log || { tail -10 runtime/$name.log;exit 1; }
  if grep -qE 'FAIL|SCRIPT ERROR|SHADER ERROR' runtime/$name.log;then tail -12 runtime/$name.log;exit 1;fi
done
python3 pack/package.py
echo "See snowxr/runtime/firstsnow.apk"

