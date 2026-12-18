#!/bin/bash
set -e
cd "$(dirname "$0")"/..
GODOT="${GODOT:-/Applications/Godot.app/Contents/MacOS/Godot}"
"$GODOT" --headless --path play --xr-mode off --import >runtime/import.log 2>&1
"$GODOT" --headless --path play --xr-mode off --export-pack PICO "$PWD/runtime/base.zip" >runtime/export.log 2>&1
unzip -l runtime/base.zip|tail -12
