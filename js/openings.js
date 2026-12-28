// Every position on the way into a named opening, from Lichess's opening names (CC0).
// DATA is made by tools/build-openings.mjs: "hash.name.lines" per position, names by index.
import { NAMES, DATA } from "./openings-data.js";

export function hash(s) {   // cyrb53
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const names = NAMES.split("|"), known = new Map(DATA.split(" ").map(r => { const [h, n, lines] = r.split("."); return [h, { name: names[parseInt(n, 36)], lines: parseInt(lines, 36) }]; }));
export const size = known.size;
// The opening a position belongs to: { name, lines: how many named openings pass through it }. `key` is a positionKey.
export const lookup = key => known.get(hash(key));
