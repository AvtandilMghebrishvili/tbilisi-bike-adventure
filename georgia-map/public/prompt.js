// Writes the full build prompt for one chosen area: the workflow that built Tbilisi, filled with this area's facts.
import { bbox, centre, simplify, ringArea, estimate } from './geo.js';
const n0 = v => Math.round(v).toLocaleString('en-US').replace(/,/g, ' '), f4 = v => v.toFixed(4);

export function makePrompt({ lang, label, shape, km2, buildings, towns, relief, geojson, site, id }) {
  const [w, s, e, n] = bbox(shape), c = centre(shape), big = [...shape].sort((a, b) => ringArea(b.out) - ringArea(a.out)).slice(0, 3);
  const rings = big.map((p, i) => simplify(p.out, i ? 30 : 90).map(([x, y]) => `[${f4(x)},${f4(y)}]`).join(',')), est = estimate(km2, buildings);
  const cos = Math.cos(c[1] * Math.PI / 180), size = [(e - w) * 111.32 * cos, (n - s) * 111.06];
  const tiles = n0(km2 / .04), start = towns[0] ? `${towns[0].n}: ${f4(towns[0].lon)}, ${f4(towns[0].lat)}` : `${f4(c[0])}, ${f4(c[1])}`;
  const mode = buildings > 60000 ? 'city' : buildings > 6000 ? 'mixed' : 'village';
  const list = towns.slice(0, 14).map(t => `  - ${lang === 'ka' ? t.n : t.e} (${f4(t.lon)}, ${f4(t.lat)})${t.b ? ', ~' + n0(t.b) + (lang === 'ka' ? ' შენობა' : ' buildings') : ''}`).join('\n');
  const slug = (towns[0]?.e ?? 'area').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const manifest = `{
  "format": "georgia-3d/1",
  "id": "${id ?? slug}",
  "name": { "ka": ${JSON.stringify(label)}, "en": ${JSON.stringify(towns[0]?.e ?? '')} },
  "origin": [${f4(c[0])}, ${f4(c[1])}],
  "bbox": [${[w, s, e, n].map(f4).join(', ')}],
  "outline": "outline.geojson",
  "units": "metres, x east, y up, z south",
  "start": { "lon": ${f4(towns[0]?.lon ?? c[0])}, "lat": ${f4(towns[0]?.lat ?? c[1])}, "heading": 0 },
  "entry": "index.html?at={lon},{lat},{heading}",
  "exits": [],
  "credits": "credits.json",
  "version": "1"
}`;

  if (lang === 'ka') return `# დავალება: ააწყვე 1:1 მასშტაბის 3D „${label}“ ბრაუზერისთვის

შენ ხარ მთავარი დეველოპერი და 3D არტისტი. ააწყვე ბრაუზერის თამაში, სადაც ადამიანი ველოსიპედით პირველი პირიდან დადის ნამდვილ „${label}“-ში და თავზეც შეუძლია გადაფრენა. ქუჩები, შენობები, მდინარეები, აღმართები და ხეები უნდა იდგეს იქ, სადაც სინამდვილეში დგას. ეს არის საქართველოს 3D გაციფრულების ერთი ნაწილი (${site}). ნიმუში, რომლის ხარისხსაც უნდა მიუახლოვდე, არის თბილისი: https://claude.ai/artifact/8KgQLTJaRuAGRCcRNjLjpv

იმუშავე ჩემგან დამოუკიდებლად. ჯერ აჩვენე უხეში, მაგრამ მთლიანი ვერსია, მერე ტალღებად გააუმჯობესე. კითხვა დამისვი მხოლოდ მაშინ, თუ ნაბიჯი შეუქცევადია ან ფული ღირს.

## 1. ტერიტორია
- სახელი: ${label}
- ფართობი: ${km2.toFixed(km2 < 10 ? 2 : 1)} კმ², დაახლოებით ${size[0].toFixed(1)} × ${size[1].toFixed(1)} კმ, ${tiles} ფილა 200 × 200 მ
- შენობა Overture Maps-ის მიხედვით: დაახლოებით ${n0(buildings)}
- სიმაღლე ზღვის დონიდან: დაახლოებით ${relief[0]}–${relief[1]} მ
- ათვლის წერტილი (lon, lat): ${f4(c[0])}, ${f4(c[1])}
- ჩარჩო bbox (დასავლეთი, სამხრეთი, აღმოსავლეთი, ჩრდილოეთი): ${[w, s, e, n].map(f4).join(', ')}
- პირველი სასტარტო ადგილი: ${start}
- ზუსტი კონტური GeoJSON-ად: ${geojson ?? 'დაჯავშნის შემდეგ მიიღებ ლინკს; მანამდე გამოიყენე ქვემოთ მოცემული'}
- გამარტივებული კონტური [lon,lat]:
${rings.map(r => '  [' + r + ']').join('\n')}
${list ? `- მთავარი დასახლებები:\n${list}\n` : ''}
${mode === 'city' ? 'აქ ბევრი შენობაა, ამიტომ მთელი ფართობი ერთბაშად არ ააწყო: ჯერ ცენტრი და 5–8 მთავარი ქუჩა დაიყვანე კარგ ხარისხამდე, დანარჩენი კი იმავე გენერატორით შეავსე.' : mode === 'mixed' ? 'აქ ქალაქი ან დაბა და სოფლები ერთად არის. ჯერ მთავარი დასახლება ააწყვე კარგ ხარისხამდე, მერე გზები სოფლებამდე, მერე სოფლები და მათ შორის ბუნება.' : 'აქ შენობა ცოტაა, ამიტომ შთაბეჭდილებას ქმნის რელიეფი, ტყე, მდინარე, ღობე, ეზო, გზის ზედაპირი და შორი ხედი. ამ ყველაფერს იმდენივე დრო დაუთმე, რამდენსაც სახლებს.'}

## 2. საიდან აიღო მონაცემები
ყველა წყარო უფასოა და გასაღები არ სჭირდება, თუ სხვა რამ არ წერია.
1. **Overture Maps** (ODbL / CDLA): შენობები, ქუჩები, მიწა, წყალი, ადგილები. \`pip install overturemaps\` და თითო ტიპზე:
   \`overturemaps download --bbox=${[w, s, e, n].map(f4).join(',')} -f geoparquet --type=building -o data/building.parquet\`
   ტიპები: building, building_part, segment, connector, land, land_use, land_cover, water, infrastructure, place. აიღე ბოლო გამოშვება და მისი ნომერი ჩაწერე credits-ში.
2. **OpenStreetMap** (ODbL): სადავო ადგილების შესამოწმებლად, მცირე ნაწილებად: ხიდები (layer, bridge), გვირაბები, სართულები (building:levels), ღობეები, შუქნიშნები.
3. **რელიეფი**: Terrain Tiles, \`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png\`, z = 13 ან 14; სიმაღლე = R·256 + G + B/256 − 32768.
4. **Sentinel-2** (Copernicus, თავისუფალი): მიწის ფერი, ტყე, მინდორი.
5. **ტექსტურები**: Poly Haven და ambientCG (CC0). **მოდელები**: Poly Haven, Sketchfab-ის მხოლოდ CC BY და CC0 (გადმოსაწერად საკუთარი ანგარიშია საჭირო). **ადამიანები**: MakeHuman (CC0). **ხმა**: Freesound-ის CC0 და CC BY.
6. **ნამდვილი ფოტოები შესადარებლად**: Mapillary და Wikimedia Commons. Mapillary-ს ფოტოს მხოლოდ უყურე; მისი პიქსელები თამაშში არ გამოიყენო.

არ გამოიყენო: Google Maps, Street View და Google Earth (პირობები კრძალავს), NC, ND ან გაურკვეველი ლიცენზიის მასალა, სხვისი თამაშის კოდი ან მოდელი. ყველა გამოყენებული ფაილი ჩაწერე \`credits.json\`-ში: სახელი, ავტორი, ლინკი, ლიცენზია, რა შეცვალე.

## 3. ტექნიკა
- ჩვეულებრივი ES მოდულები, three.js r188, WebGL2, ბანდლერის გარეშე. ყველა ფაილი თამაშის საქაღალდეშია; მუშაობისას სხვა საიტს არაფერი სთხოვოს.
- კოორდინატები: მეტრი, x აღმოსავლეთი, y ზევით, z სამხრეთი, სათავე ათვლის წერტილში. ერთი ფუნქცია \`ll(lon, lat)\` ყველგან.
- სამყარო დაყავი 200 მ ფილებად. ფილა მგზავრობისას ნაწილ-ნაწილ აიწყოს (ერთ კადრში 6 მს-ზე ნაკლები), შორეული ფილა მარტივი ვერსიით.
- ზღვარი ჩვეულებრივ ლეპტოპზე 60 კადრით: მგზავრობისას მაქსიმუმ 450 draw call და 2.2 მილიონი სამკუთხედი, პირველი ჩატვირთვა 45 მბ-ზე ნაკლები. ერთნაირი საგნები ინსტანსებად.
- Windows-ზე Direct3D 11 მოკლე შეიდერს ითხოვს: გრძელი ციკლები და ბევრი ტექსტურის წაკითხვა ციკლში არ გამოიყენო.
- ფაილები: GLB (webp ტექსტურებით, კვანტიზებული), jpg/png/webp, mp3.
- ჯაჭვი: წყარო, დამუშავება Python-ით ან Blender-ით, site/, dist/, ბრაუზერი. საქაღალდეები:
\`\`\`
data/            ნედლი ჩამოტვირთული რუკა, არ ქვეყნდება
tools/           სკრიპტები: ჩამოტვირთვა, დამუშავება, ტესტი, dist.mjs
site/            თამაში: data/ models/ tex/ snd/ lib/
site/js/         კოდი, თითო თემას თითო ფაილი (buildings, ground, sky, cars, people, sound, ui)
site/js/landmarks/  მთავარი ადგილები, თითო ცალკე ფაილი
dist/            შეკუმშული ასლი, მხოლოდ ეს ქვეყნდება
\`\`\`

## 4. სამუშაოს რიგი
**ეტაპი ა. საფუძველი**
1. ჩამოტვირთე მონაცემები, მოჭერი კონტურზე, დათვალე და შეადარე ზემოთ მოცემულ რიცხვებს.
2. ააწყვე რელიეფი. გზა, ტროტუარი, სახლი და ხე ერთსა და იმავე სიმაღლეს კითხულობდეს.
3. გზები: ნამდვილი სიგანე, ტროტუარი, ბორდიური, მონიშვნა, გზაჯვარედინი, ხიდი და გვირაბი სწორ სიმაღლეზე. ღერძი გაასწორე, რომ მრუდი გლუვი იყოს და კუთხეებად არ ტყდებოდეს.
4. შენობები ნამდვილი კონტურით და სიმაღლით. თუ სიმაღლე არ წერია, შეაფასე სართულებით და ტიპით.
5. წყალი, ტყე, პარკი, მინდორი.
6. ველოსიპედი: მართვა, დახრა აღმართზე, შეჯახება, კამერა, მობილურის მართვა, გადაფრენის რეჟიმი, მინირუკა, ძებნა.
აქ გამოაქვეყნე პირველი ვერსია და მაჩვენე.

**ეტაპი ბ. სახე**
7. ფასადების გენერატორი ადგილობრივი ტიპებით: კერძო სახლი, ძველი აივნიანი სახლი, საბჭოთა კორპუსი, ახალი კორპუსი, სკოლა, საწყობი. ფანჯარას სიღრმე ჰქონდეს, კედელს კვალი, სახურავს სწორი მასალა.
8. განათება: მზე, ცა, ჩრდილი, ნისლი, დღე და ღამე, ფანჯრების შუქი.
9. ღობე, ჭიშკარი, კიბე, ბოძი, სკამი, ნაგვის ურნა, მანქანა, გამვლელი, ძაღლი, ხე ადგილობრივი ჯიშებით.
10. ხმა: ქარი, საბურავი, ქალაქი, მდინარე, ჩიტები.

**ეტაპი გ. ნამდვილი ადგილები**
11. ჩამოწერე 10–25 ადგილი, რომლითაც „${label}“ იცნობა (ტაძარი, მოედანი, ხიდი, სადგური, ბაზარი, პარკი, ციხე). თითო ცალკე დავალებაა: ფოტოები, ნამდვილი კონტური, ხელით აწყობილი მოდელი ახლო (120 ათას სამკუთხედამდე) და შორი (5 ათასამდე) ვერსიით.
12. ქუჩა-ქუჩა შეადარე ფოტოს იმავე წერტილიდან და იმავე მიმართულებით. გაასწორე ის, რაც ყველაზე მეტად განსხვავდება: არასწორი შენობა, გამოგონილი მაღაზია, სიმაღლე, დაქანება.

**ეტაპი დ. შემოწმება**
13. ეძებე: ჰაერში გამოკიდული ან ჩაფლული საგანი, სახლი გზაზე, ხე კარში, ნახვრეტი, ციმციმი, არასწორი მასშტაბი.
14. დათვალე draw call და სამკუთხედი რამდენიმე მარშრუტზე, შეამოწმე კომპიუტერზე და ტელეფონზე, დღისით და ღამით.

## 5. როგორ იმუშაო
- თუ ქვეაგენტების გაშვება შეგიძლია, თითოს მიეცი ერთი ვიწრო თემა და მხოლოდ თავისი ფაილები, საერთო წესები კი ერთ ფაილში (\`CONTRACT.md\`) შეინახე. ერთდროულად 3–5 საკმარისია.
- ყოველი ცვლილების შემდეგ გადაიღე სურათი, თვითონ შეხედე და ფოტოს შეადარე. „მზადაა“ მხოლოდ სურათის ნახვის მერე თქვი.
- მომიყევი გულახდილად, რა არის ნამდვილი, რა არის მიახლოებული და რა არის გამოგონილი.
- გასაღები და პაროლი კოდში, ფაილში ან ჩატში არ ჩაწერო.
- სახარჯო ორიენტირი: დაახლოებით ${n0(est.usd)} დოლარის API ღირებულების სამუშაო Opus 5.6-ზე. თუ ლიმიტი იწურება, შეინახე მდგომარეობა \`STATE.md\`-ში და იქიდან გააგრძელე.

## 6. საერთო ფორმატი, რომ ნაწილები ერთმანეთს მიებას
თამაშის ფესვში დადე \`region.json\`:
\`\`\`json
${manifest}
\`\`\`
- თამაში უნდა გახსნას \`?at=lon,lat,heading\`, რომ მეზობელი ნაწილიდან გადმოსული მგზავრი სწორ ადგილას გაჩნდეს.
- \`exits\`-ში ჩაწერე გზები, რომლებიც კონტურს კვეთს: \`{"lon":…,"lat":…,"heading":…,"road":"…"}\`. კონტურთან გზა ნამდვილ სიმაღლეზე დატოვე.
- კონტურს მიღმა 500 მ მარტივი რელიეფი დაუმატე, რომ კიდე არ ჩანდეს.

## 7. ჩაბარება
1. გამოაქვეყნე საჯარო https მისამართზე (მაგალითად საჯარო არტიფაქტი, Cloudflare Pages, Netlify ან GitHub Pages).
2. შეამოწმე, რომ შეუსვლელი ადამიანიც ხსნის და „მადლობა და წყაროების“ გვერდი ყველა ავტორს ასახელებს.
3. მომეცი ლინკი. მე მას გავგზავნი აქედან: ${site}

დაიწყე ახლავე ეტაპი ა-დან. ჯერ მოკლედ დამიწერე გეგმა ამ ტერიტორიისთვის და რომელ 10 ადგილს აირჩევდი, მერე პასუხს ნუ დაელოდები და გააგრძელე.
`;
  return `# Task: build a 1:1 3D “${label}” for the browser

You are the lead developer and 3D artist. Build a browser game in which a person rides a bicycle in first person through the real place and can also fly over it. Streets, buildings, rivers, slopes and trees must stand where they stand in reality. This is one part of the 3D digitisation of Georgia (${site}). The quality to come close to is Tbilisi: https://claude.ai/artifact/8KgQLTJaRuAGRCcRNjLjpv

Work on your own. Show a rough but complete version first, then improve it in waves. Ask me only when a step cannot be undone or costs money.

## 1. The area
- Name: ${label}
- Size: ${km2.toFixed(km2 < 10 ? 2 : 1)} km², about ${size[0].toFixed(1)} × ${size[1].toFixed(1)} km, ${tiles} tiles of 200 × 200 m
- Buildings in Overture Maps: about ${n0(buildings)}
- Elevation: about ${relief[0]}–${relief[1]} m
- Origin (lon, lat): ${f4(c[0])}, ${f4(c[1])}
- bbox (west, south, east, north): ${[w, s, e, n].map(f4).join(', ')}
- First start point: ${start}
- Exact outline as GeoJSON: ${geojson ?? 'you get a link after reserving; until then use the outline below'}
- Simplified outline [lon,lat]:
${rings.map(r => '  [' + r + ']').join('\n')}
${list ? `- Main settlements:\n${list}\n` : ''}
${mode === 'city' ? 'There are many buildings here, so do not build the whole area at once: bring the centre and 5–8 main streets to good quality first, and fill the rest with the same generator.' : mode === 'mixed' ? 'A town and villages share this area. Bring the main settlement to good quality first, then the roads to the villages, then the villages and the nature between them.' : 'There are few buildings here, so relief, forest, river, fences, yards, road surface and the far view make the impression. Give them as much time as the houses.'}

## 2. Where the data comes from
All sources are free and need no key unless noted.
1. **Overture Maps** (ODbL / CDLA): buildings, streets, land, water, places. \`pip install overturemaps\`, then per type:
   \`overturemaps download --bbox=${[w, s, e, n].map(f4).join(',')} -f geoparquet --type=building -o data/building.parquet\`
   Types: building, building_part, segment, connector, land, land_use, land_cover, water, infrastructure, place. Use the latest release and write its number in the credits.
2. **OpenStreetMap** (ODbL): for doubtful places, in small pieces: bridges (layer, bridge), tunnels, building:levels, fences, traffic lights.
3. **Relief**: Terrain Tiles, \`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png\`, z = 13 or 14; height = R·256 + G + B/256 − 32768.
4. **Sentinel-2** (Copernicus, free): ground colour, forest, fields.
5. **Textures**: Poly Haven and ambientCG (CC0). **Models**: Poly Haven, and only CC BY or CC0 from Sketchfab (downloading needs your own account). **People**: MakeHuman (CC0). **Sound**: Freesound CC0 and CC BY.
6. **Real photos to compare with**: Mapillary and Wikimedia Commons. Only look at Mapillary photos; never use their pixels in the game.

Do not use: Google Maps, Street View or Google Earth (their terms forbid it), anything NC, ND or of unclear licence, code or models of somebody else's game. List every file you use in \`credits.json\`: name, author, link, licence, what you changed.

## 3. Technology
- Plain ES modules, three.js r188, WebGL2, no bundler. All files live in the game's folder; it asks no other site for anything at run time.
- Coordinates: metres, x east, y up, z south, zero at the origin. One function \`ll(lon, lat)\` everywhere.
- Split the world into 200 m tiles. Tiles are built in slices while riding (under 6 ms a frame); far tiles use a simple version.
- Limits for 60 fps on a normal laptop: at most 450 draw calls and 2.2 million triangles while riding, first load under 45 MB. Instance repeated things.
- Direct3D 11 on Windows needs short shaders: no long loops and no many texture reads in loops.
- Files: GLB (webp textures, quantised), jpg/png/webp, mp3.
- The chain: source, processing with Python or Blender, site/, dist/, browser. Folders:
\`\`\`
data/            raw downloaded map, not published
tools/           scripts: download, process, test, dist.mjs
site/            the game: data/ models/ tex/ snd/ lib/
site/js/         code, one file per topic (buildings, ground, sky, cars, people, sound, ui)
site/js/landmarks/  main landmarks, one file each
dist/            compressed copy, the only thing published
\`\`\`

## 4. Order of work
**Stage A. Foundation**
1. Download the data, clip it to the outline, count it and compare with the numbers above.
2. Build the relief. Road, pavement, house and tree must read the same height.
3. Roads: real width, pavement, kerb, markings, junctions, bridges and tunnels at the right level. Smooth the axis so that curves do not break into corners.
4. Buildings on their real outline and height. Where no height is given, estimate it from floors and type.
5. Water, forest, parks, fields.
6. The bicycle: steering, slope, collision, camera, phone controls, fly mode, minimap, search.
Publish the first version here and show me.

**Stage B. Looks**
7. A facade generator with local types: private house, old house with balconies, Soviet block, new block, school, warehouse. Windows have depth, walls have wear, roofs the right material.
8. Light: sun, sky, shadow, haze, day and night, lit windows.
9. Fences, gates, steps, lamp posts, benches, bins, cars, passers-by, dogs, trees of local species.
10. Sound: wind, tyres, town, river, birds.

**Stage C. The real places**
11. List 10–25 places by which “${label}” is recognised (church, square, bridge, station, market, park, fortress). Each is its own task: photos, true outline, a hand-made model with a near version (up to 120k triangles) and a far one (up to 5k).
12. Compare street by street with a photo from the same point and heading. Fix what differs most: a wrong building, an invented shop, height, slope.

**Stage D. Checks**
13. Hunt for floating or buried things, houses on roads, trees in doors, holes, flicker, wrong scale.
14. Count draw calls and triangles on several routes, test on a computer and a phone, by day and by night.

## 5. How to work
- If you can run subagents, give each one narrow topic and only its own files, and keep the common rules in one file (\`CONTRACT.md\`). Three to five at a time are enough.
- After every change take a picture, look at it yourself and compare it with a photo. Say “done” only after looking.
- Tell me honestly what is real, what is approximate and what is invented.
- Never write a key or password into code, a file or the chat.
- Budget guide: about $${n0(est.usd)} of API value on Opus 5.6. If the limit runs out, save the state in \`STATE.md\` and continue from there.

## 6. Common format, so that the parts can be joined
Put \`region.json\` in the root of the game:
\`\`\`json
${manifest}
\`\`\`
- The game must open \`?at=lon,lat,heading\`, so that a rider coming from a neighbouring part appears in the right place.
- Write into \`exits\` the roads that cross the outline: \`{"lon":…,"lat":…,"heading":…,"road":"…"}\`. Leave the road at its real height at the outline.
- Add 500 m of simple relief beyond the outline so that no edge shows.

## 7. Delivery
1. Publish at a public https address (for example a public artifact, Cloudflare Pages, Netlify or GitHub Pages).
2. Check that a signed-out visitor can open it and that the credits page names every author.
3. Give me the link. I send it from here: ${site}

Start with stage A now. First write a short plan for this area and the 10 places you would choose, then go on without waiting for an answer.
`;
}
