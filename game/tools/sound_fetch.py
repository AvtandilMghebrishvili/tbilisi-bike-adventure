#!/usr/bin/env python3
"""Fetch freesound preview mp3s from their makers' own pages into a raw folder.
usage: sound_fetch.py outDir id id …      Only CC0 and CC BY pass; anything else is refused.
Writes <id>.mp3 and adds {id:{name,by,url,license,desc}} to index.json (used by sound_build.py for the credits)."""
import html, json, os, re, subprocess, sys, time
out = sys.argv[1]; os.makedirs(out, exist_ok=True); ixf = f'{out}/index.json'; ix = json.load(open(ixf)) if os.path.exists(ixf) else {}
get = lambda u, *a: subprocess.run(['curl', '-sSL', '-f', '-m', '90', *a, u], capture_output=True).stdout
for i in sys.argv[2:]:
    if i in ix and os.path.exists(f'{out}/{i}.mp3'): continue
    p = get(f'https://freesound.org/s/{i}/').decode('utf8', 'replace'); lic = re.search(r'https?://creativecommons\.org/(publicdomain/zero|licenses/[a-z-]+)/([\d.]+)', p); mp3 = re.search(r'https://cdn\.freesound\.org/previews/\d+/%s_\d+-hq\.mp3' % i, p)
    if not lic or not mp3: print(i, 'NOT FOUND'); time.sleep(4); continue
    if lic[1] not in ('publicdomain/zero', 'licenses/by'): print(i, 'REFUSED', lic[1]); time.sleep(4); continue
    og = lambda k: html.unescape(html.unescape((re.search(r'property="%s" content="([^"]*)"' % k, p) or [0, ''])[1])); by = og('og:audio:artist')
    open(f'{out}/{i}.mp3', 'wb').write(get(mp3[0])); d = re.search(r'id="soundDescriptionSection"[^>]*>(.*?)</div>', p, re.S)
    ix[i] = dict(name=og('og:audio:title'), by=by, url=f'https://freesound.org/people/{by}/sounds/{i}/', license='CC0 1.0' if 'zero' in lic[1] else f'CC BY {lic[2]}', desc=re.sub(r'\s+', ' ', re.sub('<[^>]*>', ' ', html.unescape(d[1])))[:300] if d else '')
    json.dump(ix, open(ixf, 'w'), ensure_ascii=False, indent=1); print(i, ix[i]['license'], ix[i]['name'][:60]); time.sleep(3)
