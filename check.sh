#!/bin/sh
set -eu
cd "$(dirname "$0")"
for file in gui/init.js gui/data.js gui/format.js gui/pricing.js; do
  node --check "$file"
done
