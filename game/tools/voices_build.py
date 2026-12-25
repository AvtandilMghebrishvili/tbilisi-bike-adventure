#!/usr/bin/env python3
"""Georgian voices of the passers-by: site/snd/v-*.mp3 (several lines in one file), site/snd/voices.json (where each line lies, what it says), credits/voices.json.
usage: voices_build.py rawDir     needs torch + transformers (the open Georgian recogniser finds where a word begins and ends and checks every cut line)
rawDir/cvraw: clips of Common Voice (CC0), names as there · rawDir/spraw/sNN.flac: Common Voice Spontaneous (CC0) · rawDir/fs: tools/sound_fetch.py
Everything is recorded people. Nothing is synthesised; excerpts are unbroken stretches of a reading, never words put together."""
import difflib, json, os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, stft, istft
RAW = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + '/site/snd'; SR = 24000; sys.path.insert(0, RAW)
import asr
KA = json.load(open(RAW + '/want.json'))
# id: (clip, what is said, English, voice, uses[, start and end letter found by the text itself])
# voice: m w young, M W from forty up, c child. uses: b bumped, n passed too close, s skid, r bell hurried, g greeting, t talk among people, p on the phone, l laugh, o wordless
L = '''1300951|ვაიმე!|Oh my!|m|bns
1300951|ვაიმე, რა ხალხია!|Oh my, what people!|m|bn
4347547|მოიცა!|Hold on!|m|bsr
1298144|მადლობა ღმერთს, გადავრჩით!|Thank God, we survived!|m|bns
7297518|გადარჩა, გადარჩა, რა მაგარია!|Survived, survived, nice!|m|ns
1301749|ყურადღება!|Attention!|m|nsr
1301127|რა მოგივიდა?|What got into you?|m|bns
1301964|რა მოგივიდა, გამაგებინე?|What got into you, tell me?|m|b
1301100|არ შეიძლება ახლოს მოსვლა!|You can't come that close!|m|bn
4261779|ფრთხილად იყავი!|Be careful!|M|bnsr
1301138|რატომ ხარ ასე დაძაბული, ცოტა მოეშვი.|Why so tense? Relax a little.|m|bnr
0128386|მეტი აღარ შემიძლია!|I can't take any more!|m|br
1301825|რატომ არაფერს მეუბნები?!|Why won't you say anything?!|m|b
1301356|კარგი, წადი.|All right, off you go.|m|br
1313058|ეს რა არის?|What is this?|m|ns
0894449|ვაიმე!|Oh my!|w|bns
7513122|ვაიმე!|Oh my!|w|bnsr
0324140|უი!|Oops!|w|bnsr
0324140|მოიცა!|Hold on!|w|bsr
0169628|მოიცა!|Hold on!|W|bsr
3416027|საიდან გაჩნდი, ბიჭო?|Where did you spring from, boy?|w|bnsr
0370878|ეს რა ქენი, კაცო!?|What have you done, man!?|w|b
0318217|ფრთხილად იყავი!|Be careful!|W|bnsr
8221942|რას შვები?|What are you doing?|w|bns
0168428|გზა ყველასია.|The road is for everyone.|w|nr
7990560|თქვენ ნუ გეშინიათ, მაგრად იყავით.|Don't be afraid, stand firm.|w|n
9931927|რა ახალგაზრდა ყოფილა!|How young he is!|w|n
8020311|უკაცრავად.|Excuse me.|w|br
0259317|გამარჯობა!|Hello!|w|g
0085909|გამარჯობა!|Hello!|w|g
2746380|გამარჯობა, როგორ ხარ?|Hello, how are you?|c|g
2748606|გამარჯობა, როგორ ხარ?|Hello, how are you?|m|g
0329446|დილა მშვიდობისა!|Good morning!|w|G
0357883|დილა მშვიდობისა!|Good morning!|c|G
0348830|კაი, ჩემო ძმაო!|Good one, my brother!|w|g
9890585|როგორ ხარ? რას შვრები?|How are you? How is it going?|w|g
0346876|როგორ ხარ? რას შვრები?|How are you? How is it going?|m|g
7627577|გინდა, სირბილში შევეჯიბროთ?|Want to race me on foot?|W|g
0367675|მოგესალმები. როგორ ბრძანდებით?|Greetings. How do you do?|w|g
0525959|აბა, წავიდეთ!|Come on, let's go!|w|gt
1301140|კარგი ადგილია, მაგარ დროს გავატარებთ!|It's a good place, we'll have a great time!|m|gt
1313048|ახლა საით წავიდეთ, ჩემთან თუ შენთან?|Where to now, my place or yours?|m|tp
1303737|დღეს რა დღეა, შაბათია?|What day is it, Saturday?|m|tp
1301174|რა ღირს ეგ შენი პლომბირი?|How much is that ice cream of yours?|m|t
7562463|ჩემი მეგობარი მოვა საღამოს, და რომ დაგიძახებს, გამოდი.|My friend is coming tonight; when he calls you, come out.|m|p
1301356|კარგი, წადი, მაგრამ იცოდე ძალიან არ დააგვიანო, გესმის?!|All right, go, but don't be too late, you hear?!|m|p
9977813|არ გინდა კიდევ ვითამაშოთ?|Don't you want to play some more?|M|t
9977735|კარგი, საინტერესოდ ჩაიარა ამან.|Well, that went in an interesting way.|M|t
1313061|გიორგიმ შენზე თქვა, წერა-კითხვა არ იცისო, მართალია?|Giorgi says you can't read or write, is it true?|m|t
6547865|მოდი, ერთიც გავაკეთოთ, ბარემ.|Come on, let's do one more while we're at it.|m|t
2534709|მე ხაჭაპური მიყვარს.|I love khachapuri.|m|t
2534690|ხუთშაბათ საღამოს თითქოს დრო ჩერდება ხოლმე.|On a Thursday evening time seems to stop.|m|t
s30|ჩემი საყვარელი კერძია ხაჭაპური.|My favourite dish is khachapuri.|M|t
0346876|როგორ ხარ? რას შვრები? შენმა დღემ როგორ ჩაიარა?|How are you? How was your day?|m|p
7297271|გამარჯობა, აქ სადმე ნაყინი ხომ არ იყიდება?|Hello, is there ice cream for sale around here?|w|t
8250377|გუშინ ძალიან გავერთე, უბედნიერესი ვიყავი!|I had such fun yesterday, I was so happy!|W|tp
9890585|როგორ ხარ? რას შვრები? შენმა დღემ როგორ ჩაიარა?|How are you? How was your day?|w|p
7413846|სისულელეების ლაპარაკს მოეშვი და დაჯექი და ჭამე!|Stop talking nonsense, sit down and eat!|w|t
0169628|ნიკა, მოიცა, დაველოდოთ იმ მაჩანჩალებს.|Nika, hold on, let's wait for those slowcoaches.|W|t
0533367|მომწერა, რაც შეიძლება ჩქარა მოდიო.|She texted: come as fast as you can.|w|p
0433626|თურმე იტალიაში ადამიანები სულ გაღიმებულები დადიან!|It seems people in Italy always go about smiling!|w|t
2747589|უშენოდ რა მეშველებოდა?|What would I do without you?|W|tp
9680710|ჩემი ქალიშვილი მოდის და მეკითხება ხოლმე, დედა ისევ ტვიტერში ხარ?|My daughter comes and asks me: mum, on Twitter again?|W|t
0123499|ძალიან კარგი.|Very good.|w|tp
8221942|რას შვები, ისვენებ?|What are you up to, resting?|w|tp
2747275|შაურმა მინდა.|I want a shawarma.|c|t
s10|დღეს თბილისში საკმაოდ... ეე... თბილი და მზიანი ამინდია|Today it is rather warm and sunny in Tbilisi.|w|t
s21|ჩემი საყვარელი კერძია ლობიანი.|My favourite dish is lobiani.|w|t
s23|დღეს ჩვენთან მეტად მოღრუბლული ამინდია.|Very cloudy here today.|w|p
s40|ჩემთვის საინტერესოა ფეხბურთის და ფრენბურთის მატჩების ყურება.|I like watching football and volleyball.|w|t
s42|დღეს ცაზე თეთრი ფერის ფუმფულა და ღუნღულა ღრუბლებია.|There are white fluffy clouds in the sky today.|w|t
s44|მეგობარს ვურჩევდი წაიკითხოს დათა თუთაშხია.|I'd tell a friend to read Data Tutashkhia.|w|t
s53|ბოლოს მე ვნახე კატა. ეს იყო ნაცრისფერი კატა გრძელი, ფუმფულა კუდით.|Last I saw a cat, a grey one with a long fluffy tail.|w|t
s64|დღეს ცუდი ამინდია, ღრუბელია შავი, რაღაცნაირი, ნაცრისფერი და ალბათ მალე გაწვიმდება.|Bad weather today, dark clouds, it will probably rain soon.|w|tp
s16|ყველაზე ხშირად, ალბათ, ფეხბურთს და ბადმინტონს თამაშობენ|Mostly they play football and badminton, I think.|w|t'''.split('\n')
KID = '7513122 0324140 0259317 0085909 0329446 0123499 s21 s42 s53'.split()  # what a child may say too, a little higher
FS = '363543 w bns,509883 w bns,253773 w ns,85552 m bns,27897 m ns,563034 m l,565973 w l,397673 w l,650407 w l'.split(',')
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).astype(float)
def clean(x):
    x = sosfiltfilt(butter(2, 95, 'high', fs=SR, output='sos'), x); f, t, X = stft(x, SR, nperseg=768); P = abs(X) ** 2; e = P.sum(0); q = P[:, e <= np.percentile(e[e > 1e-12], 12)] if (e > 1e-12).any() else P  # the pauses of the clip itself tell what its room sounds like
    g = np.clip(1 - 1.7 * np.sqrt(q.mean(1, keepdims=True) / (P + 1e-14)), .1, 1); g = (g + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 3; return istft(X * g, SR, nperseg=768)[1][:len(x)]
def env(x, w=.01): n = int(w * SR); return np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, max(1, len(x) - n), n)])
abc = lambda s: re.sub('[^ა-ჰ]', '', s)
def cut(x, said, whole):
    """seconds from … to of `said` inside the reading of `whole`"""
    y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); P = asr.logp(y / abs(y).max() * .7); ids = P.argmax(-1); fr = len(y) / 16000 / len(ids); T = []; last = -1
    for i, k in enumerate(ids):
        if k != last: c = abc(asr.tk.convert_ids_to_tokens(int(k)) or ''); T += [(c, i * fr)] if c else []
        last = k
    ref, w = abc(whole), abc(said); a = ref.find(w); assert a >= 0, (said, whole); b = a + len(w); at = [None] * len(ref)
    for i, j, n in difflib.SequenceMatcher(None, ref, ''.join(c for c, _ in T), False).get_matching_blocks():
        for k in range(n): at[i + k] = T[j + k][1]
    kn = [i for i, v in enumerate(at) if v is not None]; at = np.interp(np.arange(len(ref)), kn, [at[i] for i in kn]); e = env(x)
    def quiet(t0, t1): i0, i1 = int(max(0, t0) * 100), max(int(t1 * 100), int(max(0, t0) * 100) + 1); return (i0 + np.argmin(np.convolve(e, [1, 1, 1], 'same')[i0:i1])) / 100
    return (quiet(at[a - 1] + .03, at[a] + .02) if a else 0), (quiet(at[b - 1] + .05, at[b] + .02) if b < len(ref) else len(x) / SR)
