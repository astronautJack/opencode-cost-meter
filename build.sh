#!/bin/sh
set -eu
cd "$(dirname "$0")"
./node_modules/.bin/vite build
./node_modules/.bin/esbuild src/server.ts --bundle --format=esm --platform=node --outfile=dist/server.js
