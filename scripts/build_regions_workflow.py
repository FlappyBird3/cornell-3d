import asyncio
import json
import os

OUTPUT_DIR = "/home/ubuntu/repos/cornell-3d/src"

CONTRACT_COMMON = """
You are building one modular ES-module JavaScript file for **CORNELL SIMULATOR**, an interactive 3D Three.js campus map of Cornell University (Ithaca, NY) in a stylized low-poly architectural aesthetic with a **Carnelian Red (#B31B1B), Jet Black (#111111), and Crisp White (#FFFFFF)** theme accent palette (plus authentic stone/brick/glass/wood architectural materials).

Technical rules:
- Use ONLY `import * as THREE from 'three';` — no external textures, no external 3D models, no external imports. Everything is procedural Three.js geometry + CanvasTexture via `ctx.makeSignTexture(text, bg, fg, w, h)` if needed.
- Coordinates are in real-world meters relative to Arts Quad origin (lat 42.4480, lon -76.4846). `+X` is East, `-Z` is North, `+Y` is Up.
- Always ground every landmark cleanly using `const y = ctx.getHeight(x, z);` and sink foundations 2–4m below `y` so nothing floats on slopes!
- Enable `castShadow = true` and `receiveShadow = true` on hero meshes, but keep triangle counts reasonable (use Boxes, Cylinders, Cones, Extrudes, Spheres cleanly) so 60 FPS is maintained.
- Add glowing night windows / signs using emissive materials or `ctx.nightLights.push(light)` (use at most 4 PointLights per region for GPU performance; use emissive MeshStandardMaterial for glowing signs/windows).
- Push any animated objects (e.g., spinning weather machine dish, bobbing Dragon Day dragon, cascading waterfall particles, waving flags, glowing beacons) to `ctx.animatables.push({ update(t, dt, state) { ... } })` where `state` has `{ weather, isNight, timeOfDay }`.
- Export `export function buildRegion(ctx)` returning `{ group, anchors }` where `group` is a `THREE.Group` added to `ctx.scene` and `anchors` is a dictionary of key `THREE.Vector3` positions (e.g. `{ mcgrawSpire: new THREE.Vector3(...) }`).
- Verify your JS code has zero syntax errors (you can run `node --check` on a temp file) before returning it in `provide_structured_output`.
"""