def trim(x, tail=.09, word=False):
    """islands of sound: a click or breath far off is not speech; a pause of thought over .3 s becomes .26 s; of a single word only the main island and what touches it stays"""
    e = env(x); I = []
    for i in np.where(e > .05 * np.percentile(e, 97))[0]:
        if I and i - I[-1][1] <= 4: I[-1][1] = i
        else: I.append([i, i])
    P = lambda q: (e[q[0]:q[1] + 1] ** 2).sum(); top = max(map(P, I)); I = [q for q in I if P(q) > .02 * top and q[1] - q[0] > 2]
    if word:
        j = max(range(len(I)), key=lambda j: P(I[j])); a = b = j
        while a and I[a][0] - I[a - 1][1] < 16: a -= 1
        while b < len(I) - 1 and I[b + 1][0] - I[b][1] < 16: b += 1
        I = I[a:b + 1]
    out = []; s = lambda t: max(0, int(t * SR))
    for n, (a, b) in enumerate(I):
        h = .13 if n and a - I[n - 1][1] > 30 else (a - I[n - 1][1]) * .005 if n else .03; t = tail if n == len(I) - 1 else .13 if I[n + 1][0] - b > 30 else (I[n + 1][0] - b) * .005
        q = x[s(a * .01 - h):s(b * .01 + t)].copy(); k = min(len(q) // 4, int(.01 * SR)); 
        if n and h == .13: q[:k] *= np.linspace(0, 1, k)
        if t == .13: q[-k:] *= np.linspace(1, 0, k)
        out.append(q)
    return np.concatenate(out)
def lufs(x):
    p = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-filter_complex', 'ebur128', '-f', 'null', '-'], input=np.tile(x, max(1, int(3 * SR / len(x)) + 1)).astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(p.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
def level(x, t=-18, top=.82):
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    for _ in range(3): x = x * 10 ** ((t - lufs(x)) / 20); g = np.minimum(1, top / (abs(x) + 1e-9)); w = int(.005 * SR); x = x * uniform_filter1d(minimum_filter1d(g, 2 * w + 1), w)
    a, b = int(.008 * SR), int(.05 * SR); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)); return x
