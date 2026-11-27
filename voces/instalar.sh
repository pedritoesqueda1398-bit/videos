#!/usr/bin/env bash
# Instala el motor de voces (Piper) y descarga las voces en español.
# Uso: bash voces/instalar.sh     (idempotente: se puede repetir)
set -euo pipefail
cd "$(dirname "$0")"

command -v espeak-ng >/dev/null || (apt-get install -y -q espeak-ng || (apt-get update -q && apt-get install -y -q espeak-ng)) >/dev/null 2>&1 || true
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
mkdir -p modelos/kokoro
K=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for par in kokoro-v1.0.onnx:325532387 voices-v1.0.bin:28214398; do
  f=${par%%:*}; tam=${par##*:}
  for i in 1 2 3 4 5 6; do
    [ "$(stat -c %s "modelos/kokoro/$f" 2>/dev/null || echo 0)" = "$tam" ] && break
    curl -sSL -C - -o "modelos/kokoro/$f" "$K/$f" || sleep 3
  done
done
echo "Voces listas: $(ls modelos/*.onnx | wc -l)"
