# თბილისის ველოთავგადასავალი · Tbilisi Bike Adventure

ბრაუზერის 3D თამაში: ველოსიპედით და ფრენით მთელ თბილისში. აქვეა „გააციფრულე საქართველოს“ რუკის საიტიც.

- თამაში: https://claude.ai/artifact/8KgQLTJaRuAGRCcRNjLjpv
- რუკა: https://sakartvelo-3d.higgsfield.app

## რა სად არის

| საქაღალდე | შიგთავსი |
| --- | --- |
| `game/site` | თამაშის კოდი, მოდელები, ტექსტურები, ხმები და ქალაქის მონაცემები |
| `game/tools` | აწყობისა და შემოწმების სკრიპტები |
| `game/data` | საწყისი რუკის მონაცემები და რელიეფი |
| `game/real` | რეალური შენობების შესწორებები უბნების მიხედვით |
| `game/notes`, `game/CONTRACT.md` | სამუშაო ჩანაწერები და წესები |
| `game/credits` | გამოყენებული მასალის ავტორები და ლიცენზიები |
| `georgia-map` | რუკის საიტი: გვერდი, სერვერი, ბაზის სტრუქტურა, მონაცემების სკრიპტები |
| `docs/how-it-was-built.ka.md` | რა იქნა გამოყენებული და როგორ აეწყო (2026-12-24-ის მდგომარეობა) |
| `docs/screens` | „მანამდე და მერე“ სურათები |
| `archive/world-data` | ქალაქის მონაცემების ადრეული ვერსია |

პირველი საჯარო ვერსია პირველ commit-შია.

## თამაშის გაშვება

საჭიროა Node.js 22 ან უფრო ახალი და Python 3.

```bash
cd game
npm ci
node tools/dist.mjs
python3 -m http.server 8000 -d dist
```

გახსენი http://localhost:8000.

## რუკის გაშვება

```bash
cd georgia-map
node dev.mjs
```

გახსენი http://localhost:8123. ლოკალურად ბაზა ცარიელია და გათიშვისას იშლება. რეალური დაჯავშნები აქ არ ინახება.

## რა არ არის აქ

- API გასაღებები (Sketchfab, Freesound, Mapillary) და რუკის ადმინის გასაღები. ნურც ჩაამატებ.
- Sketchfab-ის, MakeHuman-ისა და სხვა წყაროების დაუმუშავებელი ჩამონატვირთები. მოდელებისა და ხმების თავიდან ასაწყობი სკრიპტები მათ `/home/user/assets`-ში ეძებს, ამიტომ იქამდე ხელახლა უნდა ჩამოიტვირთოს.

## შეგიძლია გამოიყენო

კოდი MIT ლიცენზიითაა: შეგიძლია გამოიყენო, შეცვალო და გაავრცელო, კომერციულადაც, თუ `LICENSE`-ის ტექსტს შეინარჩუნებ.

რუკის მონაცემებს, მოდელებს, ტექსტურებსა და ხმებს საკუთარი ლიცენზიები აქვს (ODbL, CC BY, CC0 და სხვა) და ნაწილი ავტორის მითითებას ითხოვს. წესები: `THIRD_PARTY.md`, სრული სია: `game/site/credits.json`.

## In English

A 3D browser game: ride a bike or fly through the whole of Tbilisi. The repository also holds the "digitise Georgia" map site.

To run the game you need Node.js 22 or newer and Python 3:

```bash
cd game
npm ci
node tools/dist.mjs
python3 -m http.server 8000 -d dist
```

Then open http://localhost:8000. For the map site, run `node dev.mjs` in `georgia-map` and open http://localhost:8123.

The code is under the MIT licence. Map data, models, textures and sounds keep their own licences; see `THIRD_PARTY.md`.
