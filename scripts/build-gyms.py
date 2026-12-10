# Construit gyms-fr.json : toutes les salles de sport de France (OpenStreetMap)
# Entrée : gyms.geojsonseq (sortie d'osmium export), voir .github/workflows/gyms.yml
import json, sys

def center(g):
    t, c = g['type'], g['coordinates']
    if t == 'Point': return c
    pts = []
    def walk(x):
        if isinstance(x[0], (int, float)): pts.append(x)
        else:
            for y in x: walk(y)
    walk(c)
    return [sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)]

out, seen = [], set()
for line in open(sys.argv[1], encoding='utf-8'):
    line = line.strip().lstrip('\x1e')
    if not line: continue
    f = json.loads(line)
    p = f.get('properties') or {}
    leisure, sport, amenity = p.get('leisure', ''), p.get('sport', ''), p.get('amenity', '')
    ok = leisure == 'fitness_centre' or amenity == 'gym' or (leisure == 'sports_centre' and any(s in sport for s in ('fitness', 'bodybuilding', 'crossfit')))
    if not ok or p.get('access') == 'private': continue
    name = p.get('name') or p.get('brand') or ''
    if not name: continue
    lng, lat = center(f['geometry'])
    key = (name.lower(), round(lat, 3), round(lng, 3))
    if key in seen: continue
    seen.add(key)
    street = p.get('addr:street', '')
    addr = ' '.join(x for x in (p.get('addr:housenumber', ''), street) if x) if street else ''
    city = p.get('addr:city', '')
    out.append([name, p.get('brand', ''), ', '.join(x for x in (addr, city) if x), round(lat, 5), round(lng, 5)])

json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'salles')
