#!/bin/bash
set -e

OPENCLAW_DIR="/home/node/.openclaw"
OPENCLAW_CONFIG="$OPENCLAW_DIR/openclaw.json"

# ── 1. Create required directories (no-op if they already exist) ──
mkdir -p "$OPENCLAW_DIR/workspace" \
         "$OPENCLAW_DIR/sessions" \
         "$OPENCLAW_DIR/canvas" \
         "$OPENCLAW_DIR/cron" \
         "$OPENCLAW_DIR/static"

# # ── 2. Seed / merge openclaw.json with DAppNode-safe defaults ──
# DEFAULTS='{
#   "bind": "lan",
#   "port": 18789,
#   "controlUi": {
#     "dangerouslyAllowHostHeaderOriginFallback": true,
#     "allowInsecureAuth": true,
#     "dangerouslyDisableDeviceAuth": true
#   }
# }'

# if [ ! -f "$OPENCLAW_CONFIG" ]; then
#   echo "[ INFO ] Creating default openclaw.json"
#   echo "$DEFAULTS" > "$OPENCLAW_CONFIG"
# else
#   echo "[ INFO ] Merging defaults into existing openclaw.json (additive only)"
#   node -e "
#     const fs = require('fs');
#     const defaults = JSON.parse(process.argv[1]);
#     const existing = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));

#     function deepMerge(target, source) {
#       for (const key of Object.keys(source)) {
#         if (!(key in target)) {
#           target[key] = source[key];
#         } else if (
#           typeof target[key] === 'object' && target[key] !== null && !Array.isArray(target[key]) &&
#           typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])
#         ) {
#           deepMerge(target[key], source[key]);
#         }
#       }
#       return target;
#     }

#     const merged = deepMerge(existing, defaults);
#     fs.writeFileSync(process.argv[2], JSON.stringify(merged, null, 2) + '\n');
#   " "$DEFAULTS" "$OPENCLAW_CONFIG"
# fi

# ── 3. Fix ownership (runs as root, supervisord drops to node) ──
chown -R node:node /home/node 2>/dev/null || true

echo "[ INFO ] Starting supervisord"
exec supervisord -c /etc/supervisord/supervisord.conf
