// Whose turn is it to build? While somebody rides, only one builder works in a frame (a tile, a landmark, a rock…), so that their slices never add up to a jerk. Who has waited longest goes first.
const STILL = /[?&]still/.test(globalThis.location?.search || ''), stamp = new Map(); let on = false, used = false, n = 0, now = new Set(), before = new Set();
// Called by main.js at the start of every frame; tiles: the streets themselves are being built, and they come first in two frames of three. Returns whether they may work.
export const newFrame = (riding, tiles) => { on = riding && !STILL; const t = before; before = now; now = t; now.clear(); n++; used = false; if (!on || !tiles) return true; return used = n % 3 !== 0 || !before.size; };
export const turn = who => { if (!on) return true; now.add(who); if (used) return false; const s = stamp.get(who) || 0; for (const o of before) if (o !== who && (stamp.get(o) || 0) < s) return false; stamp.set(who, n); return used = true; };
// Nobody is riding: a landing or a picture, make it whole at once
export const whole = () => !on;
