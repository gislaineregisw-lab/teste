#!/bin/sh
set -eu

OUTPUT_FILE="/usr/share/nginx/html/app-config.js"

if [ -z "${BENZECAO_APPS_SCRIPT_URL:-}" ]; then
    echo "ERRO: BENZECAO_APPS_SCRIPT_URL nao definido no ambiente do container." >&2
    exit 1
fi

ESCAPED_URL=$(printf '%s' "$BENZECAO_APPS_SCRIPT_URL" | sed "s/\\\\/\\\\\\\\/g; s/'/'\"'\"'/g")

cat > "$OUTPUT_FILE" <<EOF
window.BENZECAO_CONFIG = Object.freeze({
    appsScriptUrl: '$ESCAPED_URL'
});
EOF

echo "app-config.js gerado em runtime."
