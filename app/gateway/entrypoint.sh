#!/bin/bash
set -e

# Ensure node user owns its home (important when volume is restored)
chown -R node:node /home/node 2>/dev/null || true

echo "[ INFO ] Starting supervisord"
exec supervisord -c /etc/supervisord/supervisord.conf