files, man, bad = {}, [], 0
for r in L:
    i, ka, en, v, use = r.split('|'); sp = i[0] == 's'; f = f'{RAW}/spraw/{i}.flac' if sp else f'{RAW}/cvraw/common_voice_ka_4{i}.mp3'
    if not sp and not os.path.exists(f): f = next(f'{RAW}/cvraw/{n}' for n in os.listdir(RAW + '/cvraw') if n.endswith(i + '.mp3'))
    x = clean(load(f)); whole = ka if sp else KA[os.path.basename(f)]['s']; part = abc(ka) != abc(whole); a, b = cut(x, ka, whole) if part else (0, len(x) / SR); x = level(trim(x[int(a * SR):int(b * SR)], word=part and ' ' not in ka))
    y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); heard = asr.text(asr.logp(np.pad(y, 4000))); m = difflib.SequenceMatcher(None, abc(ka), abc(heard), False).ratio()
    files.setdefault('v-react' if set(use) & set('bnsrgGl') else 'v-men' if v in 'mM' else 'v-women', []).append((x, dict(ka=ka, en=en, v=v, u=use + ('k' if i in KID and use != 'tp' or i == '0123499' else ''))))
    e = env(x); print(f"{i} {v} {use:5s} {len(x) / SR:4.1f}s {lufs(x):6.1f} LUFS peak {abs(x).max():.2f} match {m:.2f}{' EXCERPT' if part else ''}  {ka}  =>  {heard}", flush=True); bad += m < .6
