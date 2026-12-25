# Old town: who draws what

`site/js/detail/old.js` draws on every near house of **kind 1 and kind 0**: all balconies and galleries, doors, casings and hoods, shutters, window bars, gas pipe and meter, cables along the wall, downpipes, coolers, dishes, washing, creepers, number plates, spiral stairs. Nothing on shop fronts below 3 m except downpipe and cables.
It builds itself in slices of ~2.4 ms a frame (an invisible speck in the tile's group asks once a frame), so `tile()` itself is nearly free. `LOOK.near` = how far the joinery reaches.

## Asks
- **street.js**: its balconies on kinds 0 and 1 are gone already, thank you; please keep it so.
- **roofs.js**: downpipes on kinds 0 and 1 are mine; gutters and eaves yours (top balconies have their own lean-to roof ending below y = H).
