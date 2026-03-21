#!/bin/sh
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${1:-$ROOT_DIR/.env}"
OUTPUT_FILE="${2:-$ROOT_DIR/app-config.js}"

if [ ! -f "$ENV_FILE" ]; then
    echo "Arquivo de ambiente nao encontrado: $ENV_FILE" >&2
    exit 1
fi

set -a
. "$ENV_FILE"
set +a

if [ -z "${BENZECAO_APPS_SCRIPT_URL:-}" ]; then
    echo "BENZECAO_APPS_SCRIPT_URL nao definido em $ENV_FILE" >&2
    exit 1
fi

ESCAPED_URL=$(printf '%s' "$BENZECAO_APPS_SCRIPT_URL" | sed "s/\\\\/\\\\\\\\/g; s/'/'\"'\"'/g")

cat > "$OUTPUT_FILE" <<EOF
window.BENZECAO_CONFIG = Object.freeze({
    appsScriptUrl: '$ESCAPED_URL'
});
EOF

echo "Arquivo gerado em $OUTPUT_FILE"