for r in FS:
    i, v, use = r.split(); x = trim(sosfiltfilt(butter(2, 120, 'high', fs=SR, output='sos'), load(f'{RAW}/fs/{i}.mp3')), .15)[:int(2.2 * SR)]; x = level(x, -21); files['v-react'].append((x, dict(v=v, u=use + 'o'))); print(i, v, use, f'{len(x) / SR:.1f}s', lufs(x))
for n, P in files.items():
    gap = np.zeros(int(.16 * SR)); t = .1; Y = [np.zeros(int(.1 * SR))]
    for x, d in P: d.update(f=n, a=round(t, 3), d=round(len(x) / SR, 3)); man.append(d); Y += [x, gap]; t += len(x) / SR + .16
    y = np.concatenate(Y); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', str(SR), f'{OUT}/{n}.mp3'], input=y.astype(np.float32).tobytes(), check=True); print(n, len(P), 'lines', f'{len(y) / SR:.0f} s', os.path.getsize(f'{OUT}/{n}.mp3') // 1024, 'KB')
json.dump(man, open(OUT + '/voices.json', 'w'), ensure_ascii=False, separators=(',', ':'))
IX = json.load(open(RAW + '/fs/index.json')); ch = 'Single readings chosen, some cut to one phrase, cleaned, levelled.'
json.dump([dict(name='Common Voice, Georgian (scripted speech)', by='Mozilla Common Voice contributors', url='https://commonvoice.mozilla.org/ka/datasets', license='CC0 1.0', changed=ch, changed_ka='არჩეული ჩანაწერები: ზოგი ერთ ფრაზამდეა მოჭრილი, გასუფთავებული და გათანაბრებული.'),
  dict(name='Common Voice, Georgian (spontaneous speech)', by='Mozilla Common Voice contributors', url='https://commonvoice.mozilla.org/ka/datasets', license='CC0 1.0', changed='Short answers chosen, cleaned, levelled.', changed_ka='მოკლე პასუხები, გასუფთავებული და გათანაბრებული.'),
  dict(name='georgian-asr-corpus-v0', by='Peacockery', url='https://huggingface.co/datasets/Peacockery/georgian-asr-corpus-v0', license='CC BY 4.0', changed='The copy the spontaneous recordings were taken from.', changed_ka='აქედან ავიღეთ თავისუფალი საუბრის ჩანაწერები.'),
  *[dict(name=IX[k]['name'], by=IX[k]['by'], url=IX[k]['url'], license=IX[k]['license'], changed='Cut and levelled.', changed_ka='მოჭრილი და გათანაბრებული.') for k in (r.split()[0] for r in FS)]], open(ROOT + '/credits/voices.json', 'w'), ensure_ascii=False, indent=1)
print(len(man), 'lines;', bad, 'to look at')
