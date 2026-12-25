# green
API: `Green(scene,tex)`, `.ready` (promise), `.lod(p,q)`, `.tile(id,group)`, `.put(group, kind, [[x,y,z,yaw,size,(tiltX,tiltZ,stretchY)]])`.
Kinds: bush hedge boxball mumpot geranium grasspot tuft reeds ivy (1x1 m on a wall facing +z) arbour (3x3 m) leaf. Reach it from anywhere as `scene.userData.green`.
Trees no longer depend on tiles. The hand-over between distances hangs on `scene.onBeforeRender` (chained): whoever sets it must call the old one.
Rebuild: green_atlas.py, green_trees.py, green_bake.mjs, green_far.py, in this order.
## Asks
- main.js: `await green.ready` before the cover goes, so the first picture has trees.
- build_world.py: some trees stand on pavements' middle or inside plazas; a little more room from walls would help (plane crowns are 4 to 5 m wide each way).
