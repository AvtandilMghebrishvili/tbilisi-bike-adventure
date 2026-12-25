#!/usr/bin/env python3
"""The radio and the street music: python3 tools/music_build.py rawDir      rawDir = what tools/sound_fetch.py brought (624710 110333 690455).
Cuts, evens the loudness, writes site/snd/m-*.mp3 (not in index.json: js/music.js streams them only when wanted) and credits/music.json."""
import json, os, subprocess, sys
raw = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ix = json.load(open(f'{raw}/index.json')); cr = []
# name, freesound id, from, seconds, loudness, bit rate, channels, credit in Georgian
L = [('choir', '624710', .3, 34.6, -20, 96, 2, 'მოჭრილი და გათანაბრებული. სამების ტაძართან ჩაწერილი საბავშვო გუნდის რეპეტიცია.'), ('strings', '110333', 0, 76, -20, 80, 1, 'მოჭრილი და გათანაბრებული. თამბურა ფანდურის შორეული ნათესავია.'), ('duduk', '690455', 0, 63.5, -21, 96, 2, 'მოჭრილი და გათანაბრებული.')]
for n, i, a, l, lu, br, ch, ka in L:
    o = f'{R}/site/snd/m-{n}.mp3'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(a), '-t', str(l), '-i', f'{raw}/{i}.mp3', '-af', f'highpass=f=45,loudnorm=I={lu}:TP=-2:LRA=11,afade=t=in:d=0.4,afade=t=out:st={l - 3.5}:d=3.5', '-ar', '44100', '-ac', str(ch), '-b:a', f'{br}k', '-map_metadata', '-1', o], check=True)
    q = ix[i]; cr.append(dict(name=q['name'], by=q['by'], url=q['url'], license=q['license'], changed=f'Cut to {round(l)} s, loudness evened, faded.', changed_ka=ka)); print(n, os.path.getsize(o) // 1000, 'KB', q['license'])
json.dump(cr, open(f'{R}/credits/music.json', 'w'), ensure_ascii=False, indent=1)
