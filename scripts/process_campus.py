import json
import math
import os

LAT0 = 42.4480
LON0 = -76.4846
M_PER_DEG_LAT = 111132.92
M_PER_DEG_LON = 111319.49 * math.cos(math.radians(LAT0))

def latlon_to_xz(lat, lon):
    x = (lon - LON0) * M_PER_DEG_LON
    z = -(lat - LAT0) * M_PER_DEG_LAT
    return round(x, 2), round(z, 2)

def main():
    base = "/home/ubuntu/repos/cornell-3d"
    with open(f"{base}/scripts/osm_raw.json") as f:
        osm = json.load(f)
    with open(f"{base}/scripts/elevation_grid.json") as f:
        elev = json.load(f)

    nodes = {}
    for el in osm["elements"]:
        if el["type"] == "node":
            nodes[el["id"]] = (el["lat"], el["lon"], el.get("tags", {}))

    # Build terrain elevation relative to Arts Quad (~243m)
    # Keep gentle scale (0.55x vertical) so Libe Slope is dramatically steep and climbable,
    # and buildings sit nicely without awkward floating corners.
    base_elev = 243.0
    elev_scale = 0.55
    rows, cols = elev["rows"], elev["cols"]
    raw_grid = [
        [elev["elevations"][r * cols + c] for c in range(cols)]
        for r in range(rows)
    ]
    # Light 3x3 smoothing pass to avoid jagged DEM artifacts under roads/buildings
    smooth = [[0.0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            acc, w = 0.0, 0.0
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    rr = max(0, min(rows - 1, r + dr))
                    cc = max(0, min(cols - 1, c + dc))
                    wt = 4.0 if (dr == 0 and dc == 0) else (2.0 if (dr == 0 or dc == 0) else 1.0)
                    acc += raw_grid[rr][cc] * wt
                    w += wt
            smooth[r][c] = round((acc / w - base_elev) * elev_scale, 2)

    x_min, z_max = latlon_to_xz(elev["lat_min"], elev["lon_min"])
    x_max, z_min = latlon_to_xz(elev["lat_max"], elev["lon_max"])

    terrain = {
        "x_min": x_min, "x_max": x_max,
        "z_min": z_min, "z_max": z_max,
        "rows": rows, "cols": cols,
        "heights": [smooth[r][c] for r in range(rows) for c in range(cols)],
    }

    buildings = []
    roads = []
    waters = []
    greens = []
    named_buildings = {}

    def classify_building(name, tags):
        n = (name or "").lower()
        mat = (tags.get("building:material") or "").lower()
        btype = (tags.get("building") or "").lower()
        if any(k in n for k in ["mcgraw tower", "uris library", "olin library", "gates hall", "duffield", "johnson museum", "herbert f. johnson", "sibley", "sage chapel", "willard straight", "schoellkopf", "barton hall", "lynah", "bradfield", "statler", "risley", "balch", "baker tower"]):
            return "landmark"
        if any(k in n for k in ["morrill", "white hall", "mcgraw hall", "war memorial", "lyon", "mcfaddin", "founders", "macaulay", "baker"]):
            return "stone"
        if any(k in n for k in ["klarman", "milstein", "physical sciences", "weill", "morrison", "ruth bader", "ganedago", "hu shih", "barbara mcclintock"]):
            return "modern"
        if "brick" in mat or any(k in n for k in ["sage", "lincoln", "stimson", "goldwin", "barnes", "anabel", "cascadilla", "donlon", "dickson"]):
            return "brick"
        if btype in ("dormitory", "residential", "apartments", "house"):
            return "dorm"
        if btype in ("stadium", "sports_hall"):
            return "athletic"
        return "academic"

    def estimate_height(name, tags):
        h = tags.get("height")
        if h:
            try:
                return max(4.0, min(65.0, float(str(h).replace("m", "").strip())))
            except Exception:
                pass
        lvl = tags.get("building:levels")
        if lvl:
            try:
                return max(4.5, min(55.0, float(lvl) * 3.8 + 1.5))
            except Exception:
                pass
        n = (name or "").lower()
        if "bradfield" in n:
            return 44.0
        if "johnson museum" in n or "herbert f. johnson" in n:
            return 32.0
        if "olin library" in n:
            return 24.0
        if "duffield" in n or "gates hall" in n or "rhodes" in n or "upson" in n:
            return 20.0
        if "barton" in n:
            return 18.0
        if "donlon" in n or "morrison" in n or "statler" in n:
            return 22.0
        return 12.5

    for el in osm["elements"]:
        if el["type"] != "way":
            continue
        tags = el.get("tags", {})
        nds = el.get("nodes", [])
        pts = []
        for nid in nds:
            if nid in nodes:
                lat, lon, _ = nodes[nid]
                pts.append(latlon_to_xz(lat, lon))
        if len(pts) < 2:
            continue

        if "building" in tags and len(pts) >= 4:
            # Close check & simplify tiny footprints
            if pts[0] == pts[-1]:
                pts = pts[:-1]
            if len(pts) < 3:
                continue
            cx = round(sum(p[0] for p in pts) / len(pts), 2)
            cz = round(sum(p[1] for p in pts) / len(pts), 2)
            # Compute rough bounding box
            xs = [p[0] for p in pts]
            zs = [p[1] for p in pts]
            if (max(xs) - min(xs)) < 2.5 and (max(zs) - min(zs)) < 2.5:
                continue
            name = tags.get("name", "")
            style = classify_building(name, tags)
            height = round(estimate_height(name, tags), 1)
            bobj = {
                "p": pts,
                "h": height,
                "s": style,
                "c": [cx, cz],
            }
            if name:
                bobj["n"] = name
                named_buildings[name] = {"x": cx, "z": cz, "h": height, "w": round(max(xs)-min(xs), 1), "d": round(max(zs)-min(zs), 1)}
            buildings.append(bobj)

        elif "highway" in tags:
            hw = tags["highway"]
            if hw in ("primary", "secondary", "tertiary", "unclassified", "residential", "service", "footway", "path", "pedestrian", "cycleway", "steps"):
                is_bridge = tags.get("bridge") in ("yes", "viaduct", "suspension")
                width = {
                    "primary": 10.0, "secondary": 9.0, "tertiary": 8.0,
                    "residential": 7.0, "unclassified": 6.5, "service": 5.0,
                    "pedestrian": 4.2, "cycleway": 3.0, "footway": 2.4,
                    "path": 2.0, "steps": 2.6,
                }.get(hw, 3.0)
                kind = "road" if hw in ("primary", "secondary", "tertiary", "residential", "unclassified", "service") else "path"
                robj = {
                    "p": pts,
                    "k": kind,
                    "w": width,
                }
                if is_bridge:
                    robj["b"] = 1
                if tags.get("name"):
                    robj["n"] = tags["name"]
                roads.append(robj)

        elif tags.get("natural") == "water" or tags.get("waterway") in ("river", "stream"):
            is_poly = (tags.get("natural") == "water" and len(pts) >= 4)
            waters.append({
                "p": pts[:-1] if (is_poly and pts[0] == pts[-1]) else pts,
                "poly": 1 if is_poly else 0,
                "n": tags.get("name", ""),
            })

        elif tags.get("leisure") in ("park", "pitch", "garden", "track") or tags.get("landuse") in ("grass", "meadow", "recreation_ground"):
            if len(pts) >= 4:
                greens.append({
                    "p": pts[:-1] if pts[0] == pts[-1] else pts,
                    "k": tags.get("leisure") or tags.get("landuse"),
                    "n": tags.get("name", ""),
                })

    os.makedirs(f"{base}/public/data", exist_ok=True)
    out = {
        "origin": {"lat": LAT0, "lon": LON0, "mPerLat": M_PER_DEG_LAT, "mPerLon": M_PER_DEG_LON},
        "terrain": terrain,
        "buildings": buildings,
        "roads": roads,
        "waters": waters,
        "greens": greens,
    }
    out_path = f"{base}/public/data/cornell_campus.json"
    with open(out_path, "w") as f:
        json.dump(out, f, separators=(",", ":"))

    size_kb = os.path.getsize(out_path) / 1024
    print(f"Wrote {out_path} ({size_kb:.1f} KB)")
    print(f"Buildings: {len(buildings)}, Roads/Paths: {len(roads)}, Waters: {len(waters)}, Greens: {len(greens)}")
    print("\nKey Named Buildings Found in OSM:")
    key_terms = ["McGraw", "Uris", "Olin", "Gates", "Duffield", "Johnson", "Sibley", "Sage", "Willard", "Schoellkopf", "Barton", "Lynah", "Bradfield", "Statler", "Risley", "Balch", "Baker", "Donlon", "Morrison", "Mann", "Bailey", "Goldwin", "Klarman", "Stocking", "Cascadilla", "Noyes", "Appel", "Purcell"]
    for k in sorted(named_buildings.keys()):
        if any(t.lower() in k.lower() for t in key_terms):
            v = named_buildings[k]
            print(f"  {k}: x={v['x']}, z={v['z']}, h={v['h']}, size={v['w']}x{v['d']}")

if __name__ == "__main__":
    main()
