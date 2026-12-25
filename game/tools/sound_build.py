#!/usr/bin/env python3
"""Cut, clean, loop and level the raw recordings into site/snd/*.mp3 + site/snd/index.json + credits/sound.json.
usage: sound_build.py rawDir      (rawDir is filled by sound_fetch.py; ids below are freesound ids)
Loops carry a wrapped margin of M seconds on both sides, so the encoder's padding never reaches the loop points."""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, stft, istft, fftconvolve
RAW = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + '/site/snd'; SR = 44100; M = .15
IX = json.load(open(RAW + '/index.json')); used, man, R = {}, {}, np.random.default_rng(7)

def src(i, a=0, b=None, ch=1):
    used.setdefault(str(i), set()); x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f'{RAW}/{i}.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).astype(float)
    x = x[int(a * SR):None if b is None else int(b * SR)]; src.ids.add(str(i)); return x if ch == 2 else x.mean(1, keepdims=True)
src.ids = set()
def filt(x, lo=0, hi=0, o=2):
    if lo: x = sosfiltfilt(butter(o, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfiltfilt(butter(o, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x
def denoise(x, noise, k=1.6, floor=.08):
    # spectral gate: noise = a stretch of the same recording where only the background is heard
    out = []
    for c in range(x.shape[1]):
        _, _, N = stft(noise[:, c], SR, nperseg=2048); f, t, X = stft(x[:, c], SR, nperseg=2048); n = np.sqrt((abs(N) ** 2).mean(1, keepdims=True)); g = np.clip(1 - (k * n / (abs(X) + 1e-12)) ** 2, floor, 1); g = (g + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 3; out.append(istft(X * g, SR, nperseg=2048)[1][:len(x)])
    return np.stack(out, 1)
def even(x, w=.35, amt=1.):
    # flatten slow swells (a car going by) into a steady texture
    n = int(w * SR); e = np.sqrt(abs(fftconvolve((x ** 2).mean(1), np.hanning(n) / np.hanning(n).sum(), 'same'))) + 1e-6; return x * (np.median(e) / e)[:, None] ** amt
def loop(x, f):
    # equal-power crossfade of the tail into the head
    n = int(f * SR); t = np.linspace(0, np.pi / 2, n)[:, None]; y = x[:-n].copy(); y[:n] = x[:n] * np.sin(t) + x[-n:] * np.cos(t); return y
def fade(x, a=.004, b=.06):
    x = x.copy(); a, b = max(1, int(a * SR)), max(1, int(b * SR)); x[:a] *= np.linspace(0, 1, a)[:, None]; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b))[:, None]; return x
def roll(x, sec): return np.roll(x, int(sec * SR), 0)
def fit(x, n): return np.tile(x, (n // len(x) + 1, 1))[:n]
def lufs(x):
    p = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-filter_complex', 'ebur128', '-f', 'null', '-'], input=np.tile(x, (max(1, int(3 * SR / len(x)) + 1), 1)).astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(p.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
def limit(x, top):
    # look-ahead limiter that wraps round, so loops stay loops
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = np.minimum(1, top / (abs(x).max(1) + 1e-9)); w = int(.004 * SR); return x * uniform_filter1d(minimum_filter1d(g, 2 * w + 1, mode='wrap'), w, mode='wrap')[:, None]
def save(name, x, group, kbps, target, looped, note):
    x = x - x.mean(0); g = 10 ** ((target - lufs(x)) / 20)
    x = limit(x * g, .8) if looped else x * min(g, .84 / abs(x).max())
    L = len(x); m = int(M * SR); y = np.concatenate([x[-m:], x, x[:m]]) if looped else x
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-ar', str(SR), f'{OUT}/{name}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
    man[name] = dict(g=group, **({'l': round(L / SR, 5), 'm': M} if looped else {}))
    for i in src.ids: used[i].add(note)
    src.ids.clear(); print(f'{name:9s} {L / SR:6.2f}s {os.path.getsize(f"{OUT}/{name}.mp3") / 1024:6.1f} KB  {lufs(x):6.1f} LUFS  peak {20 * np.log10(abs(x).max()):5.1f}')
def bed(name, x, f=2.5, t=-20, kb=96): save(name, loop(x, f), 'bed', kb, t, True, 'cut, filtered, levelled and made into a seamless loop')
def lp(name, x, f=.5, g='bike', t=-20, kb=64): save(name, loop(x, f), g, kb, t, True, 'cut, filtered, levelled and made into a seamless loop')
def one(name, x, g='bike', t=-16, kb=64, a=.003, b=.08): save(name, fade(x, a, b), g, kb, t, False, 'cut, cleaned and levelled')

os.makedirs(OUT, exist_ok=True); [os.remove(f'{OUT}/{f}') for f in os.listdir(OUT) if f.endswith('.mp3')]
# — city beds, mostly recorded in Tbilisi itself —
sec = lambda s: int(s * SR)
bed('avenue', filt(src(758892, 62, 88, 2), 45))                          # Freedom Square
bed('quarter', even(filt(src(272197, 12, 36, 2), 60), 3, .5))            # Dighomi, a street between blocks
bed('night', even(filt(src(584166, 84, 110, 2), 45), 3, .6))             # from a balcony, two at night
n = sec(24); low = even(filt(src(584166, 120, 144, 2), 60, 2500), 3, .7); birds = filt(src(30338, 0, 20, 2), 1200)
b2 = denoise(filt(src(182503, .2, 13.8, 2), 1100), filt(src(182503, 11.6, 12.4, 2), 1100)); rms = lambda x: np.sqrt((x ** 2).mean()); u = lambda x: x / rms(x)
bed('yard', u(low) * .55 + u(fit(loop(birds, 2), n)) * .6 + roll(u(fit(loop(b2, 1.5), n)), 5) * .35)
lv = src(386667, .1, 6.4, 2); leaves = u(even(fit(loop(filt(lv, 250), 1.2), n), 1.5, .5)); sway = (.75 + .25 * np.sin(np.arange(n) / n * 2 * np.pi * 3))[:, None]
bed('park', leaves * sway * .4 + u(fit(loop(b2, 1.5), n)) * .75 + roll(u(fit(loop(birds, 2), n)), 9) * .22 + u(low) * .2)
bed('river', filt(src(54272, .3, 23.4, 2), 90, 9000), 2)
cr = filt(src(424871, .2, 11.4, 2), 1500); bed('crickets', u(low) * .5 + u(fit(loop(cr, 1.5), n)) * np.array([[.55, .4]]) + roll(u(fit(loop(cr, 1.5), n)), 4.7) * np.array([[.25, .45]]))
w = filt(src(424740, 1.5, 15.5, 1), 110, 5000); w = np.concatenate([w, roll(w, 6)], 1); bed('hills', u(even(w, 1.5, .7)) + u(fit(loop(filt(lv, 500), 1.2), len(w))) * .25)
# a room of talk laid over itself, some of it backwards: a murmur nobody can make words of
t1 = filt(src(260123, .2, 21.8), 180, 4200); t2 = filt(src(244947, .2, 16.4), 180, 4200); n = sec(20); a, b = u(fit(loop(t1, 1), n)), u(fit(loop(t2, 1), n)); k = [a, roll(a[::-1], 3.1), roll(b, 7.7), roll(b[::-1], 2.3), roll(a, 11.3), roll(b[::-1], 13.9)]
mur = np.concatenate([sum(k[::2]) + .5 * sum(k[1::2]), sum(k[1::2]) + .5 * sum(k[::2])], 1); bed('murmur', mur.copy(), 2, kb=80)
cups = filt(src(233586, .3, 6.8), 700); glass = np.zeros((n, 2))
for at, c, g, p in [(1.2, cups[sec(.7):sec(1.6)], .5, .3), (6.4, cups[sec(3.2):sec(4.1)], .4, .75), (10.1, cups[sec(4.9):sec(6.3)], .5, .55), (15.3, cups[sec(2.0):sec(2.7)], .4, .2)]: c = fade(c, .01, .2); glass[sec(at):sec(at) + len(c)] += c / abs(c).max() * g * np.array([[1 - p, p]])
bed('cafe', u(mur) * .12 + glass * .8, 2, kb=80)
# — the bike —
grain = lambda x, at, d, pre=.002: fade(x[max(0, sec(at - pre)):sec(at + d)], .0008, d * .5)
def onsets(x, thr=.25, gap=.04):
    e = abs(x[:, 0]); top = np.percentile(e, 99.95); out = []; i = 0
    while i < len(e):
        if e[i] > thr * top: out.append(i / SR); i += sec(gap)
        else: i += 1
    return out
c = filt(src(156996, .3, 17.5), 900); cl = [grain(c, t, .012) for t in onsets(c)][2:60]; cl = [q / abs(q).max() for q in cl if len(q) > 300]
def ticks(rate, L=3.):
    y = np.zeros((sec(L), 1)); k = round(rate * L)
    for i in range(k): q = cl[R.integers(len(cl))] * R.uniform(.6, 1) * (1 if i % 2 else .82); at = sec((i + R.uniform(-.06, .06)) / k * L); y[(at + np.arange(len(q))) % len(y)] += q
    return y
for nme, r in (('free1', 14), ('free2', 30), ('free3', 58)): save(nme, ticks(r), 'core', 64, -23, True, 'single clicks cut out and set in a row at three speeds')
lp('chain', even(filt(src(390139, 3, 12), 300, 9000), .8, .6), .8, 'core', -22)
ride = filt(src(193399, 8.1, 13.4), 170, 9000, 3); lp('asphalt', even(ride, .3, .6) , .8, 'core')
th = filt(src(267918, 0, 13.2), 90); hits = [grain(th, t, .05) for t in onsets(th, .3, .5)]; th3 = filt(src(267916, 0, 1.2), 90); hits += [grain(th3, t, .05) for t in onsets(th3, .3, .2)]; hits = [h / abs(h).max() for h in hits]
L = sec(4); cob = u(fit(loop(even(ride, .3, .6), .8), L)) * .11
for i in range(92): h = hits[R.integers(len(hits))]; at = sec((i + R.uniform(-.25, .25)) / 92 * 4); cob[(at + np.arange(len(h))) % L] += h * R.uniform(.12, .6) ** 1.4
save('cobbles', filt(cob, 80, 7000), 'core', 64, -20, True, 'single thumps set close together over a rolling tyre, looped')
lp('gravel', even(filt(src(218301, 5, 13), 120, 9000), .4, .7), .8, 'core')
lp('skid', even(filt(src(79014, 8.72, 9.42), 200), .15, .8), .15, 'core', -18)
lp('rush', even(filt(src(424740, 4.5, 11.5), 160, 6000), .5, .8), 1, 'core')
one('bell1', src(383594, .03, 2.4), 'core', b=.3); one('bell2', src(434818, .03, 1.95), 'core', b=.2); one('bell3', filt(src(400695, 3.18, 5.2), 300), 'core', b=.3)
q = src(209207, 20.6, 25.2); q = denoise(filt(q, 500, 9000), filt(src(209207, 10, 14), 500, 9000), 2, .02); e = [rms(q[i:i + 2205]) for i in range(0, len(q) - 2205, 2205)]; p = int(np.argmax(e)) * 2205; one('squeal', q[max(0, p - sec(.3)):p + sec(.45)], 'core', -18, a=.03, b=.15)
one('kerb1', filt(src(267916, .16, .8), 50), 'core', b=.2); T = onsets(filt(src(267918, 0, 13.2), 60), .3, .5); one('kerb2', filt(src(267918, T[0], T[0] + .5), 50), 'core', b=.2); one('land', filt(src(267918, T[-1] - .01, T[-1] + .7), 40), 'core', -14, b=.3)
one('crash1', src(78483, .15, 2.0), 'core', -14, b=.4); one('crash2', src(78483, 3.95, 5.4), 'core', -14, b=.4)
d = np.zeros((sec(.75), 1)); z = src(267908, .02, .5); d[:len(z)] += z / abs(z).max() * .7; z = filt(src(387195, .5, 1.05), 60); d[sec(.13):sec(.13) + len(z)] += z / abs(z).max(); one('dock', d, 'core', b=.2)
# — cars —
for nme, i, a, b in (('car1', 425503, 7.6, 12.4), ('car2', 425649, 8.8, 12.6), ('car3', 425527, 3.6, 7.4)): lp(nme, even(filt(src(i, a, b), 55, 8000), .5), .9, 'city')
lp('idle', filt(src(385929, .1, 7.9), 45, 6000), 1, 'city'); lp('diesel', even(filt(src(425842, 16.5, 23.2), 40, 6000), 1, .7), 1, 'city'); lp('bus', filt(src(165281, .1, 9.9), 40, 7000), 1, 'city')
one('horn1', src(331540, 4.18, 5.1), 'city', b=.12); one('horn2', src(425848, .99, 1.5), 'city', b=.12); one('horn3', src(432641, .1, 1.1), 'city', b=.3); one('horn4', src(425848, 3.78, 4.75), 'city', b=.15)
one('honk1', src(331540, 10.88, 13.0), 'city', b=.15); one('honk2', src(164627, .33, 1.8), 'city', b=.2); one('honk3', src(425848, 5.28, 7.7), 'city', b=.12)
one('hiss1', filt(src(87316, 1.4, 3.0), 200), 'city', b=.15); one('hiss2', filt(src(393663, .3, 2.2), 80), 'city', b=.6); one('busstop', filt(src(331520, 12.6, 16.2), 250, 8000), 'city', -20, a=.4, b=.6)
one('door', filt(src(421848, 9.0, 10.9), 40), 'city', b=.2)
# — people, animals, places —
s = filt(src(219673, 0, 8.1), 140); T = onsets(s, .28, .3); T = sorted(T, key=lambda t: -abs(s[sec(t):sec(t + .06)]).max())[:4]
for i, t in enumerate(T): one(f'step{i + 1}', denoise(s, s[sec(.95):sec(1.15)], 1.3)[max(0, sec(t) - 200):sec(t + .26)], 'city', -20, b=.12)
one('dog1', filt(src(54545, 2.85, 5.5), 200, 5000), 'life', -18, a=.05, b=.5); one('dog2', filt(src(194754, .25, 3.7), 250, 5000), 'life', -18, a=.05, b=.4); one('dog3', filt(src(410555, 7.9, 10.6), 250, 5000), 'life', -18, a=.05, b=.5)
one('wings1', filt(src(104954, .1, 2.4), 200), 'life', -18, b=.6); one('wings2', filt(src(153277, .1, 1.2), 220), 'life', -18, b=.25)
one('swifts', filt(src(395629, 2.4, 7.0), 1800), 'life', -20, a=.2, b=.8); q = filt(src(518559, 0, 60), 900, 3500, 4); p = int(np.argmax(fftconvolve(q[:, 0] ** 2, np.ones(8820), 'same'))); one('owl', denoise(q, q[sec(2):sec(5)], 1.5, .02)[max(0, p - sec(.45)):p + sec(.3)], 'life', -20, a=.05, b=.15)
one('zari1', filt(src(329324, 7.6, 12.4), 110), 'life', -16, b=1.6); one('zari2', filt(src(402382, 3.765, 7.05), 90), 'life', -16, b=.9); one('zari3', filt(src(76405, .02, 4.0), 90), 'life', -16, b=1.2)
lp('fountain', filt(src(168030, 2.4, 11), 150, 9000), 1.2, 'life'); lp('cable', filt(src(136628, .3, 7.8), 50, 6000), 1.2, 'life')
# — the interface —
one('click', filt(src(249931, .74, .86), 200), 'core', -24, b=.05); one('shutter', src(249321, .19, .42), 'core', b=.05)
one('note1', filt(src(396286, 0, .82), 300), 'core', -18, b=.45); one('note2', filt(src(396285, 0, .95), 300), 'core', -18, b=.5)

json.dump(man, open(OUT + '/index.json', 'w'), separators=(',', ':'))
json.dump([dict(name=IX[i]['name'], by={'qubodup': 'Iwan Gabovitch (qubodup), Copyright 2013'}.get(IX[i]['by'], IX[i]['by']), url=IX[i]['url'], license=IX[i]['license'], changed='; '.join(sorted(v))) for i, v in used.items()], open(ROOT + '/credits/sound.json', 'w'), ensure_ascii=False, indent=1)
print('total', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) / 1e6, 'MB,', len(man), 'files,', len(used), 'sources')
