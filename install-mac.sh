#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "  Counter-Strike 1.6 — Instalador macOS + Blender"
echo "=================================================="

if [[ "$(uname)" != "Darwin" ]]; then
  echo "Este instalador es para macOS."
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Necesitas Node.js instalado. Instálalo con: brew install node"
  echo "O descárgalo desde https://nodejs.org"
  exit 1
fi

# Detect Blender on macOS and generate real 3D PBR .glb weapon & soldier models
BLENDER_BIN=""
if [[ -x "/Applications/Blender.app/Contents/MacOS/Blender" ]]; then
  BLENDER_BIN="/Applications/Blender.app/Contents/MacOS/Blender"
elif command -v blender >/dev/null 2>&1; then
  BLENDER_BIN="$(command -v blender)"
fi

if [[ -n "${BLENDER_BIN}" ]]; then
  echo "1/4 Blender detectado (${BLENDER_BIN}) — generando modelos 3D PBR (.glb)..."
  "${BLENDER_BIN}" --background --python blender/build_cs16_assets.py
else
  echo "1/4 Blender no encontrado en /Applications/Blender.app — usando modelos PBR integrados."
fi

echo "2/4 Instalando dependencias..."
npm install

echo "3/4 Compilando Counter-Strike 1.6.app para tu Mac ($(uname -m))..."
npm run dist:mac:dir

APP_PATH=$(find release -maxdepth 3 -name "Counter-Strike 1.6.app" | head -n 1)
if [[ -z "${APP_PATH}" ]]; then
  echo "No se encontró Counter-Strike 1.6.app en release/."
  exit 1
fi

echo "4/4 Instalando en /Applications/Counter-Strike 1.6.app..."
rm -rf "/Applications/Counter-Strike 1.6.app"
cp -R "${APP_PATH}" "/Applications/Counter-Strike 1.6.app"
xattr -cr "/Applications/Counter-Strike 1.6.app" 2>/dev/null || true

echo ""
echo "¡Listo! Counter-Strike 1.6 con modelos 3D PBR quedó instalado en Aplicaciones."
echo "Abriendo Counter-Strike 1.6..."
open "/Applications/Counter-Strike 1.6.app"
