#!/bin/bash
cd /workspace/work-t48/tools; mkdir -p ../shots/ma
for s in "$@"; do st=${s##*:}; sz=${s%%:*}; timeout 200 node t-ma-size.js $sz $st shot > ../shots/ma/out-$sz-$st.txt 2>&1; done
echo finished > ../shots/ma/fin-$$.txt
