import json, urllib.request as u, os, io
from PIL import Image
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/tex/")
def get(url): return u.urlopen(u.Request(url, headers={"User-Agent": "city-map-builder/1.0"}), timeout=120).read()
T = dict(asphalt="asphalt_02", paving="concrete_pavement_02", cobble="cobblestone_floor_08", grass="sparse_grass", plaster="grey_plaster_03", brick="brick_wall_006", concrete="concrete_wall_008", stone="sandstone_brick_wall_01", tiles="clay_roof_tiles_02", tin="corrugated_iron", bark="bark_platanus", soil="gravel_ground_01")
for k, a in T.items():
    f = json.loads(get("https://api.polyhaven.com/files/" + a)); print(k, a, list(f)[:12])
    for m, key in (("d", "Diffuse"), ("n", "nor_gl")):
        if key not in f: print("  no", key); continue
        im = Image.open(io.BytesIO(get(f[key]["1k"]["jpg"]["url"]))).convert("RGB").resize((1024 if k == "asphalt" else 512,) * 2, Image.LANCZOS); im.save(O + f"{k}-{m}.jpg", quality=86)
f = json.loads(get("https://api.polyhaven.com/files/kloofendal_48d_partly_cloudy_puresky"))
print(list(f)); open(O + "../../data/sky.hdr", "wb").write(get(f["hdri"]["1k"]["hdr"]["url"])); open(O + "../../data/sky.jpg", "wb").write(get(f["tonemapped"]["url"]))
