#!/bin/bash
# usage: run-size.sh WxH
S=$1; cd /workspace/work-t48/tools
node t-pill.js $S > ../shots/res/pill-$S.out 2>&1
node t-menu.js $S > ../shots/res/menu-$S.out 2>&1
node t-chat-board.js $S > ../shots/res/chat-$S.out 2>&1
echo done > ../shots/res/done-$S
