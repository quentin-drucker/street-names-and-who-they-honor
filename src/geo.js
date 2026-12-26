// Finding the street under the pointer. Works on plain numbers so it can be tested without a browser.

const gap2 = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return (px - ax - t * dx) ** 2 + (pz - az - t * dz) ** 2;
};

const inside = (ring, x, z) => {
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (ring[i + 1] > z !== ring[j + 1] > z && x < (ring[j] - ring[i]) * (z - ring[i + 1]) / (ring[j + 1] - ring[i + 1]) + ring[i]) odd = !odd;
  }
  return odd;
};

/** Index of the street drawn at (x, z); failing that, the nearest one within `reach` map units; or -1. */
export function streetAt(streets, x, z, reach = .13) {
  const on = streets.findIndex(({ box: b, cells }) => x > b[0] - .2 && z > b[1] - .2 && x < b[2] + .2 && z < b[3] + .2
    && cells.some(rings => inside(rings[0], x, z) && !rings.slice(1).some(hole => inside(hole, x, z))));
  if (on >= 0) return on;
  let best = -1, near = reach * reach;
  streets.forEach((s, i) => {
    const b = s.box;
    if (x < b[0] - reach || z < b[1] - reach || x > b[2] + reach || z > b[3] + reach) return;
    for (const l of s.lines) for (let k = 0; k + 3 < l.length; k += 2) {
      const d = gap2(x, z, l[k], l[k + 1], l[k + 2], l[k + 3]);
      if (d < near) { near = d; best = i; }
    }
  });
  return best;
}

/** Turns the integers of map.json into map units and adds bounds and length. */
export function unpack(map) {
  const u = a => a.map(v => v / 1000);
  const shapes = list => list.map(rings => rings.map(u));
  return {
    half: map.half,
    streets: map.streets.map(s => {
      const lines = s.lines.map(u), box = [1e9, 1e9, -1e9, -1e9];
      let length = 0;
      for (const l of lines) for (let k = 0; k < l.length; k += 2) {
        box[0] = Math.min(box[0], l[k]); box[1] = Math.min(box[1], l[k + 1]);
        box[2] = Math.max(box[2], l[k]); box[3] = Math.max(box[3], l[k + 1]);
        if (k) length += Math.hypot(l[k] - l[k - 2], l[k + 1] - l[k - 1]);
      }
      return { ...s, cells: shapes(s.cells), lines, box, length };
    }),
    water: shapes(map.water), piers: shapes(map.piers),
    buildings: map.buildings.map(([h, ...rings]) => ({ h: h / 100, rings: rings.map(u) })),
  };
}