REGION_SPECS = [
    {
        "id": "arts-quad-central",
        "file": "world/regions/centralCampus.js",
        "label": "Central Campus & Arts Quad",
        "prompt": CONTRACT_COMMON + """
Build `src/world/regions/centralCampus.js` for **Central Campus & Arts Quad** at Cornell University.
Include these authentic, richly detailed 3D landmarks at their exact OSM coordinates:
1. **McGraw Tower** at `x = -36.35, z = 47.79` (real height 52m / 173 ft):
   - Authentic Romanesque gray-buff stone tower shaft with corner buttresses, narrow slit windows, and stone cornice.
   - Upper clock level (~34m–40m) with **4 illuminated glowing clock faces** (using `ctx.makeSignTexture` or CanvasTexture with Roman numerals & hands!) facing N/S/E/W.
   - Open arched belfry (~40m–45m) with visible hanging bronze **Cornell Chimes bells**.
   - Steep Carnelian-terracotta/red-tiled pyramid spire rising to `y + 52.5m` with a sharp finial tip.
   - Return `anchors.mcgrawSpire = new THREE.Vector3(-36.35, ctx.getHeight(-36.35, 47.79) + 53.0, 47.79)` for the 1997 Pumpkin Heist!
2. **Uris Library & A.D. White Library** at `x = -52.8, z = 24.9`:
   - Romanesque stone hall attached to McGraw Tower with gabled red-slate roof, arched clerestory windows, and the famous west-facing **A.D. White "Harry Potter Library" bay window** glowing warm golden-amber inside!
3. **Olin Library** at `x = 26.5, z = 5.8`:
   - Tall modernist limestone library with vertical sun-shade fins, recessed ground colonnade, and warm late-night Libe Cafe / stacks glow.
4. **Ezra Cornell & A.D. White Statues + Legendary Painted Footprints** on the Arts Quad:
   - Ezra Cornell statue standing at `x = -12, z = -145` (west side of Arts Quad, facing east) on a tiered granite pedestal.
   - A.D. White seated bronze statue at `x = 42, z = -145` (east side of Arts Quad, facing west) on a carved stone throne pedestal.
   - **White painted footprints** leading from both pedestals to meet & shake hands in the exact center of the Arts Quad (`x = 15, z = -145`)!
5. **Sibley Dome & Dragon Day Dragon**:
   - **Sibley Dome** crowning Sibley Hall at `x = 46.4, z = -324.9` (classic white neoclassical dome + copper cupola).
   - **Dragon Day Papier-Mâché Dragon** parading along the north Arts Quad (`x = 15, z = -260`): vibrant articulated emerald-green & Carnelian-red dragon with horned head, glowing eyes, undulating segmented body, spine fins, and red `"DRAGON DAY"` banner (animate subtle bobbing/swaying in `ctx.animatables`).
6. **Herbert F. Johnson Museum of Art ("The Sewing Machine")** at `x = -105, z = -295`:
   - I.M. Pei's iconic brutalist concrete cantilevered tower with its distinctive open sky-frame cutout ("the sewing machine" silhouette) overlooking Cayuga Lake!
7. **Willard Straight Hall & Ho Plaza** at `x = -85.6, z = 145.1` (collegiate gothic terrace + `"HO PLAZA"` sign + Okenshields dining entrance) and **Sage Chapel** at `x = 85, z = 115` (red brick Victorian Gothic chapel with rose window & slender steeple).
8. **Arts Quad Hammocks**: 4 colorful (red/white/black) student hammocks slung between trees on the Arts Quad (`x = 0..30, z = -110..-70`).

Return structured output `{ "code": "<complete ES module source>", "summary": "<1-sentence summary>", "landmarks": ["..."] }`.
""",
    },
    {
        "id": "north-campus-gorge",
        "file": "world/regions/northCampus.js",
        "label": "North Campus, Louie's Lunch & Fall Creek Gorge",
        "prompt": CONTRACT_COMMON + """
Build `src/world/regions/northCampus.js` for **North Campus & Fall Creek Gorge** at Cornell University.
Include these authentic, richly detailed 3D landmarks at their exact OSM coordinates:
1. **Louie's Lunch Food Truck** at `x = 248, z = -515` (Wait Ave & Thurston Ave, right across from Risley Hall — THE iconic Cornell food truck!):
   - Bright **Carnelian Red & Crisp White** repurposed 1985 fire rescue truck body (`~7.5m` long, `2.6m` wide, `3.2m` tall), chrome bumper, cab with windshield & headlights, 4 rubber tires with whitewall hubs.
   - Glowing overhead signboard using `ctx.makeSignTexture("LOUIE'S LUNCH · SINCE 1918", "#B31B1B", "#FFFFFF", 512, 96)`.
   - Open side serving window with warm golden interior glow (add a warm PointLight to `ctx.nightLights`), striped red-and-white awning, stainless counter, and a side menu board (`CAJUN FRIES · MILKSHAKES · SUBS`).
   - 3 stylized late-night Cornell student silhouettes (in red/black/white hoodies) waiting in line outside!
   - Return `anchors.louiesLunch = new THREE.Vector3(248, ctx.getHeight(248, -515) + 1.5, -515)`.
2. **Risley Hall ("Hogwarts")** at `x = 219.4, z = -560.3`:
   - Tudor Gothic red-brick & limestone residence hall with corner octagonal turret, battlements, pointed-arch entrance, and warm glowing dining hall windows.
3. **Balch Hall** at `x = 409.9, z = -595.4`:
   - Iconic stone & red-brick collegiate gothic archway (`Balch Arch`) with peaked gables and central courtyard lantern.
4. **North Campus Freshman Landmarks**:
   - **Mary Donlon Hall** (`x = 564.3, z = -777.1`) with its recognizable Y-wing red brick & white trim accent tower and `"DONLON"` sign.
   - **Toni Morrison Hall & Morrison Dining** (`x = 435, z = -855`) modern glass-and-brick freshman hub with glowing atrium.
   - **Robert Purcell Community Center (RPCC)** (`x = 585.2, z = -879.0`) & **Appel Commons** (`x = 685.0, z = -621.0`).
5. **Thurston Avenue Bridge** (`x = 195, z = -425`) & **Cornell Suspension Bridge** (`x = -25, z = -435`) spanning **Fall Creek Gorge**:
   - Thurston Ave Bridge: concrete arched deck bridge with period lamp posts & safety railings.
   - Suspension Bridge: iconic twin steel towers, sweeping catenary suspension cables, vertical suspender rods, and wooden pedestrian deck spanning Fall Creek Gorge!
   - **Fall Creek Waterfalls**: animated shimmering white-cyan waterfall sheets & rising mist puffs in the gorge below the bridges (animated in `ctx.animatables`).
6. **Beebe Lake & Sackett Footbridge** (`x = 600, z = -410`):
   - Scenic arched stone/timber footbridge over the Beebe Lake spillway, lakeside red-roofed gazebo, and pine trees along the shore.

Return structured output `{ "code": "<complete ES module source>", "summary": "<1-sentence summary>", "landmarks": ["..."] }`.
""",
    },
    {
        "id": "eng-quad-cs",
        "file": "world/regions/engQuad.js",
        "label": "Engineering Quad & Gates Hall",
        "prompt": CONTRACT_COMMON + """
Build `src/world/regions/engQuad.js` for the **Engineering Quad & Computing/Info Science** at Cornell University.
Include these authentic, richly detailed 3D landmarks at their exact OSM coordinates:
1. **Bill & Melinda Gates Hall** at `x = 289.1, z = 334.6`:
   - Morphosis's iconic angular, tilted, cantilevered modern CS building!
   - Slanted metallic silver-white perforated exoskeleton panels, bold diagonal cantilevered entrance overhang, glass curtain walls glowing cool white & Carnelian red inside, and a crisp `"GATES HALL · CIS"` sign.
   - Return `anchors.gatesHall = new THREE.Vector3(289.1, ctx.getHeight(289.1, 334.6) + 2, 334.6)`.
2. **Duffield Hall** at `x = 162.6, z = 387.7`:
   - Iconic towering sunlit glass-and-steel atrium wing connecting to Phillips/Upson, with warm glowing 3 AM engineering study tables visible inside and a `"DUFFIELD ATRIUM"` marquee.
3. **Engineering Quad Centerpiece ("The Sundial" & Quad Plaza)** at `x = 95, z = 395`:
   - Circular stone plaza with the famous Engineering Quad sculptural sundial/monument, Carnelian red & black Cornell Engineering banners on light poles, and outdoor study benches.
4. **Hoy Field** at `x = 315, z = 435`:
   - Baseball diamond infield (tan clay + green outfield grass), pitcher's mound, backstop mesh, and dugout roofs right beside Gates Hall.
5. **Upson / Phillips / Carpenter / Rhodes Accent Rooftops**:
   - Modern mechanical penthouses, rooftop solar arrays, and glowing CS/ECE night lab windows along the Engineering Quad perimeter (`x = 50..230, z = 310..470`).

Return structured output `{ "code": "<complete ES module source>", "summary": "<1-sentence summary>", "landmarks": ["..."] }`.
""",
    },
    {
        "id": "ag-quad-athletics",
        "file": "world/regions/agQuadAthletics.js",
        "label": "Ag Quad, Weather Machine & Athletics",
        "prompt": CONTRACT_COMMON + """
Build `src/world/regions/agQuadAthletics.js` for the **Ag Quad, Bradfield Weather Machine & Cornell Athletics** at Cornell University.
Include these authentic, richly detailed 3D landmarks at their exact OSM coordinates:
1. **Bradfield Hall ("The Cornell Weather Machine")** at `x = 726.4, z = 18.0` (44m tall windowless brutalist tower!):
   - Iconic 11-story windowless warm-brick/concrete brutalist tower with vertical structural ribs and a stark top penthouse.
   - **r/Cornell Easter Egg — THE CORNELL WEATHER MACHINE** on the roof (`y + 44m`): a giant rotating sci-fi parabolic dish + glowing Tesla-coil spire that rotates continuously and changes its emissive color based on `state.weather` (warm gold for `clear`, electric cyan for `rain`, icy white-blue for `winter`)!
   - Return `anchors.weatherMachine = new THREE.Vector3(726.4, ctx.getHeight(726.4, 18.0) + 46, 18.0)`.
2. **Schoellkopf Field & Crescent** at `x = 505, z = 431`:
   - Full green football turf (`100m × 50m`) with white yard lines, **Carnelian Red endzones** with white `"CORNELL"` / `"BIG RED"` signage, bright yellow H-shaped goalposts at both ends.
   - Massive curved stone-and-concrete **Schoellkopf Crescent** grandstand along the east side (`x = 566, z = 431`) and press box on the west (`x = 434, z = 436`).
   - 4 tall stadium floodlight towers with glowing LED banks (turning bright at night via `ctx.nightLights`).
   - Return `anchors.schoellkopf = new THREE.Vector3(505, ctx.getHeight(505, 431) + 1.5, 431)`.
3. **Lynah Rink** at `x = 573.3, z = 264.4`:
   - Iconic Cornell ice hockey arena with curved barrel roof, `"LYNAH RINK · BIG RED HOCKEY"` banner, AND a playful giant **glowing rubber fish Easter egg** pedestal out front (celebrating the legendary Cornell vs. Harvard fish-throwing tradition!).
4. **Barton Hall** at `x = 285.1, z = 231.4`:
   - Massive vaulted arched drill hall roof with clerestory windows and stone facade.
5. **Stocking Hall & Cornell Dairy Bar** at `x = 815, z = -35`:
   - Crisp red-and-white striped Dairy Bar awning, `"CORNELL DAIRY BAR"` glowing sign, and a whimsical giant 3D swirl ice cream cone sculpture out front!
6. **Bailey Hall** (`x = 368.7, z = -135.7` — classical white Ionic columns & plaza), **Mann Library** (`x = 683.3, z = -83.0`), and **The Statler Hotel** (`x = 187.6, z = 185.3` — red-awning hotel entrance & porte-cochère).

Return structured output `{ "code": "<complete ES module source>", "summary": "<1-sentence summary>", "landmarks": ["..."] }`.
""",
    },
    {
        "id": "west-campus-collegetown",
        "file": "world/regions/westCollegetown.js",
        "label": "Libe Slope, West Campus & Collegetown",
        "prompt": CONTRACT_COMMON + """
Build `src/world/regions/westCollegetown.js` for **Libe Slope, West Campus Gothics & Collegetown** at Cornell University.
Include these authentic, richly detailed 3D landmarks at their exact OSM coordinates:
1. **Libe Slope & Slope Day Stage** (`x = -140, z = 65` sloping down to `x = -230, z = 65`):
   - Iconic **Slope Day Festival Stage** at the base of Libe Slope (`x = -215, z = 85`): black steel truss arch, glowing Carnelian Red `"SLOPE DAY"` LED header, speaker stacks, and animated colored stage spotlights (pulsing in `ctx.animatables`)!
   - Sunset viewing benches along the top rim of Libe Slope (`x = -110, z = 55..95`) facing west toward Cayuga Lake.
   - **Baker Flagpole** at `x = -265, z = -35` with a waving Carnelian Red Cornell flag animated in `ctx.animatables`!
   - Return `anchors.libeSlope = new THREE.Vector3(-155, ctx.getHeight(-155, 65) + 1.5, 65)`.
2. **Baker Tower & War Memorial Arch** (`x = -288.0, z = -101.3`):
   - Collegiate Gothic limestone castle-like tower with battlements, twin War Memorial Gothic turrets, and arched cloister connecting North & South Baker.
3. **Hot Truck Legacy Tribute** on West Campus (`x = -315, z = 115`, Stewart Ave / West Campus):
   - Vintage silver-and-red food truck honoring Cornell's famous Hot Truck (rival to Louie's Lunch!) with `"HOT TRUCK · PMP"` glowing sign.
4. **Cascadilla Gorge & College Ave Bridge** (`x = -115, z = 560`):
   - Historic stone arch bridge spanning Cascadilla Gorge with period black iron lamps, plus animated multi-tiered **Cascadilla Gorge waterfalls** & glowing gorge trail stone steps below!
5. **Collegetown & Collegetown Bagels (CTB)** (`x = -140, z = 665`):
   - Iconic Collegetown street corner with warm glowing `"CTB · COLLEGETOWN BAGELS"` neon-style sign, outdoor patio umbrellas in red & black, string lights, and **Cascadilla Hall** (`x = -181.4, z = 614.9`) Victorian brick accents.
   - Return `anchors.collegetown = new THREE.Vector3(-140, ctx.getHeight(-140, 665) + 1.5, 665)`.

Return structured output `{ "code": "<complete ES module source>", "summary": "<1-sentence summary>", "landmarks": ["..."] }`.
""",
    },
    {
        "id": "touchdown-vehicles",
        "file": "entities/models.js",
        "label": "Touchdown Bear, Jetpack & Cornell Vehicles",
        "prompt": """
Build `src/entities/models.js` — a clean, pure Three.js (`import * as THREE from 'three';`) procedural 3D character & vehicle model library for **CORNELL SIMULATOR** in a **Carnelian Red (#B31B1B), Jet Black (#111111), and Crisp White (#FFFFFF)** theme!

Export these 5 factory functions (zero external assets, pure procedural Three.js geometry + CanvasTexture for badges/signs):

1. `export function createTouchdownBear()`:
   - **Touchdown the Bear** wearing an iconic **Carnelian Red (`#B31B1B`) Cornell Hoodie** with a crisp white `'C'` emblem on the chest & back, white hoodie drawstrings, puffy red hood resting behind the neck, dark charcoal joggers, and red/white sneakers!
   - Cute stylized brown bear head (`#6B3E26`) with lighter tan muzzle (`#C99A6B`), black button nose, expressive eyes, and round bear ears with tan inner ears.
   - Articulated `leftArm`, `rightArm`, `leftLeg`, `rightLeg` pivoted cleanly at shoulders/hips for smooth walking/running/flying animation.
   - **Interactive Jetpack** (`jetpackGroup`) strapped to Touchdown's back: twin brushed-silver/black fuel canisters with Carnelian Red racing stripes, black harness straps, twin thruster nozzles, and twin animated glowing orange-red-white plasma flame cones (`flameL`, `flameR`, initially `visible = false`, scaled dynamically when flying!).
   - Total standing height ~`2.1m`, feet resting at `y = 0`, facing `-Z` (forward).
   - Return `{ group, head, leftArm, rightArm, leftLeg, rightLeg, jetpackGroup, flameL, flameR }`.

2. `export function createBikeModel()`:
   - Stylish Carnelian Red & matte black Cornell commuter bicycle with frame tubes, handlebars, seat, spinning front & rear wheels (`wheels: [wF, wR]`), front headlight, and a tiny red-hoodie bear rider silhouette or seat mount. Facing `-Z`, resting at `y = 0`.
   - Return `{ group, wheels }`.

3. `export function createCarModel()`:
   - **Big Red Roadster** (Cornell's answer to the Ramblin' Wreck!): sleek vintage-modern Carnelian Red (`#B31B1B`) & Crisp White convertible roadster with black leather interior, chrome windshield frame, white racing stripe, rear spare tire with white `'C'` crest, 4 spinning wheels (`wheels`), bright glowing front headlights (`headlights` meshes + optional spot/emissive), and glowing red taillights (`taillights` meshes). Facing `-Z`, resting at `y = 0`.
   - Return `{ group, wheels, headlights, taillights }`.

4. `export function createTcatBusModel()`:
   - **TCAT Route 30 Transit Bus** (iconic Ithaca campus bus!): clean white & jet-black body with Carnelian Red Cornell transit stripe, panoramic dark-tinted passenger windows, glowing amber LED front destination marquee (`"30 CORNELL · COMMONS"` via CanvasTexture), 4 spinning wheels (`wheels`), glowing headlights (`headlights`), and red taillights (`taillights`). Facing `-Z`, resting at `y = 0`.
   - Return `{ group, wheels, headlights, taillights }`.

5. `export function createDragonRocketModel()`:
   - **Dragon Day Rocket Cycle**: sleek jet-black & Carnelian Red sci-fi rocket bike with a sculpted emerald-and-red Dragon Day crest fairing, glowing red neon wheel rims (`wheels`), and twin rear rocket afterburner cones (`flameL`, `flameR`). Facing `-Z`, resting at `y = 0`.
   - Return `{ group, wheels, flameL, flameR }`.

Verify your JS code has zero syntax errors (e.g., `node --check`) before returning it in `provide_structured_output`.
Return structured output `{ "code": "<complete ES module source>", "summary": "<1-sentence summary>", "landmarks": ["TouchdownBear", "Bike", "BigRedRoadster", "TCATBus", "DragonRocket"] }`.
""",
    },
]

