"""Turns OpenStreetMap extracts into public/map.json. Run once; the site only needs the result.

    python tools/build_map.py <folder with streets.json, buildings.json, water.json>

Needs Shapely 2. The extracts are Overpass `out geom;` results for 47.592,-122.362,47.626,-122.316:
named highways, ways tagged building, and coastline + pier ways.
One map unit is 100 meters. x points east, z points south.
"""
import json, math, re, sys
from collections import defaultdict
from pathlib import Path
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import linemerge, polygonize, substring, unary_union

SRC = Path(sys.argv[1])
W, E, S, N = -122.3590, -122.3170, 47.5945, 47.6250
LON0, LAT0 = (W + E) / 2, (S + N) / 2
KX, KZ = 1113.2 * math.cos(math.radians(LAT0)), 1111.8

def pt(p): return ((p['lon'] - LON0) * KX, -(p['lat'] - LAT0) * KZ)
def load(name): return json.loads((SRC / f'{name}.json').read_text(encoding='utf8'))['elements']
def polys(g):
    if g.is_empty: return []
    return [p for p in getattr(g, 'geoms', [g]) if isinstance(p, Polygon) and p.area > .0004]
def lines(g):
    if g.is_empty: return []
    return [l for l in getattr(g, 'geoms', [g]) if isinstance(l, LineString)]
def flat(cs): return [round(v * 1000) for c in cs for v in c[:2]]
def rings(p): return [flat(list(r.coords)[:-1]) for r in (p.exterior, *p.interiors)]

hw, hh = (E - W) / 2 * KX, (N - S) / 2 * KZ
tray = box(-hw, -hh, hw, hh).buffer(-1.2).buffer(1.2)
inner = tray.buffer(-.12)

# --- streets -------------------------------------------------------------
DIR = r'(North|South|East|West|Northeast|Northwest|Southeast|Southwest)'
ALIAS = {'Olive Street': 'Olive Way', 'Olive Place': 'Olive Way', 'Elliott Way': 'Elliott Avenue',
         'James Way': 'James Street', 'James Court': 'James Street', '2nd Avenue Extension': '2nd Avenue'}
KEEP = re.compile(r'(Street|Avenue|Way|Place|Boulevard|Court|Alley|Drive|Broadway|Bridge)$')
def base(name):
    n = re.sub(rf' {DIR}$', '', re.sub(rf'^{DIR} ', '', name))
    return ALIAS.get(n, n)

ways, width = defaultdict(list), {}
for e in load('streets'):
    t = e['tags']
    n = base(t.get('name', ''))
    g = [pt(p) for p in e['geometry']]
    if not KEEP.search(n) or t.get('tunnel') == 'yes' or t.get('area') == 'yes' or (g[0] == g[-1] and len(g) > 3): continue
    ways[n].append(LineString(g))
    big = t['highway'] in ('primary', 'secondary', 'tertiary')
    width[n] = max(width.get(n, 0), .115 if big else .095)

raw = {}
for n, ls in ways.items():
    g = unary_union(ls).intersection(inner)
    if g.length < .3: continue
    # grow then shrink, so the two sides of a divided road close up into one strip
    raw[n] = (g, unary_union(ls).buffer(width[n] + .06).buffer(-.06).intersection(inner))

# Shorter streets keep their crossings; numbered avenues give way to everything.
order = sorted(raw, key=lambda n: (bool(re.match(r'\d', n)), raw[n][0].length))
taken, streets = Polygon(), []
for n in order:
    centre, area = raw[n]
    cell = area.difference(taken.buffer(.004)).buffer(-.012).buffer(.012).simplify(.004)
    taken = unary_union([taken, area])
    if not polys(cell): continue
    short = n.upper().replace('STREET', 'ST').replace('AVENUE', 'AVE').replace('BOULEVARD', 'BLVD').replace('PLACE', 'PL').replace('BRIDGE', 'BR')
    size = len(short) * .098 + .06
    spots = []
    for line in lines(linemerge(centre) if centre.geom_type != 'LineString' else centre):
        for i in range(int(max(0, line.length - size) / .12) + 1):
            s = substring(line, i * .12, i * .12 + size)
            a, b = s.coords[0], s.coords[-1]
            chord = LineString([a, b])
            if chord.length < size * .97 or s.hausdorff_distance(chord) > .035: continue
            plate = chord.buffer(.062, cap_style='flat')
            cover = plate.intersection(cell).area / plate.area
            if cover < .93: continue
            m = chord.interpolate(.5, normalized=True)
            d = (b[0] - a[0], b[1] - a[1])
            if d[0] + .6 * d[1] < 0: d = (-d[0], -d[1])
            spots.append((round(cover, 2), m.x, m.y, math.atan2(d[1], d[0])))
    spots.sort(key=lambda s: (-s[0], math.hypot(s[1], s[2])))
    picked = []
    for s in spots:
        if all(math.hypot(s[1] - q[1], s[2] - q[2]) > 3.2 for q in picked): picked.append(s)
    streets.append({'name': n, 'text': short, 'cells': [rings(p) for p in polys(cell)],
                    'lines': [flat(l.simplify(.01).coords) for l in lines(linemerge(centre) if centre.geom_type != 'LineString' else centre)],
                    'labels': [[round(s[1], 3), round(s[2], 3), round(s[3], 4)] for s in picked[:7]]})

# --- water: coastline cuts the tray; keep the piece that holds Elliott Bay ---
els = load('water')
coast = unary_union([LineString([pt(p) for p in e['geometry']]) for e in els if e['tags'].get('natural') == 'coastline'])
bay = Point(pt({'lon': -122.350, 'lat': 47.602}))
water = next(p for p in polygonize(unary_union([coast, inner.boundary])) if p.contains(bay))
water = water.difference(taken.buffer(.03)).simplify(.006)
piers = unary_union([Polygon([pt(p) for p in e['geometry']]).buffer(0) for e in els
                     if e['tags'].get('man_made') == 'pier' and len(e['geometry']) > 4 and e['geometry'][0] == e['geometry'][-1]])
piers = piers.intersection(water.buffer(-.02)).simplify(.006)

# --- buildings -----------------------------------------------------------
def num(s):
    m = re.match(r'[\d.]+', s or '')
    return float(m[0]) if m else None
room, blocks = taken.buffer(.03), []
for e in load('buildings'):
    g = e.get('geometry') or []
    if len(g) < 4 or g[0] != g[-1]: continue
    p = Polygon([pt(q) for q in g]).buffer(0)
    if p.area < .008 or not inner.buffer(-.1).contains(p): continue
    t = e['tags']
    h = num(t.get('height')) or (num(t.get('building:levels')) or 0) * 3.6 or min(16, 6 + p.area * 14)
    for q in polys(p.difference(room).simplify(.012)):
        if q.area > .006: blocks.append([round(h), *rings(q)])

out = {'half': [round(hw, 3), round(hh, 3)], 'streets': streets, 'water': [rings(p) for p in polys(water)],
       'piers': [rings(p) for p in polys(piers)], 'buildings': blocks}
Path(__file__).parent.parent.joinpath('public/map.json').write_text(json.dumps(out, separators=(',', ':')), encoding='utf8')
print(out['half'], len(streets), 'streets', len(blocks), 'buildings', len(out['water']), 'water', len(out['piers']), 'piers')
print('no label:', [s['name'] for s in streets if not s['labels']])
print(', '.join(s['name'] for s in streets))
