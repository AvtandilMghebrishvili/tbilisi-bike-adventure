#!/bin/bash
# run.sh seconds [cmd]
cd /tmp/we; : > log.txt; rm -f chrome.log; mkdir -p /tmp/we/home; S=$1; shift; [ $# = 0 ] && set -- el/electron.exe 'Z:\tmp\we\app' --no-sandbox
(Xvfb :77 -screen 0 1100x700x24 +extension GLX >/tmp/we/x.txt 2>&1 & echo $! >x.pid); sleep 1.5
env -i DISPLAY=:77 HOME=/tmp/we/home PATH=/usr/bin:/bin WINEDEBUG=${WD:--all} WINEPREFIX=/tmp/we/wp WINEDLLOVERRIDES="mscoree,mshtml,windows.ui=;d3dcompiler_47=n,b" URL2="$URL2" JS="$JS" EXTRA="$EXTRA" WIN="$WIN" timeout $S /usr/lib/wine/wine64 "$@" > out.txt 2>&1; echo rc $?
kill $(cat x.pid)