SCHEMA = {
    "type": "object",
    "properties": {
        "code": {"type": "string"},
        "summary": {"type": "string"},
        "landmarks": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["code", "summary", "landmarks"],
}


async def build_unit(spec):
    log(f"Starting builder agent: {spec['label']} -> {spec['file']}")
    res = await agent(
        spec["prompt"],
        phase="build-regions",
        schema=SCHEMA,
        label=spec["id"],
        soft_time_limit_minutes=8,
    )
    out_path = os.path.join(OUTPUT_DIR, spec["file"])
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w") as f:
        f.write(res["code"])
    log(f"Wrote {out_path} ({len(res['code'])} bytes): {res['summary']}")
    return {"id": spec["id"], "file": spec["file"], "summary": res["summary"], "landmarks": res["landmarks"]}


async def main():
    await register_workflow({
        "name": "cornell-3d-regional-builders",
        "description": "Parallel 3D landmark & vehicle builders for each region of Cornell University",
        "product": "Cornell 3D Interactive Campus Simulator",
        "soft_time_limit_minutes": 10,
        "phases": [
            {
                "title": "build-regions",
                "detail": "Generate custom Three.js landmarks per campus region & Touchdown Bear/vehicle models",
                "labels": [s["id"] for s in REGION_SPECS],
            }
        ],
    })
    results = await parallel([(lambda s=s: build_unit(s)) for s in REGION_SPECS])
    log(f"All {len(results)} regional builders completed!")
    for r in results:
        log(f"  - {r['id']}: {r['file']} ({len(r['landmarks'])} items)")


asyncio.run(main())
