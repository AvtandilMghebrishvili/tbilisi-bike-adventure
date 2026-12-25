#!/bin/bash
# go.sh seconds query [js]
export WIN='{"width":660,"height":400,"webPreferences":{"contextIsolation":false,"sandbox":false,"nodeIntegration":false,"preload":"Z:\\tmp\\we\\app\\pre.js"}}' URL2="http://127.0.0.1:8099/index.html?$2" EXTRA="disable-http-cache ${X:-disable-gpu-compositing disable-direct-composition disable-gpu-sandbox}" JS="${3:-[document.body.dataset.mode,document.getElementById('pct')?.textContent,window.game?game.R.info.programs.length+'p':0,localStorage.getItem('tbilisi-fell'),window.game&&game.st.lost]}"; /tmp/we/run.sh $1 </dev/null
grep -E "^[0-9]+s|^E |GONE|LOST" /tmp/we/log.txt | tail -${N:-5} | cut -c1-600; grep -aoE "error X[^,]*|Error compiling dynamic [a-z]*|fallback[^,]*" /tmp/we/out.txt | sort | uniq -c
