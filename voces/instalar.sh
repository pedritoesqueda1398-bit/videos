#!/usr/bin/env bash
# Instala el motor de voces (Piper) y descarga las voces en español.
# Uso: bash voces/instalar.sh     (idempotente: se puede repetir)
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x .venv/bin/python ]; then python3 -m venv .venv; fi
.venv/bin/pip install -q -r requirements.txt

mkdir -p modelos
B=https://huggingface.co/rhasspy/piper-voices/resolve/main/es
for p in \
  es_ES/davefx/medium/es_ES-davefx-medium \
  es_ES/sharvard/medium/es_ES-sharvard-medium \
  es_ES/carlfm/x_low/es_ES-carlfm-x_low \
  es_MX/ald/medium/es_MX-ald-medium \
  es_MX/claude/high/es_MX-claude-high \
  es_AR/daniela/high/es_AR-daniela-high; do
  n=$(basename "$p")
  [ -s "modelos/$n.onnx" ] || curl -sSfL -o "modelos/$n.onnx" "$B/$p.onnx"
  [ -s "modelos/$n.onnx.json" ] || curl -sSfL -o "modelos/$n.onnx.json" "$B/$p.onnx.json"
done
echo "Voces listas: $(ls modelos/*.onnx | wc -l)"
