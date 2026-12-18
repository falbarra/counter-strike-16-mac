#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "  Counter-Strike 1.6 — Instalador macOS HD"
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

echo "1/3 Instalando dependencias..."
npm install

echo "2/3 Compilando Counter-Strike 1.6.app (con modelos 3D PBR .glb y texturas HD) para tu Mac ($(uname -m))..."
npm run dist:mac:dir

APP_PATH=$(find release -maxdepth 3 -name "Counter-Strike 1.6.app" | head -n 1)
if [[ -z "${APP_PATH}" ]]; then
  echo "No se encontró Counter-Strike 1.6.app en release/."
  exit 1
fi

echo "3/3 Instalando en /Applications/Counter-Strike 1.6.app..."
rm -rf "/Applications/Counter-Strike 1.6.app"
cp -R "${APP_PATH}" "/Applications/Counter-Strike 1.6.app"
xattr -cr "/Applications/Counter-Strike 1.6.app" 2>/dev/null || true

echo ""
echo "¡Listo! Counter-Strike 1.6 HD quedó instalado en Aplicaciones."
echo "Abriendo Counter-Strike 1.6..."
open "/Applications/Counter-Strike 1.6.app"
