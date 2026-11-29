#!/bin/bash
cd /workspace/work-t48/tools
for sc in "$@"; do for m in seq all; do timeout 150 node t-ma-eq.js $sc $m > ../shots/ma/eq/out-$sc-$m.txt 2>&1; done; done
echo ok > ../shots/ma/eq/fin-$$
