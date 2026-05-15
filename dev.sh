#!/bin/sh
NODE_BIN="/Users/edosaleta/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin"
export PATH="$NODE_BIN:/usr/local/bin:/usr/bin:/bin:$PATH"
export NODE="$NODE_BIN/node"
export NEXT_TELEMETRY_DISABLED=1
exec "$NODE_BIN/node" node_modules/next/dist/bin/next start --port 3000
